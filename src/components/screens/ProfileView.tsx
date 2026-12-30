import React from 'react';
import { motion } from 'motion/react';
import { Crown, Lock, Settings, ShoppingBag, User } from 'lucide-react';
import { useMe } from '../../utils/api';
import { ACHIEVEMENTS } from '../../shared/economy';
import { GAMES, GAME_ORDER } from '../../games/types';
import { CountUp, ScreenHeader, UserAvatar, itemVariants, listVariants, tapSpring } from './common';
import { formatCoins } from './CoinPill';

interface Props { onOpenSettings: () => void; onOpenShop: () => void; onEditPhoto: () => void }

export const ProfileView: React.FC<Props> = ({ onOpenSettings, onOpenShop, onEditPhoto }) => {
  const { me } = useMe();
  if (!me) {
    return <div className="h-full w-full flex items-center justify-center"><div className="w-8 h-8 rounded-full border-2 border-[#293743] border-t-[#00C987] animate-spin" /></div>;
  }
  const next = me.level.nextXp;
  const pct = next ? Math.min(100, Math.max(0, ((me.xp - me.level.xp) / (next - me.level.xp)) * 100)) : 100;
  const winRate = me.totalPlayed > 0 ? ((me.totalWon / me.totalPlayed) * 100).toFixed(1).replace('.', ',') : '0,0';
  const owned = ACHIEVEMENTS.filter((a) => me.achievements.includes(a.id)).length;

  return (
    <div className="h-full w-full flex flex-col">
      <ScreenHeader title="Profil" icon={<span className="w-10 h-10 rounded-xl bg-[#F5C45E]/10 border border-[#F5C45E]/40 flex items-center justify-center"><User size={20} color="#F5C45E" /></span>}
        right={<motion.button whileTap={{ scale: 0.9, rotate: 60 }} transition={tapSpring} onClick={onOpenSettings} className="kc-btn-ghost w-10 h-10 flex items-center justify-center" aria-label="Sozlamalar"><Settings size={20} /></motion.button>} />
      <motion.div variants={listVariants} initial="hidden" animate="show" className="flex-1 overflow-y-auto kc-scroll px-4 pt-3 pb-6 flex flex-col gap-3">
        <motion.div variants={itemVariants} className="flex flex-col items-center gap-1.5 pt-1">
          <motion.button whileTap={{ scale: 0.94 }} whileHover={{ scale: 1.04 }} transition={tapSpring} onClick={onEditPhoto} className="relative rounded-full p-[3px]" style={{ background: 'linear-gradient(180deg,#19E39F,#087A55)', boxShadow: '0 0 24px rgba(0,201,135,.35)' }} aria-label="Rasmni o‘zgartirish">
            <UserAvatar userId={me.userId} photoUrl={me.photoUrl} className="w-24 h-24" />
            <span className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-[#00C987] border-2 border-[#080D13]" />
          </motion.button>
          <div className="font-head text-xl font-extrabold text-[#F5F7FA]">{me.name}</div>
          <div className="kc-muted text-xs">ID: {me.userId.slice(0, 8)}</div>
        </motion.div>

        <motion.div variants={itemVariants} className="kc-card p-3 flex items-center gap-3">
          <div className="w-12 h-12 shrink-0 flex items-center justify-center font-head font-black text-lg text-[#1A1204]"
            style={{ background: 'linear-gradient(160deg,#FFDB86,#D9A43C)', clipPath: 'polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)' }}>
            {me.level.level}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-[#F5F7FA]">Daraja {me.level.level} · {me.level.name}</div>
            <div className="h-2 rounded-full bg-[#0D151D] mt-1.5 overflow-hidden">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-[#08A672] to-[#19E39F]" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.3 }} />
            </div>
            <div className="kc-muted text-[11px] mt-1 tabular-nums">{next ? <><CountUp value={me.xp} format={formatCoins} /> / {formatCoins(next)} XP</> : <><CountUp value={me.xp} format={formatCoins} /> XP · Maksimal</>}</div>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="kc-card-glow p-3 flex items-center gap-3">
          <Crown size={32} color={me.league.color} fill={me.league.color} fillOpacity={0.3} />
          <div>
            <div className="font-head font-extrabold text-base" style={{ color: me.league.color }}>{me.league.name} liga</div>
            <div className="kc-muted text-xs tabular-nums">Reyting: <CountUp value={me.rating} format={formatCoins} /></div>
          </div>
        </motion.div>

        <motion.div variants={listVariants} className="grid grid-cols-3 gap-3">
          {([['O‘yinlar', <CountUp key="a" value={me.totalPlayed} />], ['G‘alabalar', <CountUp key="b" value={me.totalWon} />], ['G‘alaba foizi', <span key="c">{winRate}%</span>]] as [string, React.ReactNode][]).map(([l, v]) => (
            <motion.div key={l} variants={itemVariants} whileHover={{ y: -3 }} className="kc-card p-3 text-center">
              <div className="font-head text-xl font-black text-[#F5F7FA] tabular-nums">{v}</div>
              <div className="kc-muted text-[10px] font-bold">{l}</div>
            </motion.div>
          ))}
        </motion.div>

        <motion.div variants={itemVariants} className="kc-card overflow-hidden">
          <div className="grid grid-cols-[1fr_52px_52px_56px] px-3 py-2 text-[10px] kc-muted font-bold border-b border-[#293743]">
            <span>O‘yin</span><span className="text-right">O‘ynalgan</span><span className="text-right">Yutuq</span><span className="text-right">Reyting</span>
          </div>
          {GAME_ORDER.map((g) => {
            const s = me.stats[g] ?? { played: 0, won: 0, rating: 0 };
            return (
              <div key={g} className="grid grid-cols-[1fr_52px_52px_56px] px-3 py-2 text-xs border-b border-[#293743]/60 last:border-0">
                <span className="font-bold text-[#F5F7FA]">{GAMES[g].name}</span>
                <span className="text-right kc-muted">{s.played}</span>
                <span className="text-right kc-muted">{s.won}</span>
                <span className="text-right font-bold kc-gold-text">{s.rating}</span>
              </div>
            );
          })}
        </motion.div>

        <motion.div variants={itemVariants}>
          <div className="font-head font-extrabold text-[#F5F7FA] mb-2">Yutuqlar ({owned} / {ACHIEVEMENTS.length})</div>
          <motion.div variants={listVariants} className="grid grid-cols-4 gap-2">
            {ACHIEVEMENTS.map((a) => {
              const has = me.achievements.includes(a.id);
              return (
                <motion.div key={a.id} variants={itemVariants} whileHover={{ scale: 1.08 }} className="flex flex-col items-center gap-1" title={a.desc}>
                  <div className="relative w-14 h-14 rounded-full flex items-center justify-center text-2xl bg-[#17232D]"
                    style={{ border: `2px solid ${has ? '#F5C45E' : '#293743'}`, filter: has ? undefined : 'grayscale(1)', opacity: has ? 1 : 0.55 }}>
                    {a.icon}
                  </div>
                  {!has && <Lock size={11} className="-mt-3 relative text-[#98A6B3]" />}
                  <span className="text-[10px] text-center leading-tight text-[#98A6B3]">{a.title}</span>
                </motion.div>
              );
            })}
          </motion.div>
        </motion.div>

        <motion.button variants={itemVariants} whileTap={{ scale: 0.96 }} onClick={onOpenShop} className="kc-btn-gold py-3 text-sm flex items-center justify-center gap-2"><ShoppingBag size={18} />Do‘kon</motion.button>
      </motion.div>
    </div>
  );
};
