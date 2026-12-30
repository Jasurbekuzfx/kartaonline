import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Crown, Shield, Trophy } from 'lucide-react';
import { api } from '../../utils/api';
import type { LeaderRow } from '../../shared/economy';
import { GAMES, GAME_ORDER, type GameId } from '../../games/types';
import { CountUp, FlashBanner, ScreenHeader, SegTabs, Spinner, UserAvatar, itemVariants, listVariants, tapSpring, useFlash } from './common';
import { formatCoins } from './CoinPill';

type Scope = 'weekly' | 'all' | 'friends';
const SCOPES: { id: Scope; label: string }[] = [
  { id: 'weekly', label: 'Haftalik' },
  { id: 'all', label: 'Umumiy' },
  { id: 'friends', label: 'Do‘stlar' },
];

const Pts: React.FC<{ n: number; size?: number }> = ({ n, size = 12 }) => (
  <span className="flex items-center gap-1 font-extrabold text-[#F5C45E]" style={{ fontSize: size }}>
    <Trophy size={size} /><CountUp value={n} format={formatCoins} />
  </span>
);

const Podium: React.FC<{ row: LeaderRow | undefined; place: 1 | 2 | 3 }> = ({ row, place }) => {
  const color = place === 1 ? '#F5C45E' : place === 2 ? '#C0C7D0' : '#CD7F32';
  const h = place === 1 ? 84 : place === 2 ? 62 : 48;
  const av = place === 1 ? 'w-[72px] h-[72px]' : 'w-14 h-14';
  return (
    <motion.div className="flex-1 flex flex-col items-center justify-end min-w-0" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 24, delay: place === 1 ? 0.2 : place === 2 ? 0.1 : 0.3 }}>
      {row ? (
        <>
          {place === 1 && <motion.span animate={{ y: [0, -3, 0], rotate: [-4, 4, -4] }} transition={{ duration: 2.2, repeat: Infinity }}><Crown size={26} color="#F5C45E" fill="#F5C45E" className="mb-0.5" /></motion.span>}
          <div className="rounded-full p-[3px]" style={{ background: color }}>
            <UserAvatar userId={row.userId} photoUrl={row.photoUrl} className={av} />
          </div>
          <div className="text-xs font-bold text-[#F5F7FA] mt-1 max-w-full truncate px-1">{row.name}</div>
          <Pts n={row.points} />
        </>
      ) : (
        <div className="h-16" />
      )}
      <motion.div
        className="w-full mt-2 rounded-t-xl flex items-start justify-center pt-1.5 font-head font-black text-xl text-[#1A1204]"
        initial={{ height: 0 }} animate={{ height: h }} transition={{ type: 'spring', stiffness: 160, damping: 20, delay: 0.25 }}
        style={{ background: `linear-gradient(180deg, ${color}, ${color}88)`, boxShadow: place === 1 ? '0 0 28px rgba(245,196,94,.35)' : undefined }}
      >
        {place}
      </motion.div>
    </motion.div>
  );
};

const LeagueTag: React.FC<{ league: LeaderRow['league'] }> = ({ league }) => (
  <span className="flex items-center gap-1 text-[11px] font-bold" style={{ color: league.color }}>
    <Shield size={14} fill={league.color} fillOpacity={0.25} />{league.name}
  </span>
);

