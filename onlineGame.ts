/**
 * Online Burkozel: serverda boshqariladigan o'yin holati.
 * Kartalar, navbat va ochkolar faqat serverda hisoblanadi; har bir o'yinchiga
 * faqat o'z qo'li ko'rsatiladi. Bo'sh joylarni botlar to'ldiradi.
 */
import type { Server } from 'socket.io';
import type { Social } from './social';
import { STAKES } from './src/shared/economy';
import {
  Card,
  Suit,
  BotDifficulty,
  createDeck,
  refillHandsEqually,
  findNextPlayerWithCards,
  validateLeadCards,
  validateFollowCards,
  doesPlayBeatCurrentBest,
  calculateCardsPoints,
  calculatePenaltyPoints,
  chooseBotMove,
} from './src/rules/burkozelRules';

type Phase = 'waiting' | 'playing' | 'resolving' | 'roundOver' | 'matchOver';

interface Seat {
  userId: string | null;
  name: string;
  photoUrl: string | null;
  avatar: string;
  isBot: boolean;
  hand: Card[];
  roundPoints: number;
  tricksWon: number;
  penaltyPoints: number;
  teamId?: number;
}

interface Throw {
  id: string;
  playerId: number;
  cards: Card[];
  beatenPrevious: boolean;
}

interface RoomGame {
  roomId: string;
  /** Stol stavkasi (virtual tanga) va kim qancha to'lagani */
  stake: number;
  paid: Map<string, number>;
  /** Lobbyda ko'rinadigan xona nomi */
  name: string;
  playerCount: 2 | 3 | 4;
  isPairMode: boolean;
  difficulty: BotDifficulty;
  hostUserId: string;
  phase: Phase;
  seats: Seat[];
  deck: Card[];
  trumpCard: Card | null;
  trumpSuit: Suit;
  turn: number;
  lead: number;
  winningIdx: number;
  winningCards: Card[];
  throws: Throw[];
  roundNumber: number;
  timer: ReturnType<typeof setTimeout> | null;
  /** Joriy navbat tugaydigan vaqt (ms) — faqat odam o'yinchi navbatida */
  turnDeadline: number | null;
  /** Qaysi navbat uchun deadline qo'yilgani (raund:yurish:o'yinchi) */
  deadlineKey: string;
  cleanupTimer: ReturnType<typeof setTimeout> | null;
}

export interface PublicRoomInfo {
  roomId: string;
  stake: number;
  name: string;
  game: string;
  playerCount: 2 | 3 | 4;
  isPairMode: boolean;
  difficulty: BotDifficulty;
  humans: number;
  freeSeats: number;
  started: boolean;
}

export interface JoinPayload {
  roomId: string;
  stake?: number;
  roomName?: string;
  userId: string;
  name: string;
  photoUrl: string | null;
  playerCount: 2 | 3 | 4;
  isPairMode: boolean;
  difficulty: BotDifficulty;
}

const BOT_PROFILES = [
  { name: 'Malika', avatar: 'malika' },
  { name: 'Aziz', avatar: 'aziz' },
  { name: 'Sardor', avatar: 'sardor' },
];
const BOT_DELAY_MS = 900;
/** Har bir yurish uchun beriladigan vaqt */
export const TURN_TIME_MS = 30_000;
const TRICK_RESOLVE_MS = 1300;
const EMPTY_ROOM_TTL_MS = 30_000;

export class OnlineGameManager {
  private rooms = new Map<string, RoomGame>();
  private userSockets = new Map<string, string>();

  constructor(private io: Server) {}

  /** Harakat haqiqatan shu o'yinchining ulanishidan kelganini tekshirish */
  ownsSocket(userId: string, socketId: string): boolean {
    return this.userSockets.get(userId) === socketId;
  }

  // ---------- Kirish / chiqish ----------

