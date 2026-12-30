// Durak (podkidnoy): 36 karta, 6 tadan, kozir oxirgi kartadan.
// Soddalashtirish: kartani faqat asosiy hujumchi qo'shadi.
import type { Card, Suit } from '../rules/burkozelRules';
import {
  Engine, PlayerView, RoundResult, EnginePhase,
  createDeck36, DURAK_STRENGTH, pickCards, removeCards, suitName,
} from './types';

const HAND = 6;
const LOSSES_TO_END = 5;

export interface DurakState {
  n: number;
  hands: Card[][];
  deck: Card[];
  trumpCard: Card | null;
  trumpSuit: Suit;
  table: { attack: Card; defense: Card | null }[];
  attacker: number;
  defender: number;
  limit: number;
  phase: EnginePhase;
  losses: number[];
  round: number;
  lastLoser: number | null;
  result: RoundResult | null;
}

const beats = (d: Card, a: Card, trump: Suit) =>
  (d.suit === a.suit && d.strength > a.strength) || (d.suit === trump && a.suit !== trump);

const hasCards = (s: DurakState, i: number) => s.hands[i].length > 0;

/** i dan keyingi qo'lida kartasi bor o'yinchi (koloda bo'lsa hamma o'ynaydi) */
function nextActive(s: DurakState, i: number): number {
  for (let k = 1; k <= s.n; k++) {
    const j = (i + k) % s.n;
    if (hasCards(s, j)) return j;
  }
  return i;
}

const activeCount = (s: DurakState) => s.hands.filter((h) => h.length > 0).length;

function refill(s: DurakState) {
  // Avval hujumchi, so'ng boshqalar, oxirida himoyachi
  const order: number[] = [];
  for (let k = 0; k < s.n; k++) order.push((s.attacker + k) % s.n);
  const sorted = order.filter((i) => i !== s.defender).concat(s.defender);
  for (const i of sorted) {
    while (s.hands[i].length < HAND && s.deck.length > 0) s.hands[i].push(s.deck.shift()!);
  }
  if (s.deck.length === 0) s.trumpCard = null;
}

function beginBout(s: DurakState, attacker: number) {
  s.table = [];
  s.attacker = attacker;
  s.defender = nextActive(s, attacker);
  s.limit = Math.min(HAND, s.hands[s.defender].length);
}

function checkRoundEnd(s: DurakState): boolean {
  if (s.deck.length > 0) return false;
  const left = activeCount(s);
  if (left > 1) return false;
  const loser = s.hands.findIndex((h) => h.length > 0);
  s.lastLoser = loser >= 0 ? loser : null;
  if (loser >= 0) s.losses[loser] += 1;
  const matchOver = s.losses.some((l) => l >= LOSSES_TO_END);
  s.phase = matchOver ? 'matchOver' : 'roundOver';
  s.result = {
    title: loser >= 0 ? '' : 'Durang!',
    lines: [],
    matchOver,
  };
  return true;
}

function endBout(s: DurakState, taken: boolean) {
  const cards = s.table.flatMap((p) => (p.defense ? [p.attack, p.defense] : [p.attack]));
  if (taken) s.hands[s.defender].push(...cards);
  refill(s);
  s.table = [];
  if (checkRoundEnd(s)) return;
  // Bito: himoyachi hujum qiladi; oldi: undan keyingisi
  const nextAttacker = !taken && hasCards(s, s.defender) ? s.defender : nextActive(s, s.defender);
  beginBout(s, nextAttacker);
}

const tableRanks = (s: DurakState) => new Set(s.table.flatMap((p) => [p.attack.rank, p.defense?.rank]).filter(Boolean));
const uncovered = (s: DurakState) => s.table.filter((p) => !p.defense);

function canAdd(s: DurakState): number {
  // Necha karta qo'shish mumkin
  const room = s.limit - s.table.length;
  const defRoom = s.hands[s.defender].length - uncovered(s).length;
  return Math.max(0, Math.min(room, defRoom));
}

