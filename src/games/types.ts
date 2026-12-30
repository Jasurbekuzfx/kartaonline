// Bir nechta karta o'yini uchun umumiy dvigatel interfeysi.
// Qoidalar serverda ishlaydi (server-authoritative), klient faqat "view"ni chizadi.
import type { Card, Rank, Suit } from '../rules/burkozelRules';
import { SUIT_INFO } from '../rules/burkozelRules';

export type GameId = 'burkozel' | 'durak' | 'bura' | 'kozel' | 'g108';
export type TableGameId = Exclude<GameId, 'burkozel'>;

export interface GameMeta {
  id: GameId;
  name: string;
  short: string;
  counts: (2 | 3 | 4)[];
  defaultCount: 2 | 3 | 4;
  deckSize: 32 | 36;
}

export const GAMES: Record<GameId, GameMeta> = {
  burkozel: { id: 'burkozel', name: 'Burkozel', short: '32 karta · 4 tadan', counts: [2, 3, 4], defaultCount: 4, deckSize: 32 },
  durak: { id: 'durak', name: 'Durak', short: '36 karta · 6 tadan', counts: [2, 3, 4], defaultCount: 2, deckSize: 36 },
  bura: { id: 'bura', name: 'Bura', short: '36 karta · 3 tadan', counts: [2, 3, 4], defaultCount: 2, deckSize: 36 },
  kozel: { id: 'kozel', name: 'Kozel', short: '36 karta · 2x2 juftlik', counts: [4], defaultCount: 4, deckSize: 36 },
  g108: { id: 'g108', name: '108', short: '36 karta · 5 tadan', counts: [2, 3, 4], defaultCount: 3, deckSize: 36 },
};

export const GAME_ORDER: GameId[] = ['burkozel', 'durak', 'bura', 'kozel', 'g108'];

export interface EngineAction {
  type: string; // 'play' yoki o'yinga xos tugma: 'take', 'bito', 'draw', 'pass'
  cardIds?: string[];
  suit?: Suit;
}

export type CenterView =
  | { kind: 'pairs'; pairs: { attack: Card; defense: Card | null }[] }
  | { kind: 'throws'; throws: { seat: number; cards: Card[]; beaten: boolean }[] }
  | { kind: 'pile'; top: Card | null; suit: Suit; pileCount: number };

export interface SeatView {
  cardCount: number;
  /** O'rindiq ostidagi qisqa yozuv: "12 ochko", "Durak: 1" */
  score: string;
  /** Rol: "Hujum", "Himoya", "Chiqdi" */
  role?: string;
  out?: boolean;
  teamId?: number;
}

export interface ActionButton {
  id: string;
  label: string;
}

export interface PlayerView {
  seats: SeatView[];
  hand: Card[];
  turn: number | null;
  deckCount: number;
  trumpCard: Card | null;
  trumpSuit: Suit | null;
  center: CenterView;
  /** Faqat ko'ruvchining navbati bo'lsa to'ldiriladi */
  actions: ActionButton[];
  /** Hozir tashlash mumkin bo'lgan kartalar (yoritiladi) */
  playable: string[];
  /** Bir nechta karta tanlash mumkinmi */
  multi: boolean;
  /** Dama tashlanganda mast tanlash kerak (108) */
  suitPickRank?: Rank;
  status: string;
  scores: { label: string; value: string }[];
  round: number;
}

export interface RoundResult {
  title: string;
  lines: string[];
  matchOver: boolean;
}

export type EnginePhase = 'playing' | 'resolving' | 'roundOver' | 'matchOver';

export interface Engine<S> {
  id: TableGameId;
  newMatch(playerCount: number): S;
  startRound(s: S): void;
  phase(s: S): EnginePhase;
  /** Kim yurishi kerak (null — hech kim, masalan "resolving") */
  actor(s: S): number | null;
  /** Xato matnini qaytaradi yoki null (muvaffaqiyatli) */
  act(s: S, seat: number, a: EngineAction): string | null;
  /** "resolving" bosqichidan keyin chaqiriladi (yurish yig'iladi) */
  resolve(s: S): void;
  bot(s: S, seat: number): EngineAction;
  view(s: S, seat: number): PlayerView;
  result(s: S, names: string[]): RoundResult | null;
  /** Match tugaganda g'olib o'rindiqlar */
  winners(s: S): number[];
  /** Yangi o'yin (match) boshlash uchun holatni tiklash */
  resetMatch(s: S): void;
}

// ---------- Umumiy karta yordamchilari ----------

export const SUITS: Suit[] = ['spades', 'clubs', 'diamonds', 'hearts'];
export const RANKS36: Rank[] = ['6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

/** Durak tartibi: 6 < 7 < 8 < 9 < 10 < J < Q < K < A */
export const DURAK_STRENGTH: Record<Rank, number> = {
  '6': 0, '7': 1, '8': 2, '9': 3, '10': 4, J: 5, Q: 6, K: 7, A: 8,
};
/** Bura/Kozel tartibi: 6 < 7 < 8 < 9 < J < Q < K < 10 < A */
export const BURA_STRENGTH: Record<Rank, number> = {
  '6': 0, '7': 1, '8': 2, '9': 3, J: 4, Q: 5, K: 6, '10': 7, A: 8,
};
export const CARD_POINTS: Record<Rank, number> = {
  '6': 0, '7': 0, '8': 0, '9': 0, '10': 10, J: 2, Q: 3, K: 4, A: 11,
};

export function createDeck36(strength: Record<Rank, number>): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS)
    for (const rank of RANKS36)
      deck.push({ id: `${suit}_${rank}`, suit, rank, points: CARD_POINTS[rank], strength: strength[rank] });
  return shuffle(deck);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const sumPoints = (cards: Card[]) => cards.reduce((t, c) => t + c.points, 0);

export const suitName = (s: Suit) => `${SUIT_INFO[s].symbol} ${SUIT_INFO[s].nameUz}`;
export const cardName = (c: Card) => `${c.rank}${SUIT_INFO[c.suit].symbol}`;

/** Qo'ldan id bo'yicha kartalarni olish; biror id topilmasa null */
export function pickCards(hand: Card[], ids: string[] | undefined): Card[] | null {
  if (!ids || ids.length === 0) return null;
  if (new Set(ids).size !== ids.length) return null;
  const out: Card[] = [];
  for (const id of ids) {
    const c = hand.find((h) => h.id === id);
    if (!c) return null;
    out.push(c);
  }
  return out;
}

export function removeCards(hand: Card[], cards: Card[]): Card[] {
  const ids = new Set(cards.map((c) => c.id));
  return hand.filter((c) => !ids.has(c.id));
}

/** k ta elementli barcha kombinatsiyalar (kichik qo'llar uchun) */
export function combinations<T>(arr: T[], k: number): T[][] {
  const out: T[][] = [];
  const rec = (start: number, acc: T[]) => {
    if (acc.length === k) return void out.push([...acc]);
    for (let i = start; i < arr.length; i++) {
      acc.push(arr[i]);
      rec(i + 1, acc);
      acc.pop();
    }
  };
  rec(0, []);
  return out;
}
