// Bura: 36 karta, 3 tadan. Birinchi yuruvchi 1–3 ta bir mastli karta tashlaydi,
// qolganlar shuncha karta bilan javob beradi; urgan o'yinchi hammasini oladi.
// Raund oxirida jarima Burkozeldagi kabi, 12 jarimaga yetgan yutqazadi.
import type { Card, Suit } from '../rules/burkozelRules';
import { calculatePenaltyPoints, doesPlayBeatCurrentBest } from '../rules/burkozelRules';
import {
  Engine, PlayerView, RoundResult, EnginePhase,
  createDeck36, BURA_STRENGTH, pickCards, removeCards, sumPoints, suitName, combinations,
} from './types';

const HAND = 3;
const MATCH_PENALTY = 12;

export interface BuraState {
  n: number;
  hands: Card[][];
  deck: Card[];
  trumpCard: Card | null;
  trumpSuit: Suit;
  throws: { seat: number; cards: Card[]; beaten: boolean }[];
  lead: number;
  turn: number;
  best: number; // throws ichidagi eng kuchli indeks
  taken: Card[][];
  tricks: number[];
  penalty: number[];
  phase: EnginePhase;
  round: number;
  result: RoundResult | null;
  lastPenalties: { penalty: number; label: string }[];
}

const required = (s: BuraState) => s.throws[0]?.cards.length ?? 0;

function leadMax(s: BuraState) {
  const others = s.hands.filter((h, i) => i !== s.lead && h.length > 0).map((h) => h.length);
  return Math.min(HAND, s.hands[s.lead].length, ...(others.length ? others : [HAND]));
}

function validLead(cards: Card[], max: number): string | null {
  if (cards.length > max) return `Ko‘pi bilan ${max} ta karta`;
  if (!cards.every((c) => c.suit === cards[0].suit)) return 'Faqat bir xil mastdagi kartalar';
  return null;
}

function nextWithCards(s: BuraState, from: number): number | null {
  for (let k = 1; k < s.n; k++) {
    const j = (from + k) % s.n;
    if (j === s.lead) return null;
    if (s.hands[j].length > 0) return j;
  }
  return null;
}

function refill(s: BuraState, from: number) {
  let given = true;
  while (s.deck.length > 0 && given) {
    given = false;
    for (let k = 0; k < s.n && s.deck.length > 0; k++) {
      const i = (from + k) % s.n;
      if (s.hands[i].length < HAND) { s.hands[i].push(s.deck.shift()!); given = true; }
    }
  }
  if (s.deck.length === 0) s.trumpCard = null;
}

function finishRound(s: BuraState) {
  s.lastPenalties = s.hands.map((_, i) => {
    const r = calculatePenaltyPoints(sumPoints(s.taken[i]), s.tricks[i]);
    return { penalty: r.penalty, label: r.statusLabel };
  });
  s.lastPenalties.forEach((p, i) => (s.penalty[i] += p.penalty));
  const matchOver = s.penalty.some((p) => p >= MATCH_PENALTY);
  s.phase = matchOver ? 'matchOver' : 'roundOver';
  s.result = { title: '', lines: [], matchOver };
}

