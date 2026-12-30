// Virtual tanga iqtisodi, darajalar, ligalar, do'kon, stikerlar, vazifalar va yutuqlar.
// Bu fayl server va klient uchun umumiy (haqiqiy pul bilan bog'liq emas).
import type { GameId } from '../games/types';

export const START_COINS = 5000;
/** O'yin puli — stollarda tikiladigan ikkinchi virtual valyuta (haqiqiy pul emas, chiqarib bo'lmaydi) */
export const START_CASH = 10000;
/** 1 tanga = 10 pul (tanga → pul) */
export const CASH_PER_COIN = 10;
/** Pul → tanga: 20 pul = 1 tanga (qaytarishda kurs past) */
export const CASH_PER_COIN_SELL = 20;
export const STAKES = [0, 1000, 5000, 10000, 50000] as const;
export type Stake = (typeof STAKES)[number];
export const STAKE_NAMES: Record<number, string> = { 0: 'Bepul', 1000: 'Bronza', 5000: 'Kumush', 10000: 'Oltin', 50000: 'Olmos' };
export const QUICK_STAKE = 1000;
export const COMMISSION = 0.05;
export const BOT_WIN_REWARD = 50;
/** Pul tugasa: kuniga bir marta yordam (pulda) */
export const BAILOUT_CASH = 2000;
export const BAILOUT_THRESHOLD = 1000;
export const START_RATING = 1000;

// ---------- Kunlik mukofotlar ----------
export const DAILY_REWARDS = [100, 150, 200, 300, 400, 500, 1000];
export const DAILY_CHEST_BONUS = 500; // 7-kun sandig'i

export const WHEEL_PRIZES: { coins: number; weight: number; label: string }[] = [
  { coins: 50, weight: 30, label: '50' },
  { coins: 100, weight: 25, label: '100' },
  { coins: 150, weight: 20, label: '150' },
  { coins: 250, weight: 12, label: '250' },
  { coins: 500, weight: 8, label: '500' },
  { coins: 1000, weight: 4, label: '1 000' },
  { coins: 0, weight: 1, label: 'Stiker' }, // tasodifiy premium stiker
];

// ---------- Kunlik vazifalar ----------
export type TaskCounter = 'play' | 'win' | 'chat' | 'sticker' | `play_${GameId}`;
export interface DailyTask { id: string; title: string; counter: TaskCounter; goal: number; reward: number }
export const DAILY_TASKS: DailyTask[] = [
  { id: 'first', title: 'Birinchi o‘yin', counter: 'play', goal: 1, reward: 50 },
  { id: 'active', title: '3 ta o‘yin o‘ynang', counter: 'play', goal: 3, reward: 100 },
  { id: 'win', title: '1 marta yuting', counter: 'win', goal: 1, reward: 150 },
  { id: 'chat', title: '3 ta xabar yozing', counter: 'chat', goal: 3, reward: 30 },
  { id: 'sticker', title: '2 ta stiker yuboring', counter: 'sticker', goal: 2, reward: 30 },
  { id: 'durak', title: '2 ta Durak o‘ynang', counter: 'play_durak', goal: 2, reward: 100 },
  { id: 'g108', title: '2 ta 108 o‘ynang', counter: 'play_g108', goal: 2, reward: 100 },
];
export const ALL_TASKS_BONUS = 300;

// ---------- Darajalar ----------
export const LEVELS: { level: number; name: string; xp: number }[] = [
  { level: 1, name: 'Yangi o‘yinchi', xp: 0 },
  { level: 2, name: 'O‘rganuvchi', xp: 100 },
  { level: 3, name: 'Boshlovchi', xp: 250 },
  { level: 4, name: 'Faol', xp: 500 },
  { level: 5, name: 'Mahoratli', xp: 850 },
  { level: 6, name: 'Usta', xp: 1300 },
  { level: 7, name: 'Tajribali', xp: 1900 },
  { level: 8, name: 'Chempion', xp: 2700 },
  { level: 9, name: 'Afsona', xp: 3700 },
  { level: 10, name: 'Karta qiroli', xp: 5000 },
];
export const XP_FINISH = 15;
export const XP_WIN = 20;