  join(socketId: string, p: JoinPayload) {
    if (!p?.roomId || !p.userId) return;
    this.userSockets.set(p.userId, socketId);

    let g = this.rooms.get(p.roomId);
    if (!g) {
      g = this.createRoom(p);
      this.rooms.set(p.roomId, g);
    }
    if (g.cleanupTimer) {
      clearTimeout(g.cleanupTimer);
      g.cleanupTimer = null;
    }

    const name = (p.name || 'O‘yinchi').slice(0, 24);
    let seat = g.seats.find((s) => s.userId === p.userId);

    if (!seat && g.stake > 0 && this.economy && !this.economy.store.canAfford(p.userId, g.stake)) {
      this.sendError(p.userId, 'Bu stol uchun tangangiz yetarli emas');
      return;
    }
    if (!seat) {
      if (g.phase === 'waiting') {
        if (g.seats.length >= g.playerCount) {
          this.sendError(p.userId, 'Xona to‘la!');
          return;
        }
        seat = this.newSeat(p.userId, name, p.photoUrl, false);
        g.seats.push(seat);
      } else {
        // O'yin davom etmoqda: botning o'rnini egallaymiz
        seat =
          g.seats.find((s) => s.isBot && !s.userId) ??
          g.seats.find((s) => s.isBot);
        if (!seat) {
          this.sendError(p.userId, 'Xona to‘la, o‘yin davom etmoqda!');
          return;
        }
      }
    }

    seat.userId = p.userId;
    seat.name = name;
    seat.photoUrl = p.photoUrl ?? null;
    seat.isBot = false;
    if (!g.seats.some((s) => s.userId === g!.hostUserId && !s.isBot)) {
      g.hostUserId = p.userId;
    }

    if (g.phase === 'waiting' && g.seats.length === g.playerCount) {
      this.startMatch(g);
      return;
    }
    this.broadcast(g);
    this.scheduleBot(g);
  }

  leave(userId: string, roomId?: string) {
    for (const g of this.rooms.values()) {
      if (roomId && g.roomId !== roomId) continue;
      const idx = g.seats.findIndex((s) => s.userId === userId);
      if (idx < 0) continue;

      if (g.phase === 'waiting') {
        g.seats.splice(idx, 1);
      } else {
        // O'yin to'xtamasligi uchun o'yinchi o'rnini bot egallaydi
        g.seats[idx].isBot = true;
      }

      const humans = g.seats.filter((s) => !s.isBot && s.userId);
      if (humans.length === 0) {
        this.scheduleCleanup(g);
        this.scheduleRoomList();
        continue;
      }
      if (g.hostUserId === userId) g.hostUserId = humans[0].userId!;
      this.scheduleBot(g);
      this.broadcast(g);
    }
  }

  disconnect(socketId: string) {
    for (const [userId, sid] of this.userSockets) {
      if (sid === socketId) {
        this.userSockets.delete(userId);
        this.leave(userId);
      }
    }
  }

  // ---------- O'yinchi harakatlari ----------

  startNow(userId: string, roomId: string) {
    const g = this.rooms.get(roomId);
    if (!g || g.phase !== 'waiting' || g.hostUserId !== userId) return;
    this.startMatch(g);
  }

  nextRound(userId: string, roomId: string) {
    const g = this.rooms.get(roomId);
    if (!g || !g.seats.some((s) => s.userId === userId && !s.isBot)) return;
    if (g.phase === 'roundOver') {
      g.roundNumber += 1;
      this.dealRound(g, (g.roundNumber - 1) % g.playerCount);
    } else if (g.phase === 'matchOver') {
      this.startMatch(g);
    }
  }

  play(userId: string, roomId: string, cardIds: string[]) {
    const g = this.rooms.get(roomId);
    if (!g || g.phase !== 'playing' || !Array.isArray(cardIds)) return;
    const idx = g.seats.findIndex((s) => s.userId === userId && !s.isBot);
    if (idx < 0 || idx !== g.turn) {
      this.sendError(userId, 'Hozir sizning navbatingiz emas!');
      return;
    }

    const seat = g.seats[idx];
    const uniqueIds = [...new Set(cardIds)];
    const cards = seat.hand.filter((c) => uniqueIds.includes(c.id));
    if (cards.length === 0 || cards.length !== uniqueIds.length) {
      this.sendError(userId, 'Bu kartalar qo‘lingizda yo‘q!');
      return;
    }

    const check =
      g.throws.length === 0
        ? validateLeadCards(cards, g.trumpSuit, this.maxLeadCount(g))
        : validateFollowCards(cards, g.winningCards.length, seat.hand.length);
    if (!check.valid) {
      this.sendError(userId, check.reason || 'Noto‘g‘ri yurish!');
      return;
    }

    this.applyPlay(g, idx, cards);
  }

  // ---------- Ichki mantiq ----------

