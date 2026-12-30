// Kozel: 4 kishi, 2x2 juftlik (0+2 va 1+3), 36 karta, 9 tadan.
// Kozir — chillik (♣); valetlar doim eng katta kozir: J♣ > J♠ > J♥ > J♦.
// Mastga yurish shart. 61+ ochko olgan juftlik raundni yutadi; yutqazganga "ko'z" yoziladi.
// 12 ko'zga yetgan juftlik — "Kozel".
import type { Card, Suit } from '../rules/burkozelRules';
import {
  Engine, PlayerView, RoundResult, EnginePhase,
  createDeck36, BURA_STRENGTH, pickCards, removeCards, sumPoints, suitName,
} from './types';

const TRUMP: Suit = 'clubs';
const EYES_TO_END = 12;
const JACK_ORDER: Suit[] = ['diamonds', 'hearts', 'spades', 'clubs'];

export interface KozelState {
  n: 4;
  hands: Card[][];
  throws: { seat: number; cards: Card[]; beaten: boolean }[];
  lead: number;
  turn: number;
  taken: Card[][]; // juftlik bo'yicha [0], [1]
  tricks: number[];
  eyes: number[];
  carry: number; // 60:60 bo'lsa keyingi raundga o'tadi
  phase: EnginePhase;
  round: number;
  result: RoundResult | null;
  last: { winTeam: number | null; eyes: number; points: number[] };
}

const team = (seat: number) => seat % 2;
const isTrump = (c: Card) => c.rank === 'J' || c.suit === TRUMP;
const effSuit = (c: Card): Suit => (isTrump(c) ? TRUMP : c.suit);
/** Kuch: valetlar 100+, kozirlar 50+, qolganlar o'z mastida */
const power = (c: Card) => (c.rank === 'J' ? 100 + JACK_ORDER.indexOf(c.suit) : c.suit === TRUMP ? 50 + c.strength : c.strength);

function trickWinner(throws: KozelState['throws']): number {
  const led = effSuit(throws[0].cards[0]);
  let best = 0;
  throws.forEach((t, i) => {
    const c = t.cards[0];
    const b = throws[best].cards[0];
    const cWins = isTrump(c) ? !isTrump(b) || power(c) > power(b) : !isTrump(b) && effSuit(c) === led && power(c) > power(b);
    if (i > 0 && cWins) best = i;
  });
  return best;
}

function legal(s: KozelState, seat: number): Card[] {
  const hand = s.hands[seat];
  if (s.throws.length === 0) return hand;
  const led = effSuit(s.throws[0].cards[0]);
  const follow = hand.filter((c) => effSuit(c) === led);
  return follow.length ? follow : hand;
}