export function levelOf(xp: number) {
  let cur = LEVELS[0];
  for (const l of LEVELS) if (xp >= l.xp) cur = l;
  const next = LEVELS.find((l) => l.level === cur.level + 1) ?? null;
  return { ...cur, nextXp: next?.xp ?? null };
}

// ---------- Ligalar ----------
export const LEAGUES: { id: string; name: string; min: number; color: string }[] = [
  { id: 'bronza', name: 'Bronza', min: 0, color: '#CD7F32' },
  { id: 'kumush', name: 'Kumush', min: 1000, color: '#C0C7D0' },
  { id: 'oltin', name: 'Oltin', min: 1200, color: '#F5C45E' },
  { id: 'platina', name: 'Platina', min: 1500, color: '#7FE3D6' },
  { id: 'olmos', name: 'Olmos', min: 1800, color: '#4C9BFF' },
  { id: 'usta', name: 'Usta', min: 2100, color: '#9B7AFF' },
  { id: 'afsona', name: 'Afsona', min: 2400, color: '#FF5268' },
];
export function leagueOf(rating: number) {
  let cur = LEAGUES[0];
  for (const l of LEAGUES) if (rating >= l.min) cur = l;
  return cur;
}

// ---------- Do'kon: karta orqa tomonlari va stol matolari ----------
export interface CardBack { id: string; name: string; price: number; bg: string; pattern: string; emblem: string; border: string; /** Dizayndagi tayyor rasm (public/assets/backs) */ img?: string }
export const CARD_BACKS: CardBack[] = [
  { id: 'back_klassik', name: 'Klassik', price: 0, bg: 'linear-gradient(135deg,#7A1E2B,#3B0A12)', pattern: 'repeating-linear-gradient(45deg,rgba(245,196,94,.25) 0 1px,transparent 1px 5px),repeating-linear-gradient(-45deg,rgba(245,196,94,.25) 0 1px,transparent 1px 5px)', emblem: '♦', border: '#F5C45E' , img: '/assets/backs/klassik.webp' },
  { id: 'back_zumrad', name: 'Zumrad', price: 1000, bg: 'linear-gradient(135deg,#0B5D45,#062A20)', pattern: 'radial-gradient(circle at 50% 50%,rgba(245,196,94,.28) 1px,transparent 1.5px)', emblem: '❖', border: '#F5C45E' , img: '/assets/backs/zumrad.webp' },
  { id: 'back_minimal', name: 'Minimal', price: 1500, bg: 'linear-gradient(135deg,#1C2731,#0E151C)', pattern: 'linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px)', emblem: '◆', border: '#98A6B3' },
  { id: 'back_muz', name: 'Muz', price: 2000, bg: 'linear-gradient(135deg,#7EC8F2,#2B6CB0)', pattern: 'repeating-linear-gradient(60deg,rgba(255,255,255,.25) 0 1px,transparent 1px 6px)', emblem: '❄', border: '#E6F6FF' },
  { id: 'back_qirollik', name: 'Qirollik', price: 2500, bg: 'linear-gradient(135deg,#1A1408,#3A2A0C)', pattern: 'repeating-linear-gradient(45deg,rgba(245,196,94,.32) 0 1px,transparent 1px 6px)', emblem: '♛', border: '#F5C45E' , img: '/assets/backs/qirollik.webp' },
  { id: 'back_galaktika', name: 'Galaktika', price: 3500, bg: 'radial-gradient(circle at 30% 30%,#5B3FD6,#140B3A 70%)', pattern: 'radial-gradient(circle,rgba(255,255,255,.7) .6px,transparent 1px)', emblem: '✦', border: '#B9A6FF' , img: '/assets/backs/galaktika.webp' },
  { id: 'back_ajdar', name: 'Ajdar', price: 4000, bg: 'linear-gradient(135deg,#B3261E,#3D0805)', pattern: 'repeating-radial-gradient(circle at 50% 120%,rgba(255,170,60,.25) 0 2px,transparent 2px 7px)', emblem: '🐉', border: '#FFB14A' },
  { id: 'back_cyber', name: 'Cyber', price: 4500, bg: 'linear-gradient(135deg,#0A0F1E,#14223D)', pattern: 'linear-gradient(90deg,rgba(0,201,135,.35) 1px,transparent 1px),linear-gradient(rgba(76,155,255,.35) 1px,transparent 1px)', emblem: '⌬', border: '#00C987' },
  { id: 'back_samarqand', name: 'Samarqand', price: 5000, bg: 'linear-gradient(135deg,#0E4D8C,#062544)', pattern: 'repeating-conic-gradient(from 45deg,rgba(245,196,94,.35) 0 10deg,transparent 10deg 45deg)', emblem: '✷', border: '#F5C45E' , img: '/assets/backs/samarqand.webp' },
  { id: 'back_olmos', name: 'Olmos', price: 7500, bg: 'linear-gradient(135deg,#2C6FD1,#0D2550)', pattern: 'repeating-linear-gradient(45deg,rgba(255,255,255,.22) 0 2px,transparent 2px 9px),repeating-linear-gradient(-45deg,rgba(255,255,255,.22) 0 2px,transparent 2px 9px)', emblem: '💎', border: '#BFE3FF' , img: '/assets/backs/olmos.webp' },
];