  private createRoom(p: JoinPayload): RoomGame {
    const playerCount = [2, 3, 4].includes(p.playerCount) ? p.playerCount : 4;
    return {
      roomId: p.roomId,
      stake: (STAKES as readonly number[]).includes(Number(p.stake)) ? Number(p.stake) : 0,
      paid: new Map(),
      name: String(p.roomName || p.roomId).trim().slice(0, 24) || p.roomId,
      playerCount,
      isPairMode: Boolean(p.isPairMode) && playerCount === 4,
      difficulty: p.difficulty || 'ortacha',
      hostUserId: p.userId,
      phase: 'waiting',
      seats: [],
      deck: [],
      trumpCard: null,
      trumpSuit: 'hearts',
      turn: 0,
      lead: 0,
      winningIdx: 0,
      winningCards: [],
      throws: [],
      roundNumber: 1,
      timer: null,
      turnDeadline: null,
      deadlineKey: '',
      cleanupTimer: null,
    };
  }

  private newSeat(
    userId: string | null,
    name: string,
    photoUrl: string | null,
    isBot: boolean,
    avatar = 'javohir'
  ): Seat {
    return {
      userId,
      name,
      photoUrl,
      avatar,
      isBot,
      hand: [],
      roundPoints: 0,
      tricksWon: 0,
      penaltyPoints: 0,
    };
  }

  private startMatch(g: RoomGame) {
    let botNo = 0;
    while (g.seats.length < g.playerCount) {
      const bp = BOT_PROFILES[botNo++ % BOT_PROFILES.length];
      g.seats.push(this.newSeat(null, bp.name, null, true, bp.avatar));
    }
    g.seats.forEach((s, i) => {
      s.penaltyPoints = 0;
      s.teamId = g.isPairMode ? i % 2 : undefined;
    });
    g.roundNumber = 1;
    // Stavka: har bir odam o'yinchidan yechiladi
    g.paid = new Map();
    if (this.economy && g.stake > 0) {
      for (const s of g.seats) {
        if (s.isBot || !s.userId) continue;
        g.paid.set(s.userId, this.economy.store.charge(s.userId, g.stake));
        this.economy.pushMe(s.userId);
      }
    }
    this.dealRound(g, 0);
  }

  private dealRound(g: RoomGame, starterIdx: number) {
    this.clearTimer(g);
    const fresh = g.seats.map((s) => ({
      ...s,
      hand: [] as Card[],
      roundPoints: 0,
      tricksWon: 0,
    }));
    const { updatedPlayers, remainingDeck: afterDeal } = refillHandsEqually(
      fresh,
      createDeck(),
      starterIdx,
      4
    );
    const trump = afterDeal[0] ?? null;
    g.seats = updatedPlayers;
    g.deck = trump ? [...afterDeal.slice(1), trump] : [];
    g.trumpCard = trump;
    g.trumpSuit = trump ? trump.suit : 'hearts';

    const starter = findNextPlayerWithCards(g.seats, starterIdx) ?? 0;
    g.turn = starter;
    g.lead = starter;
    g.winningIdx = starter;
    g.winningCards = [];
    g.throws = [];
    g.phase = 'playing';

    this.broadcast(g);
    this.scheduleBot(g);
  }

  private maxLeadCount(g: RoomGame): number {
    const counts = g.seats.filter((s) => s.hand.length > 0).map((s) => s.hand.length);
    return counts.length > 0 ? Math.min(...counts) : 1;
  }

  private applyPlay(g: RoomGame, idx: number, cards: Card[]) {
    const isLeading = g.throws.length === 0;
    let beaten = false;
    if (isLeading || doesPlayBeatCurrentBest(cards, g.winningCards, g.trumpSuit)) {
      g.winningIdx = idx;
      g.winningCards = cards;
      beaten = true;
    }

    const played = new Set(cards.map((c) => c.id));
    g.seats[idx].hand = g.seats[idx].hand.filter((c) => !played.has(c.id));
    g.throws.push({
      id: `${idx}_${Date.now()}`,
      playerId: idx,
      cards,
      beatenPrevious: beaten,
    });

    const playedIds = new Set(g.throws.map((t) => t.playerId));
    const next =
      g.throws.length >= g.playerCount
        ? null
        : findNextPlayerWithCards(g.seats, (idx + 1) % g.playerCount, playedIds);

    if (next === null) {
      g.phase = 'resolving';
      this.broadcast(g);
      this.clearTimer(g);
      g.timer = setTimeout(() => this.resolveTrick(g), TRICK_RESOLVE_MS);
      return;
    }

    g.turn = next;
    this.broadcast(g);
    this.scheduleBot(g);
  }

