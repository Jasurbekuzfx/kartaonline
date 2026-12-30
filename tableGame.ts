/**
 * Durak, Bura, Kozel va 108 uchun umumiy server menejeri.
 * Qoidalar src/games/* dvigatellarida; bu yerda — xonalar, o'rindiqlar, botlar va taymer.
 */
import type { Server } from 'socket.io';
import { ENGINES } from './src/games/index';
import type { EngineAction, EnginePhase, PlayerView, RoundResult, TableGameId } from './src/games/types';
import { GAMES } from './src/games/types';
import type { PublicRoomInfo } from './onlineGame';
import type { Social } from './social';
import { STAKES } from './src/shared/economy';

const BOT_DELAY_MS = 900;
const TURN_TIME_MS = 30_000;
const RESOLVE_MS = 1300;
const EMPTY_ROOM_TTL_MS = 30_000;
const BOT_NAMES = ['Malika', 'Aziz', 'Sardor'];

interface TableSeat {
  userId: string | null;
  name: string;
  photoUrl: string | null;
  isBot: boolean;
}

interface TableRoom {
  roomId: string;
  name: string;
  game: TableGameId;
  playerCount: number;
  stake: number;
  paid: Map<string, number>;
  settled: boolean;
  isPrivate: boolean;
  hostUserId: string;
  started: boolean;
  seats: TableSeat[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  state: any;
  moveNo: number;
  deadline: number | null;
  deadlineKey: number;
  timer: ReturnType<typeof setTimeout> | null;
  cleanupTimer: ReturnType<typeof setTimeout> | null;
}

export interface TableJoinPayload {
  roomId: string;
  roomName?: string;
  userId: string;
  name: string;
  photoUrl: string | null;
  game: TableGameId;
  playerCount: number;
  stake?: number;
  solo?: boolean;
}

export interface TableStateMsg {
  roomId: string;
  game: TableGameId;
  roomName: string;
  stake: number;
  phase: 'waiting' | EnginePhase;
  isHost: boolean;
  mySeat: number;
  playerCount: number;
  players: { userId: string | null; name: string; isBot: boolean; photoUrl: string | null }[];
  view: PlayerView | null;
  result: RoundResult | null;
  turnRemainingMs: number | null;
  turnTimeMs: number;
}

export class TableManager {
  private rooms = new Map<string, TableRoom>();
  private userSockets = new Map<string, string>();
  economy: Social | null = null;

  constructor(private io: Server, private onRoomsChanged: () => void) {}

  ownsSocket(userId: string, socketId: string) {
    return this.userSockets.get(userId) === socketId;
  }

  listRooms(): PublicRoomInfo[] {
    const out: PublicRoomInfo[] = [];
    for (const g of this.rooms.values()) {
      if (g.isPrivate) continue;
      const humans = g.seats.filter((s) => !s.isBot && s.userId).length;
      if (humans === 0) continue;
      out.push({
        roomId: g.roomId,
        name: g.name,
        game: g.game,
        stake: g.stake,
        playerCount: g.playerCount as 2 | 3 | 4,
        isPairMode: g.game === 'kozel',
        difficulty: 'ortacha',
        humans,
        freeSeats: g.started ? g.seats.filter((s) => s.isBot).length : g.playerCount - g.seats.length,
        started: g.started,
      });
    }
    return out;
  }

  // ---------- Kirish / chiqish ----------