export interface TableCloth { id: string; name: string; price: number; felt: string; rim: string }
export const TABLE_CLOTHS: TableCloth[] = [
  { id: 'table_klassik', name: 'Klassik yashil', price: 0, felt: 'radial-gradient(ellipse at 50% 45%,#1C8553 0%,#11643D 45%,#0A4428 80%,#062E1B 100%)', rim: 'linear-gradient(160deg,#6B3A1A,#3E1F0B 45%,#5C2E14 75%,#2C1508)' },
  { id: 'table_tun', name: 'Moviy tun', price: 1000, felt: 'radial-gradient(ellipse at 50% 45%,#1F4E8C 0%,#163866 50%,#0B1F3D 100%)', rim: 'linear-gradient(160deg,#2A3442,#121821)' },
  { id: 'table_zumrad', name: 'Zumrad', price: 2000, felt: 'radial-gradient(ellipse at 50% 45%,#00B37A 0%,#087A55 55%,#04412E 100%)', rim: 'linear-gradient(160deg,#3B2A12,#1A1208)' },
  { id: 'table_muzlik', name: 'Muzlik', price: 3000, felt: 'radial-gradient(ellipse at 50% 45%,#5FA8D3 0%,#2E6E9E 55%,#173F5F 100%)', rim: 'linear-gradient(160deg,#DDEBF5,#8FA9BD)' },
  { id: 'table_qirollik', name: 'Qirollik', price: 3500, felt: 'radial-gradient(ellipse at 50% 45%,#2A2A2A 0%,#151515 60%,#050505 100%)', rim: 'linear-gradient(160deg,#F5C45E,#8A6420 50%,#F5C45E)' },
  { id: 'table_samarqand', name: 'Samarqand', price: 4000, felt: 'radial-gradient(ellipse at 50% 45%,#1565A8 0%,#0E4D8C 55%,#062544 100%)', rim: 'linear-gradient(160deg,#C9A24B,#6B4E18)' },
  { id: 'table_lava', name: 'Lava', price: 5500, felt: 'radial-gradient(ellipse at 50% 45%,#7A1A12 0%,#3D0A06 60%,#150302 100%)', rim: 'linear-gradient(160deg,#FF7A2F,#5A1606)' },
  { id: 'table_neon', name: 'Neon', price: 6000, felt: 'radial-gradient(ellipse at 50% 45%,#13213B 0%,#0A1224 60%,#050A14 100%)', rim: 'linear-gradient(160deg,#00C987,#4C9BFF 50%,#9B7AFF)' },
];