export const buraEngine: Engine<BuraState> = {
  id: 'bura',

  newMatch(n) {
    return {
      n, hands: [], deck: [], trumpCard: null, trumpSuit: 'hearts', throws: [], lead: 0, turn: 0, best: 0,
      taken: [], tricks: [], penalty: new Array(n).fill(0), phase: 'playing', round: 0, result: null, lastPenalties: [],
    };
  },

  resetMatch(s) {
    s.penalty = new Array(s.n).fill(0);
    s.round = 0;
  },

  startRound(s) {
    s.round += 1;
    s.deck = createDeck36(BURA_STRENGTH);
    s.hands = Array.from({ length: s.n }, () => s.deck.splice(0, HAND));
    s.trumpCard = s.deck[s.deck.length - 1];
    s.trumpSuit = s.trumpCard.suit;
    s.taken = Array.from({ length: s.n }, () => []);
    s.tricks = new Array(s.n).fill(0);
    s.throws = [];
    s.lead = (s.round - 1) % s.n;
    s.turn = s.lead;
    s.phase = 'playing';
    s.result = null;
  },

  phase: (s) => s.phase,
  actor: (s) => (s.phase === 'playing' ? s.turn : null),

  act(s, seat, a) {
    if (s.phase !== 'playing' || seat !== s.turn) return 'Hozir sizning navbatingiz emas';
    const cards = pickCards(s.hands[seat], a.cardIds);
    if (!cards) return 'Karta tanlang';
    if (s.throws.length === 0) {
      const err = validLead(cards, leadMax(s));
      if (err) return err;
      s.throws.push({ seat, cards, beaten: false });
      s.best = 0;
    } else {
      const need = Math.min(required(s), s.hands[seat].length);
      if (cards.length !== need) return `Aniq ${need} ta karta tashlang`;
      const beaten = doesPlayBeatCurrentBest(cards, s.throws[s.best].cards, s.trumpSuit);
      s.throws.push({ seat, cards, beaten });
      if (beaten) s.best = s.throws.length - 1;
    }
    s.hands[seat] = removeCards(s.hands[seat], cards);
    const nx = nextWithCards(s, seat);
    if (nx === null) s.phase = 'resolving';
    else s.turn = nx;
    return null;
  },

  resolve(s) {
    if (s.phase !== 'resolving') return;
    const winner = s.throws[s.best].seat;
    s.taken[winner].push(...s.throws.flatMap((t) => t.cards));
    s.tricks[winner] += 1;
    s.throws = [];
    refill(s, winner);
    if (s.hands.every((h) => h.length === 0)) return finishRound(s);
    s.lead = s.hands[winner].length > 0 ? winner : (nextWithCardsFrom(s, winner));
    s.turn = s.lead;
    s.phase = 'playing';
  },

  bot(s, seat) {
    const hand = s.hands[seat];
    const t = s.trumpSuit;
    const val = (c: Card) => c.points + (c.suit === t ? 15 : 0) + c.strength;
    if (s.throws.length === 0) {
      // Bir mastli eng ko'p sonli to'plam, aks holda eng arzon karta
      const max = leadMax(s);
      const bySuit = new Map<Suit, Card[]>();
      hand.forEach((c) => bySuit.set(c.suit, [...(bySuit.get(c.suit) ?? []), c]));
      const strongSet = [...bySuit.values()].find((g) => g.length >= 2 && g.length <= max && g.every((c) => c.strength >= 6));
      if (strongSet) return { type: 'play', cardIds: strongSet.map((c) => c.id) };
      const cheap = [...hand].sort((a, b) => val(a) - val(b))[0];
      return { type: 'play', cardIds: [cheap.id] };
    }
    const need = Math.min(required(s), hand.length);
    const target = s.throws[s.best].cards;
    const stake = sumPoints(s.throws.flatMap((x) => x.cards));
    const combos = combinations(hand, need);
    const winning = combos
      .filter((c) => doesPlayBeatCurrentBest(c, target, t))
      .sort((a, b) => a.reduce((x, c) => x + val(c), 0) - b.reduce((x, c) => x + val(c), 0));
    if (winning.length && (stake >= 10 || winning[0].every((c) => c.suit !== t))) {
      return { type: 'play', cardIds: winning[0].map((c) => c.id) };
    }
    const dump = combos.sort((a, b) => a.reduce((x, c) => x + val(c), 0) - b.reduce((x, c) => x + val(c), 0))[0];
    return { type: 'play', cardIds: dump.map((c) => c.id) };
  },

  view(s, seat) {
    const myTurn = s.phase === 'playing' && s.turn === seat;
    const leading = s.throws.length === 0;
    return {
      seats: s.hands.map((h, i) => ({
        cardCount: h.length,
        score: `${sumPoints(s.taken[i] ?? [])} ochko · ${s.penalty[i]} jarima`,
      })),
      hand: s.hands[seat] ?? [],
      turn: s.phase === 'playing' ? s.turn : null,
      deckCount: s.deck.length,
      trumpCard: s.trumpCard,
      trumpSuit: s.trumpSuit,
      center: { kind: 'throws', throws: s.throws.map((t) => ({ ...t })) },
      actions: [],
      playable: myTurn ? s.hands[seat].map((c) => c.id) : [],
      multi: true,
      status: !myTurn ? '' : leading ? `1–${leadMax(s)} ta bir mastli karta tashlang` : `${Math.min(required(s), s.hands[seat].length)} ta karta tashlang`,
      scores: [{ label: 'Kozir', value: suitName(s.trumpSuit) }, { label: `${MATCH_PENALTY} jarimagacha`, value: `${s.round}-raund` }],
      round: s.round,
    } satisfies PlayerView;
  },

  winners(s) {
    const min = Math.min(...s.penalty);
    return s.penalty.map((p, i) => (p === min ? i : -1)).filter((i) => i >= 0);
  },

  result(s, names) {
    if (!s.result) return null;
    const lines = names.map((nm, i) => {
      const p = s.lastPenalties[i];
      return `${nm}: ${sumPoints(s.taken[i])} ochko — ${p ? `+${p.penalty}` : ''} (jami ${s.penalty[i]})`;
    });
    const best = s.taken.map((t) => sumPoints(t));
    const top = best.indexOf(Math.max(...best));
    let title = `${names[top]} raundni yutdi!`;
    if (s.result.matchOver) {
      const loser = s.penalty.indexOf(Math.max(...s.penalty));
      title = `${names[loser]} ${MATCH_PENALTY} jarimaga yetdi — o‘yin tugadi`;
    }
    return { ...s.result, title, lines };
  },
};

function nextWithCardsFrom(s: BuraState, from: number): number {
  for (let k = 1; k <= s.n; k++) {
    const j = (from + k) % s.n;
    if (s.hands[j].length > 0) return j;
  }
  return from;
}