export const kozelEngine: Engine<KozelState> = {
  id: 'kozel',

  newMatch() {
    return {
      n: 4, hands: [], throws: [], lead: 0, turn: 0, taken: [[], []], tricks: [0, 0], eyes: [0, 0], carry: 0,
      phase: 'playing', round: 0, result: null, last: { winTeam: null, eyes: 0, points: [0, 0] },
    };
  },

  resetMatch(s) {
    s.eyes = [0, 0];
    s.carry = 0;
    s.round = 0;
  },

  startRound(s) {
    s.round += 1;
    const deck = createDeck36(BURA_STRENGTH);
    s.hands = [0, 1, 2, 3].map((i) => deck.slice(i * 9, i * 9 + 9));
    s.throws = [];
    s.taken = [[], []];
    s.tricks = [0, 0];
    s.lead = (s.round - 1) % 4;
    s.turn = s.lead;
    s.phase = 'playing';
    s.result = null;
  },

  phase: (s) => s.phase,
  actor: (s) => (s.phase === 'playing' ? s.turn : null),

  act(s, seat, a) {
    if (s.phase !== 'playing' || seat !== s.turn) return 'Hozir sizning navbatingiz emas';
    const cards = pickCards(s.hands[seat], a.cardIds);
    if (!cards || cards.length !== 1) return 'Bitta karta tanlang';
    if (!legal(s, seat).some((c) => c.id === cards[0].id)) return 'Mastga yurish shart!';
    s.throws.push({ seat, cards, beaten: false });
    const w = trickWinner(s.throws);
    s.throws.forEach((t, i) => (t.beaten = i === w && i > 0));
    s.hands[seat] = removeCards(s.hands[seat], cards);
    if (s.throws.length === 4) s.phase = 'resolving';
    else s.turn = (seat + 1) % 4;
    return null;
  },

  resolve(s) {
    if (s.phase !== 'resolving') return;
    const winner = s.throws[trickWinner(s.throws)].seat;
    s.taken[team(winner)].push(...s.throws.flatMap((t) => t.cards));
    s.tricks[team(winner)] += 1;
    s.throws = [];
    if (s.hands.every((h) => h.length === 0)) {
      const pts = [sumPoints(s.taken[0]), sumPoints(s.taken[1])];
      let winTeam: number | null = pts[0] >= 61 ? 0 : pts[1] >= 61 ? 1 : null;
      let eyes = 0;
      if (winTeam !== null) {
        const lose = 1 - winTeam;
        eyes = s.tricks[lose] === 0 ? 3 : pts[lose] < 30 ? 2 : 1;
        eyes += s.carry;
        s.carry = 0;
        s.eyes[lose] += eyes;
      } else {
        s.carry += 1;
        winTeam = null;
      }
      s.last = { winTeam, eyes, points: pts };
      const matchOver = s.eyes.some((e) => e >= EYES_TO_END);
      s.phase = matchOver ? 'matchOver' : 'roundOver';
      s.result = { title: '', lines: [], matchOver };
      return;
    }
    s.lead = winner;
    s.turn = winner;
    s.phase = 'playing';
  },

  bot(s, seat) {
    const opts = legal(s, seat);
    const byPower = [...opts].sort((a, b) => power(a) - power(b));
    if (s.throws.length === 0) {
      const ace = opts.find((c) => c.rank === 'A' && !isTrump(c));
      const lowPlain = byPower.find((c) => !isTrump(c));
      return { type: 'play', cardIds: [(ace ?? lowPlain ?? byPower[0]).id] };
    }
    const w = trickWinner(s.throws);
    const partnerWinning = team(s.throws[w].seat) === team(seat);
    const winsWith = (c: Card) => trickWinner([...s.throws, { seat, cards: [c], beaten: false }]) === s.throws.length;
    if (partnerWinning) {
      // Sherikka ochko qo'shamiz
      const fat = [...opts].sort((a, b) => b.points - a.points || power(a) - power(b)).find((c) => c.rank !== 'J');
      return { type: 'play', cardIds: [(fat ?? byPower[0]).id] };
    }
    const win = byPower.find(winsWith);
    if (win) return { type: 'play', cardIds: [win.id] };
    const cheap = [...opts].sort((a, b) => a.points - b.points || power(a) - power(b))[0];
    return { type: 'play', cardIds: [cheap.id] };
  },

  view(s, seat) {
    const myTurn = s.phase === 'playing' && s.turn === seat;
    const pts = [sumPoints(s.taken[0]), sumPoints(s.taken[1])];
    const my = team(seat);
    return {
      seats: s.hands.map((h, i) => ({ cardCount: h.length, score: `${pts[team(i)]} ochko`, teamId: team(i) })),
      hand: s.hands[seat] ?? [],
      turn: s.phase === 'playing' ? s.turn : null,
      deckCount: 0,
      trumpCard: null,
      trumpSuit: TRUMP,
      center: { kind: 'throws', throws: s.throws.map((t) => ({ ...t })) },
      actions: [],
      playable: myTurn ? legal(s, seat).map((c) => c.id) : [],
      multi: false,
      status: myTurn ? (s.throws.length ? 'Mastga yuring' : 'Yurish sizdan') : '',
      scores: [
        { label: 'Bizning ko‘z', value: `${s.eyes[my]}` },
        { label: 'Kozir', value: `${suitName(TRUMP)} + valetlar` },
        { label: 'Raqib ko‘z', value: `${s.eyes[1 - my]}` },
      ],
      round: s.round,
    } satisfies PlayerView;
  },

  winners(s) {
    const losing = s.eyes[0] >= s.eyes[1] ? 0 : 1;
    return [0, 1, 2, 3].filter((i) => i % 2 !== losing);
  },

  result(s, names) {
    if (!s.result) return null;
    const teamName = (t: number) => `${names[t]} va ${names[t + 2]}`;
    const { winTeam, eyes, points } = s.last;
    const title = winTeam === null ? '60:60 — durang, ko‘zlar keyingi raundga' : `${teamName(winTeam)} yutdi! (+${eyes} ko‘z raqibga)`;
    const lines = [0, 1].map((t) => `${teamName(t)}: ${points[t]} ochko · ${s.eyes[t]} ko‘z`);
    if (s.result.matchOver) {
      const loser = s.eyes[0] >= EYES_TO_END ? 0 : 1;
      lines.push(`${teamName(loser)} — KOZEL! O‘yin tugadi`);
    }
    return { ...s.result, title, lines };
  },
};