  private resolveTrick(g: RoomGame) {
    g.timer = null;
    const points = calculateCardsPoints(g.throws.flatMap((t) => t.cards));
    const winner = g.seats[g.winningIdx];
    winner.roundPoints += points;
    winner.tricksWon += 1;

    const { updatedPlayers, remainingDeck } = refillHandsEqually(
      g.seats,
      g.deck,
      g.winningIdx,
      4
    );
    g.seats = updatedPlayers;
    g.deck = remainingDeck;
    g.throws = [];
    g.winningCards = [];

    const nextLeader = findNextPlayerWithCards(g.seats, g.winningIdx);
    if (nextLeader === null) {
      this.finalizeRound(g);
      return;
    }
    g.turn = nextLeader;
    g.lead = nextLeader;
    g.winningIdx = nextLeader;
    g.phase = 'playing';
    this.broadcast(g);
    this.scheduleBot(g);
  }

  private finalizeRound(g: RoomGame) {
    let matchEnded = false;
    const before = g.seats.map((s) => ({ ...s }));
    g.seats.forEach((s) => {
      let pts = s.roundPoints;
      let tricks = s.tricksWon;
      if (g.isPairMode && s.teamId !== undefined) {
        const team = before.filter((t) => t.teamId === s.teamId);
        pts = team.reduce((a, t) => a + t.roundPoints, 0);
        tricks = team.reduce((a, t) => a + t.tricksWon, 0);
      }
      s.penaltyPoints += calculatePenaltyPoints(pts, tricks).penalty;
      if (s.penaltyPoints >= 12) matchEnded = true;
    });
    g.phase = matchEnded ? 'matchOver' : 'roundOver';
    if (matchEnded && this.economy) {
      const min = Math.min(...g.seats.map((s) => s.penaltyPoints));
      this.economy.settle(
        'burkozel',
        g.stake,
        g.seats.map((s) => ({ userId: s.userId, won: s.penaltyPoints === min, paid: s.userId ? g.paid.get(s.userId) ?? 0 : 0 }))
      );
    }
    this.broadcast(g);
  }

  /** Odam o'yinchi navbatiga deadline qo'yish (bir navbat uchun bir marta) */
  private ensureTurnDeadline(g: RoomGame) {
    const seat = g.seats[g.turn];
    if (g.phase !== 'playing' || !seat || seat.isBot || seat.hand.length === 0) {
      g.turnDeadline = null;
      g.deadlineKey = '';
      return;
    }
    const key = `${g.roundNumber}:${g.lead}:${g.throws.length}:${g.turn}`;
    if (g.deadlineKey !== key || g.turnDeadline === null) {
      g.deadlineKey = key;
      g.turnDeadline = Date.now() + TURN_TIME_MS;
    }
  }

  /** Navbatdagi o'yinchi uchun taymer: bot yuradi yoki odamning vaqti tugaydi */
  private scheduleBot(g: RoomGame) {
    if (g.phase !== 'playing') return;
    const seat = g.seats[g.turn];
    if (!seat || seat.hand.length === 0) return;

    if (!seat.isBot) {
      this.ensureTurnDeadline(g);
      this.clearTimer(g);
      const key = g.deadlineKey;
      const wait = Math.max(0, (g.turnDeadline ?? Date.now()) - Date.now());
      g.timer = setTimeout(() => {
        g.timer = null;
        const p = g.seats[g.turn];
        if (g.phase !== 'playing' || g.deadlineKey !== key || !p || p.isBot) return;
        // Vaqt tugadi: o'yinchi o'rniga avtomatik yurish
        const isLeading = g.throws.length === 0;
        const move = chooseBotMove(
          p.hand,
          isLeading,
          isLeading ? null : g.winningCards,
          g.throws.flatMap((t) => t.cards),
          g.trumpSuit,
          'ortacha',
          this.maxLeadCount(g)
        );
        if (move.length > 0) {
          if (p.userId) this.sendError(p.userId, 'Vaqt tugadi — avtomatik yurildi');
          this.applyPlay(g, g.turn, move);
        }
      }, wait);
      return;
    }

    this.clearTimer(g);
    g.timer = setTimeout(() => {
      g.timer = null;
      const bot = g.seats[g.turn];
      if (g.phase !== 'playing' || !bot?.isBot || bot.hand.length === 0) return;
      const isLeading = g.throws.length === 0;
      const move = chooseBotMove(
        bot.hand,
        isLeading,
        isLeading ? null : g.winningCards,
        g.throws.flatMap((t) => t.cards),
        g.trumpSuit,
        g.difficulty,
        this.maxLeadCount(g)
      );
      if (move.length > 0) this.applyPlay(g, g.turn, move);
    }, BOT_DELAY_MS);
  }