  join(socketId: string, p: TableJoinPayload) {
    if (!p?.roomId || !p.userId || !ENGINES[p.game]) return;
    this.userSockets.set(p.userId, socketId);
    let g = this.rooms.get(p.roomId);
    if (!g) {
      const counts = GAMES[p.game].counts as number[];
      const playerCount = counts.includes(p.playerCount) ? p.playerCount : GAMES[p.game].defaultCount;
      g = {
        roomId: p.roomId,
        name: String(p.roomName || p.roomId).trim().slice(0, 24) || p.roomId,
        game: p.game,
        playerCount,
        stake: !p.solo && (STAKES as readonly number[]).includes(Number(p.stake)) ? Number(p.stake) : 0,
        paid: new Map(),
        settled: false,
        isPrivate: Boolean(p.solo),
        hostUserId: p.userId,
        started: false,
        seats: [],
        state: null,
        moveNo: 0,
        deadline: null,
        deadlineKey: -1,
        timer: null,
        cleanupTimer: null,
      };
      this.rooms.set(p.roomId, g);
    }
    if (g.cleanupTimer) {
      clearTimeout(g.cleanupTimer);
      g.cleanupTimer = null;
    }
    const name = (p.name || 'O‘yinchi').slice(0, 24);
    let seat = g.seats.find((s) => s.userId === p.userId);
    if (!seat && g.stake > 0 && this.economy && !this.economy.store.canAfford(p.userId, g.stake)) {
      return this.sendError(p.userId, 'Bu stol uchun tangangiz yetarli emas');
    }
    if (!seat) {
      if (!g.started) {
        if (g.seats.length >= g.playerCount) return this.sendError(p.userId, 'Xona to‘la!');
        seat = { userId: p.userId, name, photoUrl: p.photoUrl, isBot: false };
        g.seats.push(seat);
      } else {
        seat = g.seats.find((s) => s.isBot);
        if (!seat) return this.sendError(p.userId, 'Xona to‘la!');
        Object.assign(seat, { userId: p.userId, name, photoUrl: p.photoUrl, isBot: false });
      }
    } else {
      Object.assign(seat, { name, photoUrl: p.photoUrl, isBot: false });
    }
    this.io.sockets.sockets.get(socketId)?.join(g.roomId);
    if (!g.started && (g.isPrivate || g.seats.length >= g.playerCount)) this.start(g);
    else {
      this.broadcast(g);
      this.schedule(g);
    }
  }

