// 108: 36 karta, 5 tadan. Mast yoki qiymat bir xil karta tashlanadi.
// 8 — yana o'zi yuradi (yopish shart), 6 — keyingisi 1 ta ko'taradi, 7 — 2 ta ko'taradi
// (ko'targan yurmaydi; ustiga xuddi shu kartani qo'yib keyingisiga qo'shib uzatsa bo'ladi),
// Tuz — keyingisi yurmaydi, Dama — istalgan joyga, mastni o'zgartiradi,
// Pika Qiroli — keyingisi 4 ta ko'taradi va yurmaydi.
// Qolgan kartalar ochko: 108 dan oshgan chiqadi, roppa-rosa 108 — 0 ga tushadi.
import type { Card, Suit } from '../rules/burkozelRules';
import {
  Engine, PlayerView, RoundResult, EnginePhase,
  createDeck36, DURAK_STRENGTH, pickCards, removeCards, shuffle, suitName, sumPoints, SUITS,
} from './types';

const HAND = 5;
const LIMIT = 108;

export interface G108State {
  n: number;
  hands: Card[][];
  deck: Card[];
  pile: Card[];
  suit: Suit;
  turn: number;
  mustCover: boolean;
  drew: boolean;
  /** 6 yoki 7 dan keyin yig'ilgan ko'tarish */
  pending: { rank: '6' | '7'; count: number } | null;
  scores: number[];
  out: boolean[];
  phase: EnginePhase;
  round: number;
  starter: number;
  result: RoundResult | null;
  last: { winner: number; gains: number[]; newlyOut: number[]; reset: number[] } | null;
}

const top = (s: G108State) => s.pile[s.pile.length - 1];

function canPlay(s: G108State, c: Card): boolean {
  if (s.pending) return c.rank === s.pending.rank;
  const t = top(s);
  if (c.rank === 'Q') return true;
  return c.suit === s.suit || c.rank === t.rank;
}

function nextIn(s: G108State, from: number): number {
  for (let k = 1; k <= s.n; k++) {
    const j = (from + k) % s.n;
    if (!s.out[j]) return j;
  }
  return from;
}

function drawOne(s: G108State, seat: number): boolean {
  if (s.deck.length === 0) {
    if (s.pile.length <= 1) return false;
    const t = s.pile.pop()!;
    s.deck = shuffle(s.pile);
    s.pile = [t];
  }
  s.hands[seat].push(s.deck.shift()!);
  return true;
}

function handPoints(cards: Card[]) {
  return sumPoints(cards);
}

function endRound(s: G108State, winner: number, lastCard: Card) {
  const gains = s.hands.map((h, i) => {
    if (s.out[i]) return 0;
    if (i === winner) return lastCard.rank === 'Q' ? (lastCard.suit === 'spades' ? -40 : -20) : 0;
    return handPoints(h);
  });
  const newlyOut: number[] = [];
  const reset: number[] = [];
  gains.forEach((g, i) => {
    if (s.out[i]) return;
    s.scores[i] += g;
    if (s.scores[i] === LIMIT) { s.scores[i] = 0; reset.push(i); }
    else if (s.scores[i] > LIMIT) { s.out[i] = true; newlyOut.push(i); }
  });
  s.last = { winner, gains, newlyOut, reset };
  const alive = s.out.filter((o) => !o).length;
  const matchOver = alive <= 1;
  s.phase = matchOver ? 'matchOver' : 'roundOver';
  s.result = { title: '', lines: [], matchOver };
}

