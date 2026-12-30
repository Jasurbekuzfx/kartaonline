/**
 * Foydalanuvchi profillari, virtual tangalar, reyting, kunlik mukofotlar, do'kon, do'stlar.
 * Ma'lumot JSON faylda saqlanadi (DATA_DIR yoki ./data). Barcha hisob-kitob shu yerda — klientga ishonilmaydi.
 */
import { createPersistence, Persistence } from './persistence';
import type { GameId } from './src/games/types';
import { GAME_ORDER } from './src/games/types';
import {
  START_COINS, START_CASH, CASH_PER_COIN, CASH_PER_COIN_SELL, START_RATING, COMMISSION, BOT_WIN_REWARD, BAILOUT_CASH, BAILOUT_THRESHOLD,
  DAILY_REWARDS, DAILY_CHEST_BONUS, WHEEL_PRIZES, DAILY_TASKS, ALL_TASKS_BONUS, XP_FINISH, XP_WIN,
  levelOf, leagueOf, itemPrice, FREE_ITEMS, CARD_BACKS, TABLE_CLOTHS, STICKERS, ACHIEVEMENTS,
  MeView, FriendView, LeaderRow, MatchReward, DirectMessage, TaskCounter,
} from './src/shared/economy';

export interface UserRecord {
  userId: string;
  token: string;
  name: string;
  photoUrl: string | null;
  friendCode: string;
  coins: number;
  cash: number;
  xp: number;
  stats: Record<string, { played: number; won: number; rating: number }>;
  totalPlayed: number;
  totalWon: number;
  winStreak: number;
  inventory: string[];
  equipped: { back: string; table: string };
  achievements: string[];
  daily: { streak: number; lastDay: string | null };
  wheelDay: string | null;
  bailoutAt: number;
  tasks: { day: string; counts: Record<string, number>; claimed: string[] };
  weekly: { week: string; points: number };
  stickersSent: number;
  friends: string[];
  reqIn: string[];
  reqOut: string[];
  createdAt: number;
  lastSeen: number;
}

const DM_LIMIT = 50;