  leave(userId: string, roomId?: string) {
    for (const g of this.rooms.values()) {
      if (roomId && g.roomId !== roomId) continue;
      const idx = g.seats.findIndex((s) => s.userId === userId);
      if (idx < 0) continue;
      if (!g.started) g.seats.splice(idx, 1);
      else g.seats[idx].isBot = true;
      const humans = g.seats.filter((s) => !s.isBot && s.userId);
      if (humans.length === 0) {
        this.clearTimer(g);
        g.cleanupTimer = setTimeout(() => {
          if (!g.seats.some((s) => !s.isBot && s.userId)) this.rooms.delete(g.roomId);
          g.cleanupTimer = null;
          this.onRoomsChanged();
        }, EMPTY_ROOM_TTL_MS);
        this.onRoomsChanged();
        continue;
      }
      if (g.hostUserId === userId) g.hostUserId = humans[0].userId!;
      this.broadcast(g);
      this.schedule(g);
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

  startNow(userId: string, roomId: string) {
    const g = this.rooms.get(roomId);
    if (g && !g.started && g.hostUserId === userId) this.start(g);
  }

  act(userId: string, roomId: string, a: EngineAction) {
    const g = this.rooms.get(roomId);
    if (!g?.started) return;
    const seat = g.seats.findIndex((s) => s.userId === userId && !s.isBot);
    if (seat < 0) return;
    const err = ENGINES[g.game].act(g.state, seat, sanitize(a));
    if (err) return this.sendError(userId, err);
    this.afterMove(g);
  }

  nextRound(userId: string, roomId: string) {
    const g = this.rooms.get(roomId);
    if (!g?.started || !g.seats.some((s) => s.userId === userId && !s.isBot)) return;
    const e = ENGINES[g.game];
    const ph = e.phase(g.state);
    if (ph === 'matchOver') {
      e.resetMatch(g.state);
      this.chargeStakes(g);
    } else if (ph !== 'roundOver') return;
    e.startRound(g.state);
    this.afterMove(g);
  }

  // ---------- Ichki ----------

  private start(g: TableRoom) {
    const used = new Set(g.seats.map((s) => s.name));
    const bots = BOT_NAMES.filter((n) => !used.has(n));
    while (g.seats.length < g.playerCount) {
      g.seats.push({ userId: null, name: bots.shift() ?? `Bot ${g.seats.length + 1}`, photoUrl: null, isBot: true });
    }
    const e = ENGINES[g.game];
    g.state = e.newMatch(g.playerCount);
    e.startRound(g.state);
    g.started = true;
    this.chargeStakes(g);
    this.afterMove(g);
  }

  private chargeStakes(g: TableRoom) {
    g.paid = new Map();
    g.settled = false;
    if (!this.economy || g.stake <= 0) return;
    for (const s of g.seats) {
      if (s.isBot || !s.userId) continue;
      g.paid.set(s.userId, this.economy.store.charge(s.userId, g.stake));
      this.economy.pushMe(s.userId);
    }
  }

  private settle(g: TableRoom) {
    if (g.settled || !this.economy) return;
    g.settled = true;
    const winners = new Set(ENGINES[g.game].winners(g.state));
    this.economy.settle(
      g.game,
      g.stake,
      g.seats.map((s, i) => ({ userId: s.userId, won: winners.has(i), paid: s.userId ? g.paid.get(s.userId) ?? 0 : 0 }))
    );
  }

  private afterMove(g: TableRoom) {
    if (g.started && ENGINES[g.game].phase(g.state) === 'matchOver') this.settle(g);
    g.moveNo += 1;
    this.broadcast(g);
    this.schedule(g);
  }

  private clearTimer(g: TableRoom) {
    if (g.timer) clearTimeout(g.timer);
    g.timer = null;
  }

  private schedule(g: TableRoom) {
    this.clearTimer(g);
    if (!g.started) return;
    if (!g.seats.some((s) => !s.isBot && s.userId)) return;
    const e = ENGINES[g.game];
    const ph = e.phase(g.state);
    if (ph === 'resolving') {
      g.timer = setTimeout(() => {
        e.resolve(g.state);
        this.afterMove(g);
      }, RESOLVE_MS);
      return;
    }
    if (ph !== 'playing') return;
    const actor = e.actor(g.state);
    if (actor === null) return;
    if (g.seats[actor].isBot) {
      g.timer = setTimeout(() => this.autoMove(g, actor), BOT_DELAY_MS);
      return;
    }
    if (g.deadlineKey !== g.moveNo || g.deadline === null) {
      g.deadlineKey = g.moveNo;
      g.deadline = Date.now() + TURN_TIME_MS;
      this.broadcast(g);
    }
    g.timer = setTimeout(() => {
      const uid = g.seats[actor].userId;
      if (uid) this.sendError(uid, 'Vaqt tugadi — avtomatik yurildi');
      this.autoMove(g, actor);
    }, Math.max(0, g.deadline - Date.now()));
  }

  private autoMove(g: TableRoom, seat: number) {
    const e = ENGINES[g.game];
    if (e.actor(g.state) !== seat) return this.schedule(g);
    let err = e.act(g.state, seat, e.bot(g.state, seat));
    if (err) {
      // Zaxira: birinchi ruxsat etilgan karta yoki tugma
      const v = e.view(g.state, seat);
      const tries: EngineAction[] = [
        ...v.playable.map((id) => ({ type: 'play', cardIds: [id], suit: 'hearts' as const })),
        ...v.actions.map((b) => ({ type: b.id })),
      ];
      for (const t of tries) {
        err = e.act(g.state, seat, t);
        if (!err) break;
      }
      if (err) console.error(`[${g.game}] bot yurish topolmadi:`, err);
    }
    if (!err) this.afterMove(g);
  }

  private sendError(userId: string, message: string) {
    const sid = this.userSockets.get(userId);
    if (sid) this.io.to(sid).emit('table:error', message);
  }

  private broadcast(g: TableRoom) {
    this.onRoomsChanged();
    const e = ENGINES[g.game];
    const names = g.seats.map((s) => s.name);
    const phase = g.started ? e.phase(g.state) : 'waiting';
    const actor = g.started ? e.actor(g.state) : null;
    const humanTurn = actor !== null && g.seats[actor] && !g.seats[actor].isBot;
    const turnRemainingMs = humanTurn && g.deadline !== null ? Math.max(0, g.deadline - Date.now()) : null;
    const result = g.started ? e.result(g.state, names) : null;
    g.seats.forEach((s, i) => {
      if (s.isBot || !s.userId) return;
      const sid = this.userSockets.get(s.userId);
      if (!sid) return;
      const msg: TableStateMsg = {
        roomId: g.roomId,
        game: g.game,
        roomName: g.name,
        stake: g.stake,
        phase,
        isHost: g.hostUserId === s.userId,
        mySeat: i,
        playerCount: g.playerCount,
        players: g.seats.map((x) => ({ userId: x.isBot ? null : x.userId, name: x.name, isBot: x.isBot, photoUrl: x.photoUrl })),
        view: g.started ? e.view(g.state, i) : null,
        result,
        turnRemainingMs,
        turnTimeMs: TURN_TIME_MS,
      };
      this.io.to(sid).emit('table:state', msg);
    });
  }
}

function sanitize(a: EngineAction): EngineAction {
  const suits = ['spades', 'clubs', 'diamonds', 'hearts'];
  return {
    type: String(a?.type ?? 'play').slice(0, 12),
    cardIds: Array.isArray(a?.cardIds) ? a.cardIds.slice(0, 8).map(String) : undefined,
    suit: suits.includes(a?.suit as string) ? a.suit : undefined,
  };
}