export const g108Engine: Engine<G108State> = {
  id: 'g108',

  newMatch(n) {
    return {
      n, hands: [], deck: [], pile: [], suit: 'hearts', turn: 0, mustCover: false, drew: false,
      scores: new Array(n).fill(0), out: new Array(n).fill(false), phase: 'playing', round: 0, starter: -1, pending: null,
      result: null, last: null,
    };
  },

  resetMatch(s) {
    s.scores = new Array(s.n).fill(0);
    s.out = new Array(s.n).fill(false);
    s.round = 0;
    s.starter = -1;
  },

  startRound(s) {
    s.round += 1;
    s.deck = createDeck36(DURAK_STRENGTH);
    s.hands = s.out.map((o) => (o ? [] : s.deck.splice(0, HAND)));
    s.pile = [s.deck.shift()!];
    s.suit = top(s).suit;
    s.starter = nextIn(s, s.starter < 0 ? s.n - 1 : s.starter);
    s.turn = s.starter;
    s.mustCover = false;
    s.drew = false;
    s.pending = null;
    s.phase = 'playing';
    s.result = null;
  },

  phase: (s) => s.phase,
  actor: (s) => (s.phase === 'playing' ? s.turn : null),

  act(s, seat, a) {
    if (s.phase !== 'playing' || seat !== s.turn) return 'Hozir sizning navbatingiz emas';

    if (s.pending) {
      if (a.type === 'take') {
        for (let i = 0; i < s.pending.count; i++) drawOne(s, seat);
        s.pending = null;
        s.turn = nextIn(s, seat);
        return null;
      }
      if (a.type !== 'play') return `${s.pending.count} ta ko‘taring yoki ${s.pending.rank} tashlang`;
    }
    if (a.type === 'draw') {
      if (s.drew && !s.mustCover) return 'Bitta karta oldingiz — tashlang yoki “Pas”';
      if (!drawOne(s, seat)) return 'Koloda bo‘sh — “Pas” bosing';
      s.drew = true;
      return null;
    }
    if (a.type === 'pass') {
      const canDraw = s.deck.length > 0 || s.pile.length > 1;
      if (!s.drew && canDraw) return 'Avval kolodadan karta oling';
      if (s.mustCover && canDraw) return '8 ni yopish shart — karta oling';
      s.mustCover = false;
      s.drew = false;
      s.turn = nextIn(s, seat);
      return null;
    }

    const cards = pickCards(s.hands[seat], a.cardIds);
    if (!cards) return 'Karta tanlang';
    if (!cards.every((c) => c.rank === cards[0].rank)) return 'Faqat bir xil qiymatli kartalar';
    if (!canPlay(s, cards[0])) return 'Mast yoki qiymat mos emas';
    const last = cards[cards.length - 1];
    if (last.rank === 'Q' && !a.suit) return 'Mastni tanlang';

    s.hands[seat] = removeCards(s.hands[seat], cards);
    s.pile.push(...cards);
    s.suit = last.rank === 'Q' ? a.suit! : last.suit;
    s.drew = false;
    const k = cards.length;
    const rank = last.rank;

    if (rank === '8') {
      s.mustCover = true; // yana o'zi yuradi
      return null;
    }
    s.mustCover = false;
    let next = nextIn(s, seat);
    if (rank === '6' || rank === '7') {
      const add = (rank === '6' ? 1 : 2) * k;
      s.pending = { rank, count: (s.pending?.count ?? 0) + add };
    }
    if (s.hands[seat].length === 0) {
      // Oxirgi karta 6/7 bo'lsa ham keyingisi ko'taradi
      if (s.pending) {
        for (let i = 0; i < s.pending.count; i++) drawOne(s, next);
        s.pending = null;
      }
      endRound(s, seat, last);
      return null;
    }
    if (rank === 'A') {
      for (let i = 0; i < k; i++) next = nextIn(s, next);
    } else if (rank === 'K' && cards.some((c) => c.suit === 'spades')) {
      for (let i = 0; i < 4; i++) drawOne(s, next);
      next = nextIn(s, next);
    }
    s.turn = next;
    return null;
  },

  resolve() {},

  bot(s, seat) {
    const hand = s.hands[seat];
    const opts = hand.filter((c) => canPlay(s, c));
    if (s.pending) {
      return opts.length ? { type: 'play', cardIds: opts.map((c) => c.id) } : { type: 'take' };
    }
    if (opts.length === 0) {
      const canDraw = s.deck.length > 0 || s.pile.length > 1;
      return (s.drew && !s.mustCover) || !canDraw ? { type: 'pass' } : { type: 'draw' };
    }
    // Damani oxiriga saqlaymiz, zarar beruvchi va qimmat kartalarni birinchi tashlaymiz
    const score = (c: Card) =>
      (c.rank === 'Q' ? -50 : 0) + (c.rank === '7' ? 30 : 0) + (c.rank === 'K' && c.suit === 'spades' ? 35 : 0) +
      (c.rank === '6' ? 15 : 0) + (c.rank === 'A' ? 12 : 0) + (c.rank === '8' ? -5 : 0) + c.points;
    const pick = [...opts].sort((a, b) => score(b) - score(a))[0];
    const same = hand.filter((c) => c.rank === pick.rank && c.id !== pick.id && pick.rank !== 'Q');
    const cards = [pick, ...same];
    const rest = hand.filter((c) => !cards.includes(c));
    const counts = SUITS.map((su) => rest.filter((c) => c.suit === su).length);
    const suit = SUITS[counts.indexOf(Math.max(...counts))];
    return { type: 'play', cardIds: cards.map((c) => c.id), suit };
  },

  view(s, seat) {
    const myTurn = s.phase === 'playing' && s.turn === seat;
    const canDraw = s.deck.length > 0 || s.pile.length > 1;
    const actions = [];
    if (myTurn && s.pending) actions.push({ id: 'take', label: `${s.pending.count} ta ko‘tarish` });
    else if (myTurn) {
      if ((!s.drew || s.mustCover) && canDraw) actions.push({ id: 'draw', label: 'Karta olish' });
      if ((s.drew && !s.mustCover) || !canDraw) actions.push({ id: 'pass', label: 'Pas' });
    }
    return {
      seats: s.hands.map((h, i) => ({
        cardCount: h.length,
        score: s.out[i] ? `Chiqdi (${s.scores[i]})` : `${s.scores[i]} / ${LIMIT}`,
        out: s.out[i],
      })),
      hand: s.hands[seat] ?? [],
      turn: s.phase === 'playing' ? s.turn : null,
      deckCount: s.deck.length,
      trumpCard: null,
      trumpSuit: null,
      center: { kind: 'pile', top: top(s) ?? null, suit: s.suit, pileCount: s.pile.length },
      actions,
      playable: myTurn ? s.hands[seat].filter((c) => canPlay(s, c)).map((c) => c.id) : [],
      multi: true,
      suitPickRank: 'Q',
      status: !myTurn ? '' : s.pending ? `${s.pending.rank} tashlang yoki ${s.pending.count} ta ko‘taring` : s.mustCover ? '8 ni yoping!' : s.drew ? 'Olgan kartangizni tashlang yoki Pas' : 'Mast yoki qiymat bo‘yicha tashlang',
      scores: [{ label: 'Mast', value: suitName(s.suit) }, { label: `${LIMIT} dan oshgan chiqadi`, value: `${s.round}-raund` }],
      round: s.round,
    } satisfies PlayerView;
  },

  winners(s) {
    const alive = s.out.map((o, i) => (o ? -1 : i)).filter((i) => i >= 0);
    if (alive.length) return alive;
    const min = Math.min(...s.scores);
    return s.scores.map((x, i) => (x === min ? i : -1)).filter((i) => i >= 0);
  },

  result(s, names) {
    if (!s.result || !s.last) return null;
    const { winner, gains, newlyOut, reset } = s.last;
    const lines = names.map((nm, i) =>
      s.out[i] && !newlyOut.includes(i)
        ? `${nm}: chiqqan`
        : `${nm}: ${gains[i] >= 0 ? '+' : ''}${gains[i]} → ${s.scores[i]}${reset.includes(i) ? ' (108 — nolga tushdi!)' : ''}${newlyOut.includes(i) ? ' — chiqdi' : ''}`
    );
    let title = `${names[winner]} kartasini tugatdi!`;
    if (s.result.matchOver) {
      const alive = s.out.findIndex((o) => !o);
      const champ = alive >= 0 ? alive : s.scores.indexOf(Math.min(...s.scores));
      title = `${names[champ]} g‘olib!`;
    }
    return { ...s.result, title, lines };
  },
};
