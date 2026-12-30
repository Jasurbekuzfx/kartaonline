// Bosh sahifa, O'yinlar bo'limi, o'yin tanlash oynasi va pastki navigatsiya (KARTA CLUB dizayni)
import React from 'react';
import { motion } from 'motion/react';
import { Bell, Bot, BookOpen, Gamepad2, Globe, Home, Trophy, User, Users, Zap, X, ChevronRight } from 'lucide-react';
import { GAMES, GAME_ORDER, GameId } from '../../games/types';
import { useMe } from '../../utils/api';
import { DAILY_TASKS } from '../../shared/economy';
import { CashPill, CoinPill } from '../screens/CoinPill';
import { UserAvatar } from '../screens/common';

export type Tab = 'home' | 'games' | 'rating' | 'friends' | 'profile';

export const GAME_INFO: Record<GameId, { desc: string; players: string; cards: string[] }> = {
  burkozel: { desc: '32 kartali strategik o‘yin. Mahoratingizni sinab ko‘ring.', players: '2–4 o‘yinchi', cards: ['A♠', 'K♥', 'Q♦'] },
  durak: { desc: 'Podkidnoy durak · 36 karta. Hujum qiling, himoyalaning!', players: '2–4 o‘yinchi', cards: ['K♥', 'Q♠', 'J♦'] },
  bura: { desc: '3 kartali tezkor o‘yin. 31 ochko yig‘ing.', players: '2–4 o‘yinchi', cards: ['A♥', '10♥', 'K♥'] },
  kozel: { desc: '2 × 2 juftlik o‘yini. Valetlar — eng katta kozir.', players: '2 × 2 (4)', cards: ['J♣', 'J♠', 'A♣'] },
  g108: { desc: '101 uslubidagi o‘yin. 108 dan oshmang!', players: '2–4 o‘yinchi', cards: ['Q♠', '8♥', '6♦'] },
};

/** O'yin rasmi (Stitch dizaynidan) */
export const GameIcon: React.FC<{ game: GameId; className?: string }> = ({ game, className = 'w-16 h-16' }) => (
  <img src={`/assets/games/${game}.webp`} alt="" draggable={false} className={`${className} rounded-2xl object-cover select-none`} />
);

const red = (c: string) => c.includes('♥') || c.includes('♦');

/** Kichik yelpig'ich kartalar (o'yin belgisi) */
export const MiniFan: React.FC<{ cards: string[]; size?: 'sm' | 'md' }> = ({ cards, size = 'sm' }) => {
  const w = size === 'sm' ? 'w-7 h-10 text-[10px]' : 'w-10 h-14 text-xs';
  return (
    <div className="relative flex items-end justify-center h-12">
      {cards.map((c, i) => {
        const mid = (cards.length - 1) / 2;
        return (
          <div
            key={c}
            className={`${w} -mx-1.5 rounded-md bg-gradient-to-b from-white to-[#F1EAD9] border border-black/10 shadow-md flex flex-col items-start p-0.5 font-extrabold leading-none ${red(c) ? 'text-[#E11D48]' : 'text-slate-900'}`}
            style={{ transform: `rotate(${(i - mid) * 14}deg) translateY(${Math.abs(i - mid) * 3}px)` }}
          >
            <span>{c.slice(0, -1)}</span>
            <span>{c.slice(-1)}</span>
          </div>
        );
      })}
    </div>
  );
};