// ---------- Stikerlar ----------
export interface Sticker { id: string; emoji: string; text: string; pack: string; /** Personajli stiker: rasm va his-tuyg'u */ char?: StickerChar; emo?: StickerEmo }
export type StickerChar = 'otaxon' | 'yigit' | 'qiz' | 'mushuk';
export type StickerEmo = 'salom' | 'kulgi' | 'xafa' | 'gazab' | 'galaba' | 'oylanish' | 'omad' | 'rahmat';
export const STICKER_CHARS: { id: StickerChar; name: string; pack: string; price: number; desc: string }[] = [
  { id: 'otaxon', name: 'Choyxona otaxoni', pack: 'char_otaxon', price: 0, desc: 'Doppi, chopon va bir piyola choy' },
  { id: 'yigit', name: 'Quvnoq yigit', pack: 'char_yigit', price: 1200, desc: 'Zamonaviy va g‘ayratli' },
  { id: 'qiz', name: 'Mehribon qiz', pack: 'char_qiz', price: 1500, desc: 'Atlas ko‘ylak, samimiy tabassum' },
  { id: 'mushuk', name: 'Sho‘x mushuk', pack: 'char_mushuk', price: 2000, desc: 'Tangani hech kimga bermaydi' },
];
export const STICKER_EMOS: { id: StickerEmo; name: string; emoji: string; text: string }[] = [
  { id: 'salom', name: 'Salom', emoji: '👋', text: 'Assalomu alaykum!' },
  { id: 'kulgi', name: 'Kulgi', emoji: '😂', text: 'Ha-ha-ha!' },
  { id: 'xafa', name: 'Xafa', emoji: '😢', text: 'Afsus...' },
  { id: 'gazab', name: 'G‘azab', emoji: '😤', text: 'Ey, qo‘ysangiz-chi!' },
  { id: 'galaba', name: 'G‘alaba', emoji: '🏆', text: 'Yutdik!' },
  { id: 'oylanish', name: 'O‘ylanish', emoji: '🤔', text: 'Hmm... o‘ylab ko‘ray' },
  { id: 'omad', name: 'Omad', emoji: '🍀', text: 'Omad yor bo‘lsin!' },
  { id: 'rahmat', name: 'Rahmat', emoji: '🙏', text: 'Rahmat!' },
];
export const stickerImg = (c: StickerChar) => `/assets/stickers/${c}.webp`;
export const STICKERS: Sticker[] = [
  { id: 's_salom', emoji: '👋', text: 'Assalomu alaykum!', pack: 'pack_oddiy' },
  { id: 's_omad', emoji: '🍀', text: 'Omad!', pack: 'pack_oddiy' },
  { id: 's_kulgi', emoji: '😂', text: 'Ha-ha-ha!', pack: 'pack_oddiy' },
  { id: 's_rahmat', emoji: '🙏', text: 'Rahmat!', pack: 'pack_oddiy' },
  { id: 's_hayrat', emoji: '😮', text: 'Voy-bo‘!', pack: 'pack_dostona' },
  { id: 's_xafa', emoji: '😢', text: 'Afsus...', pack: 'pack_dostona' },
  { id: 's_zor', emoji: '👍', text: 'Gap yo‘q!', pack: 'pack_dostona' },
  { id: 's_shubha', emoji: '🤨', text: 'Ishonchingiz komilmi?', pack: 'pack_dostona' },
  { id: 's_galaba', emoji: '🏆', text: 'Yutdik!', pack: 'pack_premium' },
  { id: 's_kutish', emoji: '⏳', text: 'Shoshilmang!', pack: 'pack_premium' },
  { id: 's_olov', emoji: '🔥', text: 'Yonamiz!', pack: 'pack_premium' },
  { id: 's_chempion', emoji: '👑', text: 'Men chempion!', pack: 'pack_premium' },
  // Personajli stikerlar: har bir personajda 8 ta his-tuyg'u
  ...STICKER_CHARS.flatMap((c) =>
    STICKER_EMOS.map((e) => ({ id: `c_${c.id}_${e.id}`, emoji: e.emoji, text: e.text, pack: c.pack, char: c.id, emo: e.id }))
  ),
];
export const STICKER_PACKS: { id: string; name: string; price: number }[] = [
  { id: 'pack_oddiy', name: 'Oddiy', price: 0 },
  { id: 'pack_dostona', name: 'Do‘stona', price: 700 },
  { id: 'pack_premium', name: 'Premium', price: 1000 },
  ...STICKER_CHARS.map((c) => ({ id: c.pack, name: c.name, price: c.price })),
];
export const STICKER_COOLDOWN_MS = 5000;

export const QUICK_PHRASES = [
  'Assalomu alaykum!', 'Omad hammaga!', 'Yaxshi o‘yin!', 'Rahmat!', 'Zo‘r o‘ynadingiz!',
  'Shoshilmang!', 'Navbat sizda!', 'Yana bir o‘yin?', 'G‘alaba muborak!', 'Keyingi safar ko‘rishamiz!',
];