export const RatingView: React.FC = () => {
  const [scope, setScope] = useState<Scope>('weekly');
  const [game, setGame] = useState<GameId | 'all'>('all');
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const [mine, setMine] = useState<LeaderRow | null>(null);
  const [loading, setLoading] = useState(true);
  const { flash, show } = useFlash();

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api.leaderboard(scope, game).then((r) => {
      if (!alive) return;
      setLoading(false);
      if (r.ok === false || r.error) { show(r.error ?? 'Xatolik yuz berdi'); return; }
      setRows(r.rows ?? []);
      setMine(r.me ?? null);
    });
    return () => { alive = false; };
  }, [scope, game, show]);

  const top = rows.slice(0, 3);
  const rest = rows.slice(3);

  return (
    <div className="relative h-full w-full flex flex-col">
      <FlashBanner flash={flash} />
      <ScreenHeader title="Reyting" subtitle="Eng yaxshi o‘yinchilar" icon={<span className="w-10 h-10 rounded-xl bg-[#F5C45E]/10 border border-[#F5C45E]/40 flex items-center justify-center"><Trophy size={20} color="#F5C45E" /></span>} />
      <div className="px-4 pt-3 pb-2"><SegTabs id="rating" tabs={SCOPES} value={scope} onChange={setScope} /></div>
      <div className="flex gap-2 px-4 pb-3 overflow-x-auto kc-scroll">
        {(['all', ...GAME_ORDER] as (GameId | 'all')[]).map((g) => (
          <motion.button key={g} whileTap={{ scale: 0.94 }} transition={tapSpring} onClick={() => setGame(g)} className={`${game === g ? 'kc-chip-active' : 'kc-chip'} px-3 py-1.5 text-[11px] whitespace-nowrap`}>
            {g === 'all' ? 'Hammasi' : GAMES[g].name}
          </motion.button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto kc-scroll px-4 pb-3">
        {loading ? (
          <Spinner />
        ) : rows.length === 0 ? (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-2 py-12 text-center">
            <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 2, repeat: Infinity }}><Trophy size={48} color="#F5C45E" /></motion.div>
            <p className="font-head font-extrabold text-[#F5F7FA]">Hozircha reyting bo‘sh</p>
            <p className="kc-muted text-xs">O‘ynang va birinchi bo‘ling!</p>
          </motion.div>
        ) : (
          <>
            <div className="flex items-end gap-2 mb-4 pt-2">
              <Podium row={top[1]} place={2} />
              <Podium row={top[0]} place={1} />
              <Podium row={top[2]} place={3} />
            </div>
            {rest.length > 0 && (
              <motion.div variants={listVariants} initial="hidden" animate="show" className="kc-card overflow-hidden">
                <div className="grid grid-cols-[28px_1fr_84px_64px] gap-2 px-3 py-2 text-[10px] kc-muted font-bold border-b border-[#293743]">
                  <span>#</span><span>O‘yinchi</span><span>Liga</span><span className="text-right">Ochko</span>
                </div>
                {rest.map((r) => (
                  <motion.div key={r.userId} variants={itemVariants} className={`grid grid-cols-[28px_1fr_84px_64px] gap-2 items-center px-3 py-2 border-b border-[#293743]/60 last:border-0 ${r.isMe ? 'bg-[#00C987]/10' : ''}`}>
                    <span className="font-head font-extrabold text-sm kc-muted">{r.rank}</span>
                    <div className="flex items-center gap-2 min-w-0">
                      <UserAvatar userId={r.userId} photoUrl={r.photoUrl} className="w-8 h-8" />
                      <span className="text-xs font-bold text-[#F5F7FA] truncate">{r.name}</span>
                    </div>
                    <LeagueTag league={r.league} />
                    <div className="flex justify-end"><Pts n={r.points} size={11} /></div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </>
        )}
      </div>
      {mine && (
        <motion.div className="px-4 pb-3" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 28 }}>
          <div className="kc-card-glow grid grid-cols-[28px_1fr_84px_64px] gap-2 items-center px-3 py-2.5">
            <span className="font-head font-extrabold text-sm text-[#00C987]">{mine.rank}</span>
            <div className="flex items-center gap-2 min-w-0">
              <UserAvatar userId={mine.userId} photoUrl={mine.photoUrl} className="w-9 h-9" />
              <span className="text-xs font-bold text-[#F5F7FA] truncate">Siz</span>
            </div>
            <LeagueTag league={mine.league} />
            <div className="flex justify-end"><Pts n={mine.points} size={11} /></div>
          </div>
        </motion.div>
      )}
    </div>
  );
};