// ---------- Pastki navigatsiya ----------
export const BottomNav: React.FC<{ tab: Tab; onChange: (t: Tab) => void; friendBadge?: number }> = ({ tab, onChange, friendBadge = 0 }) => {
  const items: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'home', label: 'Bosh sahifa', icon: Home },
    { id: 'games', label: 'O‘yinlar', icon: Gamepad2 },
    { id: 'rating', label: 'Reyting', icon: Trophy },
    { id: 'friends', label: 'Do‘stlar', icon: Users },
    { id: 'profile', label: 'Profil', icon: User },
  ];
  return (
    <nav className="shrink-0 h-[68px] bg-[#0B1219]/95 border-t border-[#293743] grid grid-cols-5 px-1 backdrop-blur">
      {items.map((it) => {
        const active = tab === it.id;
        const Icon = it.icon;
        return (
          <button key={it.id} type="button" onClick={() => onChange(it.id)} className="relative flex flex-col items-center justify-center gap-0.5 cursor-pointer">
            {active && <motion.span layoutId="nav-glow" className="absolute top-0 w-10 h-[3px] rounded-full bg-[#00C987] shadow-[0_0_12px_#00C987]" />}
            <span className={`relative w-9 h-7 flex items-center justify-center rounded-xl ${active ? 'bg-[#00C987]/15' : ''}`}>
              <Icon className={`w-5 h-5 ${active ? 'text-[#00C987]' : 'text-[#98A6B3]'}`} />
              {it.id === 'friends' && friendBadge > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#FF5268] text-[9px] font-black text-white flex items-center justify-center">{friendBadge}</span>
              )}
            </span>
            <span className={`text-[10px] font-bold ${active ? 'text-[#F5F7FA]' : 'text-[#98A6B3]'}`}>{it.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

// ---------- Bosh sahifa ----------
interface HomeProps {
  onOpenDaily: () => void;
  onOpenShop: () => void;
  onOpenGame: (g: GameId) => void;
  onQuickOnline: () => void;
  onQuickBots: () => void;
  onOpenProfile: () => void;
}

export const HomeView: React.FC<HomeProps> = ({ onOpenDaily, onOpenShop, onOpenGame, onQuickOnline, onQuickBots, onOpenProfile }) => {
  const { me } = useMe();
  const canClaim = me?.daily.canClaim ?? false;
  const tasksLeft = me ? me.tasks.filter((t) => t.done && !t.claimed).length : 0;
  return (
    <div className="h-full overflow-y-auto kc-scroll px-4 pt-4 pb-4 space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button type="button" onClick={onOpenProfile} className="relative shrink-0 cursor-pointer">
          <div className="w-12 h-12 rounded-full p-[2px] bg-gradient-to-b from-[#F5C45E] to-[#8A6420]">
            <UserAvatar userId={me?.userId ?? 'x'} photoUrl={me?.photoUrl ?? null} className="w-full h-full" />
          </div>
          {me && (
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#F5C45E] text-[#1A1204] text-[10px] font-black flex items-center justify-center border-2 border-[#080D13]">{me.level.level}</span>
          )}
        </button>
        <div className="min-w-0 flex-1">
          <div className="font-head text-[17px] font-extrabold text-[#F5F7FA] truncate">Salom, {me?.name ?? 'O‘yinchi'}!</div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#00C987]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00C987]" /> Onlayn
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <CoinPill onClick={onOpenShop} />
          <CashPill />
        </div>
        <button type="button" onClick={onOpenDaily} aria-label="Bildirishnomalar" className="relative w-10 h-10 rounded-full kc-btn-ghost flex items-center justify-center cursor-pointer">
          <Bell className="w-5 h-5 text-[#F5F7FA]" />
          {(canClaim || tasksLeft > 0 || me?.wheelReady) && <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#FF5268]" />}
        </button>
      </div>

      {/* Kunlik sovg'a banneri */}
      <button type="button" onClick={onOpenDaily} className="relative w-full overflow-hidden kc-card-glow p-4 text-left cursor-pointer">
        <div className="relative z-10 max-w-[62%]">
          <div className="font-head text-xl font-extrabold leading-tight text-[#F5C45E]">{canClaim ? 'Kunlik sovg‘a tayyor!' : 'Kunlik vazifalar'}</div>
          <p className="text-[12px] text-[#C9D3DC] mt-1 leading-snug">
            {canClaim ? 'Bugungi mukofotingizni olib, tangalar yuting!' : `G‘ildirak va vazifalar orqali qo‘shimcha tangalar oling${tasksLeft ? ` · ${tasksLeft} ta mukofot kutmoqda` : ''}`}
          </p>
          <span className="mt-3 inline-flex items-center gap-1 px-3 py-1.5 kc-btn-gold text-xs">
            {canClaim ? 'Mukofotni olish' : 'Ochish'} <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
        <motion.div
          animate={{ rotate: [0, -6, 6, 0], y: [0, -3, 0] }}
          transition={{ repeat: Infinity, duration: 2.6 }}
          className="absolute right-2 top-1/2 -translate-y-1/2 drop-shadow-[0_8px_18px_rgba(245,196,94,0.45)]"
        >
          <img src="/assets/ui/gift.webp" alt="" className="w-28 h-28 object-contain" draggable={false} />
        </motion.div>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute text-lg pointer-events-none"
            style={{ right: 40 + i * 26, bottom: 8 }}
            animate={{ y: [0, -14, 0], opacity: [0.4, 1, 0.4], rotate: [0, 180, 360] }}
            transition={{ repeat: Infinity, duration: 2.2, delay: i * 0.5 }}
          >
            🪙
          </motion.span>
        ))}
      </button>

      {/* O'yinlar */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-head text-lg font-extrabold text-[#F5F7FA]">O‘yinlar</h2>
          <span className="text-[12px] text-[#98A6B3] font-semibold">5 ta o‘yin</span>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {GAME_ORDER.slice(0, 3).map((g) => (
            <GameTile key={g} game={g} onClick={() => onOpenGame(g)} crown={g === 'burkozel'} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2.5 mt-2.5">
          {GAME_ORDER.slice(3).map((g) => (
            <GameTile key={g} game={g} onClick={() => onOpenGame(g)} />
          ))}
        </div>
      </div>

      {/* Tezkor o'yin */}
      <button type="button" onClick={onQuickOnline} className="w-full kc-card-glow p-4 flex items-center gap-3 cursor-pointer active:scale-[0.98] transition">
        <div className="w-12 h-12 rounded-2xl bg-[#F5C45E]/15 border border-[#F5C45E]/40 flex items-center justify-center">
          <Zap className="w-7 h-7 text-[#F5C45E] fill-[#F5C45E]" />
        </div>
        <div className="text-left flex-1">
          <div className="font-head text-lg font-extrabold text-[#F5F7FA]">Tezkor o‘yin</div>
          <div className="text-[12px] text-[#98A6B3]">Tasodifiy stolga kirish · 1 000 pul</div>
        </div>
        <ChevronRight className="w-5 h-5 text-[#00C987]" />
      </button>
      <button type="button" onClick={onQuickBots} className="w-full kc-card p-3.5 flex items-center gap-3 cursor-pointer active:scale-[0.98] transition">
        <div className="w-10 h-10 rounded-xl bg-[#4C9BFF]/15 flex items-center justify-center">
          <Bot className="w-6 h-6 text-[#4C9BFF]" />
        </div>
        <div className="text-left flex-1">
          <div className="font-bold text-[15px] text-[#F5F7FA]">Botlar bilan mashq</div>
          <div className="text-[12px] text-[#98A6B3]">Bepul · g‘alaba uchun +50 tanga</div>
        </div>
        <ChevronRight className="w-5 h-5 text-[#98A6B3]" />
      </button>

      {/* Kunlik vazifalar (ko'rinishi) */}
      {me && me.tasks.length > 0 && (
        <button type="button" onClick={onOpenDaily} className="w-full kc-card p-3.5 text-left cursor-pointer space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-head font-extrabold text-[15px] text-[#F5F7FA]">Kunlik vazifalar</span>
            <span className="text-[11px] font-bold text-[#00C987]">
              {me.tasks.filter((t) => t.done).length}/{me.tasks.length}
            </span>
          </div>
          {me.tasks.slice(0, 3).map((t, i) => { const d = DAILY_TASKS.find((x) => x.id === t.id); return (
            <div key={t.id}>
              <div className="flex items-center justify-between text-[12px] mb-1">
                <span className={t.done ? 'text-[#98A6B3] line-through' : 'text-[#C9D3DC]'}>{d?.title ?? t.id}</span>
                <span className="text-[#F5C45E] font-bold tabular-nums">+{d?.reward ?? 0}</span>
              </div>
              <div className="h-1.5 rounded-full bg-[#101923] overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#087A55] to-[#39E6AB]"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (t.progress / t.goal) * 100)}%` }}
                  transition={{ duration: 0.8, delay: 0.1 * i, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>
          ); })}
        </button>
      )}
    </div>
  );
};

const GameTile: React.FC<{ game: GameId; onClick: () => void; crown?: boolean }> = ({ game, onClick, crown }) => (
  <button type="button" onClick={onClick} className="relative kc-card pt-2 pb-2.5 px-1 flex flex-col items-center cursor-pointer active:scale-95 transition hover:border-[#00C987]/60">
    {crown && <span className="absolute -top-2 right-2 text-base z-10">👑</span>}
    <motion.div whileHover={{ rotate: -3, scale: 1.05 }}>
      <GameIcon game={game} className="w-16 h-16" />
    </motion.div>
    <div className="font-head font-extrabold text-[15px] text-[#F5F7FA] mt-1">{GAMES[game].name}</div>
    <div className="flex items-center gap-1 text-[10px] text-[#98A6B3] font-semibold">
      <Users className="w-3 h-3" /> {GAME_INFO[game].players}
    </div>
  </button>
);

// ---------- O'yinlar bo'limi ----------
export const GamesView: React.FC<{ onOpenGame: (g: GameId) => void; onlineCounts: Partial<Record<GameId, number>>; onOpenShop: () => void }> = ({ onOpenGame, onlineCounts, onOpenShop }) => (
  <div className="h-full overflow-y-auto kc-scroll px-4 pt-4 pb-4 space-y-3">
    <div className="flex items-center justify-between">
      <div>
        <div className="flex items-center gap-2">
          <Gamepad2 className="w-6 h-6 text-[#F5C45E]" />
          <h1 className="font-head text-2xl font-extrabold text-[#F5F7FA]">O‘yinlar</h1>
        </div>
        <p className="text-[12px] text-[#98A6B3] mt-0.5">O‘yinni tanlang va boshlang</p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <CoinPill onClick={onOpenShop} />
        <CashPill />
      </div>
    </div>
    {GAME_ORDER.map((g, i) => (
      <motion.button initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06, duration: 0.35, ease: [0.22, 1, 0.36, 1] }} key={g} type="button" onClick={() => onOpenGame(g)} className="w-full kc-card p-3 flex items-center gap-3 text-left cursor-pointer active:scale-[0.98] transition hover:border-[#00C987]/60">
        <GameIcon game={g} className="w-20 h-20 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="font-head text-lg font-extrabold text-[#F5F7FA] uppercase tracking-wide">{GAMES[g].name}</div>
          <p className="text-[12px] text-[#C9D3DC] leading-snug line-clamp-2">{GAME_INFO[g].desc}</p>
          <div className="flex items-center gap-3 mt-1 text-[11px] text-[#98A6B3] font-semibold">
            <span className="inline-flex items-center gap-1"><Users className="w-3 h-3" />{GAME_INFO[g].players}</span>
            <span className="inline-flex items-center gap-1 text-[#00C987]"><span className="w-1.5 h-1.5 rounded-full bg-[#00C987]" />{onlineCounts[g] ?? 0} ta xona</span>
          </div>
        </div>
        <span className="px-3 py-2 kc-btn-green text-xs shrink-0">O‘ynash</span>
      </motion.button>
    ))}
  </div>
);

// ---------- O'yin tanlash oynasi ----------
export const GameSheet: React.FC<{ game: GameId; onClose: () => void; onOnline: () => void; onBots: () => void; onRules: () => void }> = ({ game, onClose, onOnline, onBots, onRules }) => (
  <div className="absolute inset-0 z-50 bg-black/70 flex items-end" onClick={onClose}>
    <motion.div
      initial={{ y: 300 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', damping: 26, stiffness: 300 }}
      className="w-full rounded-t-3xl bg-[#101923] border-t border-[#293743] p-5 pb-6 space-y-3"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <GameIcon game={game} className="w-16 h-16" />
          <div>
            <div className="font-head text-2xl font-extrabold text-[#F5F7FA] uppercase">{GAMES[game].name}</div>
            <div className="text-[12px] text-[#98A6B3]">{GAMES[game].short} · {GAME_INFO[game].players}</div>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Yopish" className="w-9 h-9 rounded-full kc-btn-ghost flex items-center justify-center cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>
      <p className="text-[13px] text-[#C9D3DC]">{GAME_INFO[game].desc}</p>
      <button type="button" onClick={onOnline} className="w-full h-13 kc-btn-green flex items-center justify-center gap-2 text-[15px] cursor-pointer">
        <Globe className="w-5 h-5" /> Online o‘ynash
      </button>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onBots} className="h-12 kc-btn-ghost flex items-center justify-center gap-2 text-sm cursor-pointer">
          <Bot className="w-4 h-4 text-[#4C9BFF]" /> Botlar bilan
        </button>
        <button type="button" onClick={onRules} className="h-12 kc-btn-ghost flex items-center justify-center gap-2 text-sm cursor-pointer">
          <BookOpen className="w-4 h-4 text-[#F5C45E]" /> Qoidalar
        </button>
      </div>
    </motion.div>
  </div>
);