export const FREE_ITEMS = ['back_klassik', 'table_klassik', 'pack_oddiy', 'char_otaxon'];

/** Do'kondagi har qanday buyum narxi (topilmasa null) */
export function itemPrice(id: string): number | null {
  const all = [...CARD_BACKS, ...TABLE_CLOTHS, ...STICKER_PACKS];
  return all.find((x) => x.id === id)?.price ?? null;
}

// ---------- Yutuqlar ----------
export interface Achievement { id: string; title: string; desc: string; icon: string; reward: number }
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'a_first', title: 'Birinchi qadam', desc: 'Birinchi o‘yin', icon: '🎴', reward: 100 },
  { id: 'a_win1', title: 'G‘olib', desc: 'Birinchi g‘alaba', icon: '🏆', reward: 150 },
  { id: 'a_play10', title: 'Faol', desc: '10 ta o‘yin', icon: '⚡', reward: 200 },
  { id: 'a_play50', title: 'Tajribali', desc: '50 ta o‘yin', icon: '🎯', reward: 500 },
  { id: 'a_win100', title: 'Chempion', desc: '100 ta g‘alaba', icon: '👑', reward: 1000 },
  { id: 'a_streak3', title: 'Ketma-ket 3', desc: '3 marta ketma-ket g‘alaba', icon: '🔥', reward: 300 },
  { id: 'a_streak5', title: 'Omadli', desc: '5 marta ketma-ket g‘alaba', icon: '🍀', reward: 500 },
  { id: 'a_friends', title: 'Do‘stona', desc: '5 ta do‘st', icon: '🤝', reward: 300 },
  { id: 'a_social', title: 'Ijtimoiy', desc: '50 ta stiker yuborish', icon: '💬', reward: 300 },
  { id: 'a_week', title: 'Yetti kun', desc: '7 kun ketma-ket kirish', icon: '📅', reward: 1000 },
  { id: 'a_all', title: 'Universal', desc: 'Barcha 5 o‘yinda o‘ynash', icon: '🃏', reward: 500 },
  { id: 'a_rich', title: 'Boy', desc: '20 000 tanga yig‘ish', icon: '💰', reward: 500 },
];

// ---------- Klientga yuboriladigan profil ko'rinishi ----------
export interface GameStat { played: number; won: number; rating: number }
export interface MeView {
  userId: string;
  name: string;
  photoUrl: string | null;
  friendCode: string;
  /** Kelgan do'stlik so'rovlari soni */
  friendRequests: number;
  coins: number;
  /** O'yin puli */
  cash: number;
  xp: number;
  level: { level: number; name: string; xp: number; nextXp: number | null };
  rating: number; // eng yaxshi o'yin reytingi
  league: { id: string; name: string; color: string };
  stats: Record<GameId, GameStat>;
  totalPlayed: number;
  totalWon: number;
  winStreak: number;
  inventory: string[];
  equipped: { back: string; table: string };
  achievements: string[];
  daily: { streak: number; canClaim: boolean; todayIndex: number };
  wheelReady: boolean;
  bailoutReady: boolean;
  tasks: { id: string; progress: number; goal: number; done: boolean; claimed: boolean }[];
  allTasksBonusReady: boolean;
  weeklyPoints: number;
}

export interface FriendView {
  userId: string;
  name: string;
  photoUrl: string | null;
  status: 'online' | 'playing' | 'offline';
  roomId: string | null;
  rating: number;
  league: { id: string; name: string; color: string };
  level: number;
}

export interface LeaderRow {
  rank: number;
  userId: string;
  name: string;
  photoUrl: string | null;
  points: number;
  league: { id: string; name: string; color: string };
  isMe: boolean;
}

export interface MatchReward {
  game: GameId;
  won: boolean;
  coinsDelta: number;
  /** O'yin puli o'zgarishi (stavka) */
  cashDelta: number;
  xp: number;
  ratingDelta: number;
  newAchievements: string[];
}

export interface DirectMessage { from: string; to: string; text: string; at: number }
export interface GameInvite { fromId: string; fromName: string; roomId: string; roomName: string; game: GameId; count: number; stake: number; at: number }