const dayKey = (t = Date.now()) => new Date(t + 5 * 3600_000).toISOString().slice(0, 10); // Toshkent vaqti
const prevDay = (d: string) => dayKey(Date.parse(d) - 86_400_000 + 3600_000);
function weekKey(t = Date.now()) {
  const d = new Date(t + 5 * 3600_000);
  const day = (d.getUTCDay() + 6) % 7; // dushanba = 0
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

export class UserStore {
  private users = new Map<string, UserRecord>();
  private byCode = new Map<string, string>();
  private dms = new Map<string, DirectMessage[]>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private saving: Promise<void> | null = null;
  private dirty = false;
  private loaded = false;

  constructor(private db: Persistence = createPersistence()) {}

  /** Server ishga tushishida bir marta: bazadan yuklash. Baza ishlamasa — xato (ma'lumot ustiga yozilmasin). */
  async init() {
    const text = await this.db.load();
    if (text) {
      const raw = JSON.parse(text) as { users: UserRecord[]; dms?: [string, DirectMessage[]][] };
      for (const u of raw.users) this.put(this.migrate(u));
      for (const [k, v] of raw.dms ?? []) this.dms.set(k, v);
      console.log(`[store] ${this.db.kind}: ${this.users.size} ta foydalanuvchi yuklandi`);
    } else {
      console.log(`[store] ${this.db.kind}: yangi baza`);
    }
    this.loaded = true;
  }

  /** O'chishdan oldin: kutilayotgan yozuvni darhol saqlash */
  async flush() {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
      this.dirty = true;
    }
    if (this.saving) await this.saving;
    if (this.dirty) await this.writeNow();
    await this.db.close();
  }

  private put(u: UserRecord) {
    this.users.set(u.userId, u);
    this.byCode.set(u.friendCode, u.userId);
  }

  private migrate(u: UserRecord): UserRecord {
    if (typeof u.cash !== 'number') u.cash = START_CASH;
    for (const g of GAME_ORDER) u.stats[g] ??= { played: 0, won: 0, rating: START_RATING };
    for (const f of FREE_ITEMS) if (!u.inventory.includes(f)) u.inventory.push(f);
    return u;
  }

  private save() {
    if (!this.loaded) return;
    this.dirty = true;
    if (this.saveTimer || this.saving) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      void this.writeNow();
    }, 1500);
  }

  private async writeNow() {
    this.dirty = false;
    const json = JSON.stringify({ users: [...this.users.values()], dms: [...this.dms] });
    this.saving = this.db.save(json).catch((e) => {
      console.error('[store] saqlab bo‘lmadi', e instanceof Error ? e.message : e);
      this.dirty = true;
    });
    await this.saving;
    this.saving = null;
    // Yozish paytida yangi o'zgarishlar bo'lgan bo'lsa (yoki xato bo'lsa) — yana navbatga qo'yish
    if (this.dirty && !this.saveTimer) this.saveTimer = setTimeout(() => { this.saveTimer = null; void this.writeNow(); }, 3000);
  }

  // ---------- Kirish ----------

  /** userId+token bo'yicha kirish; token mos kelmasa null */
  auth(userId: string, token: string, name: string): UserRecord | null {
    if (!/^usr_[a-z0-9]{4,20}$/.test(userId) || typeof token !== 'string' || token.length < 16) return null;
    let u = this.users.get(userId);
    if (u && u.token !== token) return null;
    if (!u) {
      let code = '';
      do code = `KCL-${Math.floor(100000 + Math.random() * 900000)}`;
      while (this.byCode.has(code));
      u = {
        userId, token, name: clean(name) || 'O‘yinchi', photoUrl: null, friendCode: code,
        coins: START_COINS, cash: START_CASH, xp: 0, stats: {}, totalPlayed: 0, totalWon: 0, winStreak: 0,
        inventory: [...FREE_ITEMS], equipped: { back: 'back_klassik', table: 'table_klassik' },
        achievements: [], daily: { streak: 0, lastDay: null }, wheelDay: null, bailoutAt: 0,
        tasks: { day: dayKey(), counts: {}, claimed: [] }, weekly: { week: weekKey(), points: 0 },
        stickersSent: 0, friends: [], reqIn: [], reqOut: [], createdAt: Date.now(), lastSeen: Date.now(),
      };
      this.put(this.migrate(u));
      this.save();
    }
    u.lastSeen = Date.now();
    return u;
  }

  get(userId: string) {
    return this.users.get(userId) ?? null;
  }

  updateProfile(u: UserRecord, name?: string, photoUrl?: string | null) {
    if (name !== undefined) u.name = clean(name) || u.name;
    // Rasm (data URL) hajmini cheklaymiz
    if (photoUrl !== undefined) u.photoUrl = typeof photoUrl === 'string' && photoUrl.length < 400_000 ? photoUrl : null;
    this.save();
  }

  // ---------- Ko'rinish ----------

  private rollover(u: UserRecord) {
    const today = dayKey();
    if (u.tasks.day !== today) u.tasks = { day: today, counts: {}, claimed: [] };
    const wk = weekKey();
    if (u.weekly.week !== wk) u.weekly = { week: wk, points: 0 };
  }

  bestRating(u: UserRecord) {
    return Math.max(...GAME_ORDER.map((g) => u.stats[g]?.rating ?? START_RATING));
  }

  view(u: UserRecord): MeView {
    this.rollover(u);
    const today = dayKey();
    const streakAlive = u.daily.lastDay === today || u.daily.lastDay === prevDay(today);
    const streak = streakAlive ? u.daily.streak : 0;
    const canClaim = u.daily.lastDay !== today;
    const todayIndex = canClaim ? streak % 7 : (streak - 1) % 7;
    const tasks = DAILY_TASKS.map((t) => {
      const progress = Math.min(t.goal, u.tasks.counts[t.counter] ?? 0);
      return { id: t.id, progress, goal: t.goal, done: progress >= t.goal, claimed: u.tasks.claimed.includes(t.id) };
    });
    const rating = this.bestRating(u);
    const lg = leagueOf(rating);
    return {
      userId: u.userId, name: u.name, photoUrl: u.photoUrl, friendRequests: u.reqIn.length, friendCode: u.friendCode,
      coins: u.coins, cash: u.cash, xp: u.xp, level: levelOf(u.xp), rating,
      league: { id: lg.id, name: lg.name, color: lg.color },
      stats: Object.fromEntries(GAME_ORDER.map((g) => [g, u.stats[g]])) as MeView['stats'],
      totalPlayed: u.totalPlayed, totalWon: u.totalWon, winStreak: u.winStreak,
      inventory: u.inventory, equipped: u.equipped, achievements: u.achievements,
      daily: { streak, canClaim, todayIndex },
      wheelReady: u.wheelDay !== today,
      bailoutReady: u.cash < BAILOUT_THRESHOLD && Date.now() - u.bailoutAt > 86_400_000,
      tasks,
      allTasksBonusReady: tasks.every((t) => t.claimed) && !u.tasks.claimed.includes('all'),
      weeklyPoints: u.weekly.points,
    };
  }

  // ---------- Mukofotlar ----------

  claimDaily(u: UserRecord): number | string {
    const today = dayKey();
    if (u.daily.lastDay === today) return 'Bugungi mukofot olingan';
    const alive = u.daily.lastDay === prevDay(today);
    const streak = alive ? u.daily.streak + 1 : 1;
    const idx = (streak - 1) % 7;
    const coins = DAILY_REWARDS[idx] + (idx === 6 ? DAILY_CHEST_BONUS : 0);
    u.daily = { streak, lastDay: today };
    u.coins += coins;
    if (streak >= 7) this.unlock(u, 'a_week');
    this.save();
    return coins;
  }

  spinWheel(u: UserRecord): { prizeIndex: number; coins: number } | string {
    const today = dayKey();
    if (u.wheelDay === today) return 'Bugun aylantirildi — ertaga qaytib keling';
    const total = WHEEL_PRIZES.reduce((t, p) => t + p.weight, 0);
    let r = Math.random() * total;
    let prizeIndex = 0;
    for (let i = 0; i < WHEEL_PRIZES.length; i++) {
      r -= WHEEL_PRIZES[i].weight;
      if (r < 0) { prizeIndex = i; break; }
    }
    const prize = WHEEL_PRIZES[prizeIndex];
    u.wheelDay = today;
    if (prize.coins > 0) u.coins += prize.coins;
    else {
      // Premium stiker to'plami (bo'lmasa — 500 tanga)
      const pack = ['char_yigit', 'char_qiz', 'char_mushuk', 'pack_dostona', 'pack_premium'].find((p) => !u.inventory.includes(p));
      if (pack) u.inventory.push(pack);
      else u.coins += 500;
    }
    this.save();
    return { prizeIndex, coins: prize.coins };
  }

  claimTask(u: UserRecord, id: string): string | null {
    this.rollover(u);
    if (u.tasks.claimed.includes(id)) return 'Olingan';
    if (id === 'all') {
      const allDone = DAILY_TASKS.every((t) => u.tasks.claimed.includes(t.id));
      if (!allDone) return 'Avval barcha vazifalarni bajaring';
      u.tasks.claimed.push('all');
      u.coins += ALL_TASKS_BONUS;
      this.save();
      return null;
    }
    const t = DAILY_TASKS.find((x) => x.id === id);
    if (!t) return 'Vazifa topilmadi';
    if ((u.tasks.counts[t.counter] ?? 0) < t.goal) return 'Vazifa hali bajarilmagan';
    u.tasks.claimed.push(id);
    u.coins += t.reward;
    u.xp += 10;
    this.save();
    return null;
  }

  claimBailout(u: UserRecord): string | null {
    if (u.cash >= BAILOUT_THRESHOLD) return 'Balansingiz yetarli';
    if (Date.now() - u.bailoutAt < 86_400_000) return 'Yordam bonusi kuniga bir marta';
    u.bailoutAt = Date.now();
    u.cash += BAILOUT_CASH;
    this.save();
    return null;
  }

  /** Valyuta almashtirish: 'buy' — tanga → pul, 'sell' — pul → tanga. amount: tanga soni */
  exchange(u: UserRecord, dir: 'buy' | 'sell', coins: number): string | null {
    if (!Number.isInteger(coins) || coins <= 0 || coins > 1_000_000) return 'Noto‘g‘ri miqdor';
    if (dir === 'buy') {
      if (u.coins < coins) return 'Tangangiz yetarli emas';
      u.coins -= coins;
      u.cash += coins * CASH_PER_COIN;
    } else {
      const need = coins * CASH_PER_COIN_SELL;
      if (u.cash < need) return 'Pulingiz yetarli emas';
      u.cash -= need;
      u.coins += coins;
    }
    this.save();
    return null;
  }

  count(u: UserRecord, counter: TaskCounter, by = 1) {
    this.rollover(u);
    u.tasks.counts[counter] = (u.tasks.counts[counter] ?? 0) + by;
    if (counter === 'sticker') {
      u.stickersSent += by;
      if (u.stickersSent >= 50) this.unlock(u, 'a_social');
    }
    this.save();
  }

  // ---------- Do'kon ----------

  buy(u: UserRecord, itemId: string): string | null {
    const price = itemPrice(itemId);
    if (price === null) return 'Mahsulot topilmadi';
    if (u.inventory.includes(itemId)) return 'Bu sizda bor';
    if (u.coins < price) return 'Tangangiz yetarli emas';
    u.coins -= price;
    u.inventory.push(itemId);
    this.save();
    return null;
  }

  equip(u: UserRecord, itemId: string): string | null {
    if (!u.inventory.includes(itemId)) return 'Avval sotib oling';
    if (CARD_BACKS.some((b) => b.id === itemId)) u.equipped.back = itemId;
    else if (TABLE_CLOTHS.some((t) => t.id === itemId)) u.equipped.table = itemId;
    else return 'Bu buyumni tanlab bo‘lmaydi';
    this.save();
    return null;
  }

  canUseSticker(u: UserRecord, stickerId: string) {
    const s = STICKERS.find((x) => x.id === stickerId);
    return !!s && u.inventory.includes(s.pack);
  }

  // ---------- O'yin natijalari ----------

  /** Stol stavkasini yechish. Yetmasa — bor tangasini oladi. Qancha yechilganini qaytaradi. */
  charge(userId: string, stake: number): number {
    const u = this.users.get(userId);
    if (!u || stake <= 0) return 0;
    const paid = Math.min(u.cash, stake);
    u.cash -= paid;
    this.save();
    return paid;
  }

  canAfford(userId: string, stake: number) {
    const u = this.users.get(userId);
    return !!u && u.cash >= stake;
  }

  /**
   * Match yakuni. players — stoldagi har bir o'rindiq (bot uchun userId null).
   * paid — har bir odam qancha to'lagan. Bank = stake * o'rindiqlar soni; g'oliblar komissiyadan keyin bo'lishadi.
   */
  settleMatch(game: GameId, stake: number, players: { userId: string | null; won: boolean; paid: number }[]): Map<string, MatchReward> {
    const out = new Map<string, MatchReward>();
    const humans = players.filter((p) => p.userId);
    const winners = players.filter((p) => p.won);
    // Bank faqat odamlar haqiqatda to'lagan tangalardan (botlar tanga qo'ymaydi).
    // Bitta odam botlarga qarshi stavka bilan o'ynasa: yutsa — stavkasi qaytadi + bot mukofoti, yutqazsa — stavka kuyadi.
    const pot = humans.reduce((a, p) => a + p.paid, 0);
    const hasHumanOpponent = humans.length >= 2;
    const humanWinners = winners.filter((p) => p.userId).length;
    const share = hasHumanOpponent && humanWinners ? Math.floor((pot * (1 - COMMISSION)) / humanWinners) : 0;
    const avg = (ids: (string | null)[]) => {
      const r = ids.map((id) => (id ? this.users.get(id)?.stats[game]?.rating ?? START_RATING : START_RATING));
      return r.reduce((a, b) => a + b, 0) / Math.max(1, r.length);
    };

    for (const p of humans) {
      const u = this.users.get(p.userId!);
      if (!u) continue;
      this.rollover(u);
      const st = (u.stats[game] ??= { played: 0, won: 0, rating: START_RATING });
      const before = new Set(u.achievements);
      // Tanga
      // Stavka — o'yin pulida; botlarni yutish bonusi — tangada
      let coinsDelta = 0;
      let cashDelta = -p.paid;
      if (p.won) {
        if (stake > 0 && hasHumanOpponent) {
          u.cash += share;
          cashDelta += share;
        } else {
          u.cash += p.paid;
          cashDelta += p.paid;
          u.coins += BOT_WIN_REWARD;
          coinsDelta += BOT_WIN_REWARD;
        }
      }
      // Reyting (ELO): raqiblar o'rtacha reytingiga nisbatan; faqat botlar bo'lsa K kichik
      const opp = players.filter((x) => x !== p && (game === 'kozel' ? x.won !== p.won : true)).map((x) => x.userId);
      const E = 1 / (1 + 10 ** ((avg(opp) - st.rating) / 400));
      const K = hasHumanOpponent ? 32 : 8;
      const ratingDelta = Math.round(K * ((p.won ? 1 : 0) - E));
      st.rating = Math.max(0, st.rating + ratingDelta);
      // Statistika, XP, vazifalar
      st.played += 1;
      u.totalPlayed += 1;
      let xp = XP_FINISH;
      if (p.won) {
        st.won += 1;
        u.totalWon += 1;
        u.winStreak += 1;
        xp += XP_WIN;
        if (u.winStreak % 3 === 0) xp += 15;
      } else u.winStreak = 0;
      if (u.totalPlayed === 1) xp += 25;
      u.xp += xp;
      u.weekly.points += Math.max(0, ratingDelta) + (p.won ? 10 : 2);
      u.tasks.counts.play = (u.tasks.counts.play ?? 0) + 1;
      u.tasks.counts[`play_${game}`] = (u.tasks.counts[`play_${game}`] ?? 0) + 1;
      if (p.won) u.tasks.counts.win = (u.tasks.counts.win ?? 0) + 1;
      // Yutuqlar
      this.unlock(u, 'a_first');
      if (u.totalWon >= 1) this.unlock(u, 'a_win1');
      if (u.totalPlayed >= 10) this.unlock(u, 'a_play10');
      if (u.totalPlayed >= 50) this.unlock(u, 'a_play50');
      if (u.totalWon >= 100) this.unlock(u, 'a_win100');
      if (u.winStreak >= 3) this.unlock(u, 'a_streak3');
      if (u.winStreak >= 5) this.unlock(u, 'a_streak5');
      if (GAME_ORDER.every((g) => (u.stats[g]?.played ?? 0) > 0)) this.unlock(u, 'a_all');
      if (u.coins >= 20000) this.unlock(u, 'a_rich');
      const newAchievements = u.achievements.filter((a) => !before.has(a));
      for (const a of newAchievements) {
        const ach = ACHIEVEMENTS.find((x) => x.id === a);
        if (ach) {
          u.coins += ach.reward;
          coinsDelta += ach.reward;
        }
      }
      out.set(u.userId, { game, won: p.won, coinsDelta, cashDelta, xp, ratingDelta, newAchievements });
    }
    this.save();
    return out;
  }

  private unlock(u: UserRecord, id: string) {
    if (u.achievements.includes(id)) return;
    u.achievements.push(id);
    // Mukofot settleMatch ichida qo'shiladi; boshqa joylarda (kunlik, stiker) — darhol
    if (id === 'a_week' || id === 'a_social' || id === 'a_friends') {
      u.coins += ACHIEVEMENTS.find((a) => a.id === id)?.reward ?? 0;
    }
  }

  // ---------- Reyting jadvali ----------

  leaderboard(scope: 'weekly' | 'all' | 'friends', game: GameId | 'all', meId: string): { rows: LeaderRow[]; me: LeaderRow | null } {
    const wk = weekKey();
    const me = this.users.get(meId);
    let pool = [...this.users.values()].filter((u) => u.totalPlayed > 0 || u.userId === meId);
    if (scope === 'friends' && me) pool = pool.filter((u) => u.userId === meId || me.friends.includes(u.userId));
    const points = (u: UserRecord) =>
      scope === 'weekly' ? (u.weekly.week === wk ? u.weekly.points : 0) : game === 'all' ? this.bestRating(u) : u.stats[game]?.rating ?? START_RATING;
    const sorted = pool
      .map((u) => ({ u, p: points(u) }))
      .sort((a, b) => b.p - a.p || b.u.totalWon - a.u.totalWon);
    const toRow = (x: { u: UserRecord; p: number }, i: number): LeaderRow => {
      const lg = leagueOf(this.bestRating(x.u));
      return { rank: i + 1, userId: x.u.userId, name: x.u.name, photoUrl: x.u.photoUrl, points: x.p, league: { id: lg.id, name: lg.name, color: lg.color }, isMe: x.u.userId === meId };
    };
    const rows = sorted.slice(0, 100).map(toRow);
    const idx = sorted.findIndex((x) => x.u.userId === meId);
    return { rows, me: idx >= 0 ? toRow(sorted[idx], idx) : null };
  }

  // ---------- Do'stlar ----------

  addFriend(u: UserRecord, code: string): { error?: string; target?: UserRecord; accepted?: boolean } {
    const id = this.byCode.get(String(code).trim().toUpperCase());
    const t = id ? this.users.get(id) : undefined;
    if (!t) return { error: 'Bunday kod topilmadi' };
    if (t.userId === u.userId) return { error: 'Bu sizning kodingiz' };
    if (u.friends.includes(t.userId)) return { error: 'Allaqachon do‘stingiz' };
    if (u.reqIn.includes(t.userId)) {
      this.respond(u, t.userId, true);
      return { target: t, accepted: true };
    }
    if (!u.reqOut.includes(t.userId)) u.reqOut.push(t.userId);
    if (!t.reqIn.includes(u.userId)) t.reqIn.push(u.userId);
    this.save();
    return { target: t };
  }

  respond(u: UserRecord, otherId: string, accept: boolean) {
    const o = this.users.get(otherId);
    u.reqIn = u.reqIn.filter((x) => x !== otherId);
    if (o) o.reqOut = o.reqOut.filter((x) => x !== u.userId);
    if (accept && o) {
      if (!u.friends.includes(otherId)) u.friends.push(otherId);
      if (!o.friends.includes(u.userId)) o.friends.push(u.userId);
      for (const x of [u, o]) if (x.friends.length >= 5) this.unlock(x, 'a_friends');
    }
    this.save();
  }

  removeFriend(u: UserRecord, otherId: string) {
    const o = this.users.get(otherId);
    u.friends = u.friends.filter((x) => x !== otherId);
    u.reqOut = u.reqOut.filter((x) => x !== otherId);
    if (o) {
      o.friends = o.friends.filter((x) => x !== u.userId);
      o.reqIn = o.reqIn.filter((x) => x !== u.userId);
    }
    this.save();
  }

  friendView(id: string, presence: (id: string) => { online: boolean; roomId: string | null }): FriendView | null {
    const f = this.users.get(id);
    if (!f) return null;
    const p = presence(id);
    const rating = this.bestRating(f);
    const lg = leagueOf(rating);
    return {
      userId: f.userId, name: f.name, photoUrl: f.photoUrl,
      status: !p.online ? 'offline' : p.roomId ? 'playing' : 'online',
      roomId: p.roomId, rating, league: { id: lg.id, name: lg.name, color: lg.color }, level: levelOf(f.xp).level,
    };
  }

  // ---------- Shaxsiy xabarlar ----------

  private dmKey = (a: string, b: string) => [a, b].sort().join('|');

  addDm(from: string, to: string, text: string): DirectMessage {
    const m: DirectMessage = { from, to, text: clean(text, 200), at: Date.now() };
    const k = this.dmKey(from, to);
    const list = this.dms.get(k) ?? [];
    list.push(m);
    this.dms.set(k, list.slice(-DM_LIMIT));
    this.save();
    return m;
  }

  dmHistory(a: string, b: string) {
    return this.dms.get(this.dmKey(a, b)) ?? [];
  }
}

function clean(s: unknown, max = 24) {
  return String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);
}