function attackPlayable(s: DurakState): Card[] {
  const hand = s.hands[s.attacker];
  if (s.table.length === 0) return hand;
  if (canAdd(s) === 0) return [];
  const ranks = tableRanks(s);
  return hand.filter((c) => ranks.has(c.rank));
}

function defensePlayable(s: DurakState): Card[] {
  const open = uncovered(s);
  return s.hands[s.defender].filter((c) => open.some((p) => beats(c, p.attack, s.trumpSuit)));
}

export const durakEngine: Engine<DurakState> = {
  id: 'durak',

  newMatch(n) {
    return {
      n, hands: [], deck: [], trumpCard: null, trumpSuit: 'hearts', table: [],
      attacker: 0, defender: 1, limit: HAND, phase: 'playing',
      losses: new Array(n).fill(0), round: 0, lastLoser: null, result: null,
    };
  },

  resetMatch(s) {
    s.losses = new Array(s.n).fill(0);
    s.round = 0;
    s.lastLoser = null;
  },

  startRound(s) {
    s.round += 1;
    s.deck = createDeck36(DURAK_STRENGTH);
    s.hands = Array.from({ length: s.n }, () => s.deck.splice(0, HAND));
    s.trumpCard = s.deck[s.deck.length - 1];
    s.trumpSuit = s.trumpCard.suit;
    s.phase = 'playing';
    s.result = null;
    // Birinchi raundda eng kichik kozir egasi, keyin — oldingi duradan keyingi o'yinchi
    let first = 0;
    if (s.lastLoser !== null) first = (s.lastLoser + s.n - 1) % s.n;
    else {
      let best = 99;
      s.hands.forEach((h, i) =>
        h.forEach((c) => {
          if (c.suit === s.trumpSuit && c.strength < best) { best = c.strength; first = i; }
        })
      );
    }
    beginBout(s, first);
  },

  phase: (s) => s.phase,

  actor(s) {
    if (s.phase !== 'playing') return null;
    return uncovered(s).length > 0 ? s.defender : s.attacker;
  },

  act(s, seat, a) {
    if (s.phase !== 'playing' || seat !== this.actor(s)) return 'Hozir sizning navbatingiz emas';

    if (seat === s.defender && uncovered(s).length > 0) {
      if (a.type === 'take') { endBout(s, true); return null; }
      const cards = pickCards(s.hands[seat], a.cardIds);
      if (!cards || cards.length !== 1) return 'Himoya uchun bitta karta tanlang';
      const c = cards[0];
      // Bu karta ura oladigan birinchi ochiq kartani yopadi
      const target = s.table.find((p) => !p.defense && beats(c, p.attack, s.trumpSuit));
      if (!target) return 'Bu karta stoldagi kartani ura olmaydi';
      target.defense = c;
      s.hands[seat] = removeCards(s.hands[seat], [c]);
      // Hujumchining qo'shadigani yo'q bo'lsa — avtomatik bito
      if (uncovered(s).length === 0 && attackPlayable(s).length === 0) endBout(s, false);
      return null;
    }

    // Hujumchi
    if (a.type === 'bito') {
      if (s.table.length === 0) return 'Avval hujum qiling';
      endBout(s, false);
      return null;
    }
    const cards = pickCards(s.hands[seat], a.cardIds);
    if (!cards) return 'Karta tanlang';
    const allowed = new Set(attackPlayable(s).map((c) => c.id));
    if (!cards.every((c) => allowed.has(c.id))) return 'Bu kartani tashlab bo‘lmaydi';
    if (s.table.length === 0 && !cards.every((c) => c.rank === cards[0].rank))
      return 'Bir vaqtda faqat bir xil qiymatli kartalar';
    const max = s.table.length === 0 ? Math.min(s.limit, s.hands[s.defender].length) : canAdd(s);
    if (cards.length > max) return `Ko‘pi bilan ${max} ta karta`;
    s.table.push(...cards.map((c) => ({ attack: c, defense: null })));
    s.hands[seat] = removeCards(s.hands[seat], cards);
    return null;
  },

  resolve() {},

  bot(s, seat) {
    const trump = s.trumpSuit;
    const cost = (c: Card) => c.strength + (c.suit === trump ? 20 : 0);
    if (seat === s.defender && uncovered(s).length > 0) {
      const open = uncovered(s)[0];
      const opts = s.hands[seat].filter((c) => beats(c, open.attack, trump)).sort((a, b) => cost(a) - cost(b));
      // Kolodada ko'p karta bo'lsa qimmat kozirni ayaymiz
      if (opts.length === 0 || (cost(opts[0]) >= 26 && s.deck.length > 8)) return { type: 'take' };
      return { type: 'play', cardIds: [opts[0].id] };
    }
    const opts = attackPlayable(s).sort((a, b) => cost(a) - cost(b));
    if (s.table.length === 0) {
      const c = opts[0];
      const same = opts.filter((o) => o.rank === c.rank && o.suit !== trump).slice(0, Math.min(s.limit, s.hands[s.defender].length));
      return { type: 'play', cardIds: (same.length ? same : [c]).map((x) => x.id) };
    }
    const cheap = opts.find((c) => c.suit !== trump || s.deck.length === 0);
    return cheap ? { type: 'play', cardIds: [cheap.id] } : { type: 'bito' };
  },

  view(s, seat) {
    const myTurn = this.actor(s) === seat;
    const defending = myTurn && seat === s.defender && uncovered(s).length > 0;
    const actions = !myTurn ? [] : defending ? [{ id: 'take', label: 'Olish' }] : s.table.length > 0 ? [{ id: 'bito', label: 'Bito' }] : [];
    const playable = !myTurn ? [] : defending ? defensePlayable(s) : attackPlayable(s);
    return {
      seats: s.hands.map((h, i) => ({
        cardCount: h.length,
        score: `Durak: ${s.losses[i]}`,
        role: s.phase === 'playing' ? (i === s.attacker ? 'Hujum' : i === s.defender ? 'Himoya' : h.length === 0 ? 'Chiqdi' : undefined) : undefined,
        out: s.phase === 'playing' && h.length === 0 && s.deck.length === 0,
      })),
      hand: s.hands[seat] ?? [],
      turn: this.actor(s),
      deckCount: s.deck.length,
      trumpCard: s.trumpCard,
      trumpSuit: s.trumpSuit,
      center: { kind: 'pairs', pairs: s.table.map((p) => ({ ...p })) },
      actions,
      playable: playable.map((c) => c.id),
      multi: !defending,
      status: defending ? 'Kartani urish yoki olish' : myTurn ? (s.table.length ? 'Karta qo‘shing yoki Bito' : 'Hujum qiling') : '',
      scores: [{ label: 'Kozir', value: suitName(s.trumpSuit) }, { label: `Durak ${LOSSES_TO_END} martagacha`, value: `${s.round}-raund` }],
      round: s.round,
    } satisfies PlayerView;
  },

  winners(s) {
    const max = Math.max(...s.losses);
    return s.losses.map((l, i) => (l < max ? i : -1)).filter((i) => i >= 0);
  },

  result: (s, names) => durakResultText(s, names),
};

/** Natija matnini ismlar bilan to'ldirish (menejer chaqiradi) */
export function durakResultText(s: DurakState, names: string[]): RoundResult | null {
  if (!s.result) return null;
  const title = s.lastLoser === null ? 'Durang!' : `${names[s.lastLoser]} — DURAK!`;
  const lines = names.map((n, i) => `${n}: ${s.losses[i]} marta durak`);
  if (s.result.matchOver) lines.push(`${names[s.losses.indexOf(Math.max(...s.losses))]} ${LOSSES_TO_END} marta durak bo‘ldi — o‘yin tugadi`);
  return { ...s.result, title, lines };
}