  private clearTimer(g: RoomGame) {
    if (g.timer) clearTimeout(g.timer);
    g.timer = null;
  }

  private scheduleCleanup(g: RoomGame) {
    if (g.cleanupTimer) return;
    g.cleanupTimer = setTimeout(() => {
      if (!g.seats.some((s) => !s.isBot && s.userId)) {
        this.clearTimer(g);
        this.rooms.delete(g.roomId);
        this.scheduleRoomList();
      }
      g.cleanupTimer = null;
    }, EMPTY_ROOM_TTL_MS);
    // Hamma chiqib ketgan bo'lsa ham botlar o'ynashda davom etmasin
    this.clearTimer(g);
  }

  private sendError(userId: string, message: string) {
    const sid = this.userSockets.get(userId);
    if (sid) this.io.to(sid).emit('game:error', message);
  }

  // ---------- Ochiq xonalar ro'yxati ----------

  private roomListTimer: ReturnType<typeof setTimeout> | null = null;
  /** Boshqa o'yinlar (Durak, Bura, ...) xonalari */
  extraRooms: () => PublicRoomInfo[] = () => [];
  economy: Social | null = null;

  /** Lobby uchun: ichida kamida bitta odam bor xonalar */
  listRooms(): PublicRoomInfo[] {
    const out: PublicRoomInfo[] = [...this.extraRooms()];
    for (const g of this.rooms.values()) {
      const humans = g.seats.filter((s) => !s.isBot && s.userId).length;
      if (humans === 0) continue;
      const freeSeats =
        g.phase === 'waiting'
          ? g.playerCount - g.seats.length
          : g.seats.filter((s) => s.isBot).length;
      out.push({
        roomId: g.roomId,
        name: g.name,
        game: 'burkozel',
        stake: g.stake,
        playerCount: g.playerCount,
        isPairMode: g.isPairMode,
        difficulty: g.difficulty,
        humans,
        freeSeats,
        started: g.phase !== 'waiting',
      });
    }
    // Avval kutayotgan va bo'sh joyi borlar
    return out.sort(
      (a, b) =>
        Number(a.started) - Number(b.started) ||
        Number(b.freeSeats > 0) - Number(a.freeSeats > 0) ||
        b.humans - a.humans
    );
  }

  sendRoomList(socketId: string) {
    this.io.to(socketId).emit('rooms:list', this.listRooms());
  }

  /** Ko'p o'zgarishni bitta yuborishga yig'ish */
  scheduleRoomList() {
    if (this.roomListTimer) return;
    this.roomListTimer = setTimeout(() => {
      this.roomListTimer = null;
      this.io.emit('rooms:list', this.listRooms());
    }, 400);
  }

  private broadcast(g: RoomGame) {
    this.scheduleRoomList();
    this.ensureTurnDeadline(g);
    const turnRemainingMs =
      g.turnDeadline !== null ? Math.max(0, g.turnDeadline - Date.now()) : null;
    g.seats.forEach((seat, mySeat) => {
      if (seat.isBot || !seat.userId) return;
      const sid = this.userSockets.get(seat.userId);
      if (!sid) return;
      this.io.to(sid).emit('game:state', {
        roomId: g.roomId,
        phase: g.phase,
        playerCount: g.playerCount,
        isPairMode: g.isPairMode,
        isHost: g.hostUserId === seat.userId,
        mySeat,
        seats: g.seats.map((s, i) => ({
          name: s.name,
          photoUrl: s.photoUrl,
          avatar: s.avatar,
          isBot: s.isBot,
          handCount: s.hand.length,
          hand: i === mySeat ? s.hand : undefined,
          roundPoints: s.roundPoints,
          tricksWon: s.tricksWon,
          penaltyPoints: s.penaltyPoints,
          teamId: s.teamId,
        })),
        deckCount: g.deck.length,
        trumpCard: g.trumpCard,
        trumpSuit: g.trumpSuit,
        turn: g.turn,
        lead: g.lead,
        winningIdx: g.winningIdx,
        winningCards: g.winningCards,
        throws: g.throws,
        roundNumber: g.roundNumber,
        turnRemainingMs,
        turnTimeMs: TURN_TIME_MS,
      });
    });
  }
}
