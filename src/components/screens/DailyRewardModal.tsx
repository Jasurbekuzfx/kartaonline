import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Check, Gift, X } from 'lucide-react';
import { api, useMe } from '../../utils/api';
import { ALL_TASKS_BONUS, DAILY_CHEST_BONUS, DAILY_REWARDS, DAILY_TASKS, WHEEL_PRIZES } from '../../shared/economy';
import { CoinDot, formatCoins } from './CoinPill';
import { CoinBurst, CountUp, FlashBanner, SegTabs, itemVariants, listVariants, tapSpring, useFlash } from './common';

type Tab = 'daily' | 'wheel' | 'tasks';
const TABS: { id: Tab; label: string }[] = [
  { id: 'daily', label: 'Kunlik sovg‘a' },
  { id: 'wheel', label: 'G‘ildirak' },
  { id: 'tasks', label: 'Vazifalar' },
];

export const DailyRewardModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { me, setMe } = useMe();
  const [tab, setTab] = useState<Tab>('daily');
  const [busy, setBusy] = useState(false);
  const [gain, setGain] = useState<{ n: number; text: string } | null>(null);
  const [shake, setShake] = useState(false);
  const reduce = useReducedMotion();
  const [rot, setRot] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const { flash, show } = useFlash();

  const showGain = (n: number, text = 'tanga') => { setGain({ n, text }); setTimeout(() => setGain(null), 2600); };

  const claim = async (fn: () => Promise<{ ok?: boolean; error?: string; me?: NonNullable<typeof me>; coins?: number }>, text?: (coins: number) => string) => {
    if (busy) return;
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (r.me) setMe(r.me);
    if (r.ok === false || r.error) { show(r.error ?? 'Xatolik yuz berdi'); return; }
    if (text && r.coins !== undefined) { setShake(true); setTimeout(() => setShake(false), 700); showGain(r.coins); }
  };

  const spin = async () => {
    if (busy || spinning) return;
    setBusy(true);
    const r = await api.spinWheel();
    setBusy(false);
    if (r.ok === false || r.error || r.prizeIndex === undefined) { show(r.error ?? 'Xatolik yuz berdi'); return; }
    const seg = 360 / WHEEL_PRIZES.length;
    const base = Math.ceil(rot / 360) * 360;
    setSpinning(true);
    setRot(base + 360 * 5 - (r.prizeIndex + 0.5) * seg);
    const res = r;
    setTimeout(() => {
      setSpinning(false);
      if (res.me) setMe(res.me);
      if (res.coins) showGain(res.coins); else setGain({ n: 0, text: 'Stiker yutdingiz!' });
      if (!res.coins) setTimeout(() => setGain(null), 2600);
    }, 4600);
  };

  const seg = 360 / WHEEL_PRIZES.length;
  const wheelBg = `conic-gradient(${WHEEL_PRIZES.map((_, i) => `${i % 2 ? '#101923' : '#20313D'} ${i * seg}deg ${(i + 1) * seg}deg`).join(',')})`;
  const todayIdx = me?.daily.todayIndex ?? 0;
  const canClaim = !!me?.daily.canClaim;
  const BULBS = 16;

  return (
    <motion.div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3" onClick={onClose}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <motion.div
        className="kc-card relative w-full max-w-[380px] max-h-[92%] overflow-y-auto kc-scroll p-4 flex flex-col gap-3"
        style={{ borderColor: '#F5C45E88', background: 'linear-gradient(180deg,#1B2A35,#111B24)' }}
        initial={{ opacity: 0, y: 40, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
      >
        <FlashBanner flash={flash} />
        <div className="flex items-center gap-2">
          <SegTabs id="daily" className="flex-1" tabs={TABS} value={tab} onChange={setTab} />
          <motion.button whileTap={{ scale: 0.9 }} transition={tapSpring} onClick={onClose} className="w-10 h-10 shrink-0 rounded-full kc-btn-ghost flex items-center justify-center" aria-label="Yopish"><X size={16} /></motion.button>
        </div>

        <AnimatePresence>
          {gain && (
            <motion.div
              key="gain"
              initial={{ opacity: 0, y: 30, scale: 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20 }}
              transition={{ type: 'spring', stiffness: 380, damping: 20 }}
              className="self-center rounded-full px-5 py-2 font-head font-black text-lg text-[#1A1204] shadow-[0_8px_24px_rgba(245,196,94,.4)]"
              style={{ background: 'linear-gradient(180deg,#FFE19A,#F5C45E)' }}
            >
              {gain.n > 0 ? <CountUp value={gain.n} prefix="+" format={formatCoins} duration={0.8} /> : null}{gain.n > 0 ? ` ${gain.text}` : gain.text}
            </motion.div>
          )}
        </AnimatePresence>

        {!me ? <div className="kc-muted text-center py-8 text-sm">Yuklanmoqda...</div> : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={tab} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.16 }} className="flex flex-col gap-3">
              {tab === 'daily' ? (
                <>
                  <div className="text-center relative">
                    {gain && gain.n > 0 && <CoinBurst n={16} />}
                    <motion.img
                      src="/assets/ui/chest.webp" alt="" draggable={false}
                      className="w-32 h-32 mx-auto rounded-2xl object-cover"
                      style={{ boxShadow: '0 0 40px rgba(245,196,94,.3)', border: '1px solid #F5C45E55' }}
                      animate={shake && !reduce ? { rotate: [0, -8, 8, -7, 7, -3, 0], scale: [1, 1.08, 1.08, 1.12, 1] } : canClaim && !reduce ? { y: [0, -5, 0] } : {}}
                      transition={shake ? { duration: 0.7 } : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                    <h2 className="font-head text-2xl font-extrabold text-[#F5F7FA] mt-2">Kunlik mukofot</h2>
                    <p className="kc-muted text-xs mt-1">Har kuni kirib, ketma-ket mukofotlarni yig‘ing va ko‘proq tangalar oling!</p>
                  </div>
                  <motion.div variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-4 gap-2">
                    {DAILY_REWARDS.map((c, i) => {
                      const claimed = canClaim ? i < todayIdx : i <= todayIdx;
                      const today = canClaim && i === todayIdx;
                      const last = i === DAILY_REWARDS.length - 1;
                      const border = claimed ? '#00C987' : today || last ? '#F5C45E' : '#293743';
                      return (
                        <motion.div key={i} variants={itemVariants} whileHover={{ y: -3 }}
                          animate={today && !reduce ? { boxShadow: ['0 0 0 rgba(245,196,94,0)', '0 0 20px rgba(245,196,94,.55)', '0 0 0 rgba(245,196,94,0)'] } : undefined}
                          className={`relative rounded-2xl p-2 flex ${last ? 'col-span-2 flex-row items-center justify-between px-3' : 'flex-col items-center justify-center'} gap-0.5`}
                          style={{ background: claimed ? 'rgba(0,201,135,.12)' : last ? 'linear-gradient(135deg,rgba(245,196,94,.18),#17232D)' : '#17232D', border: `1.5px solid ${border}` }}>
                          {last ? (
                            <>
                              <div className="flex flex-col gap-1">
                                <span className="self-start text-[10px] font-extrabold rounded-full px-2 py-0.5 bg-[#F5C45E] text-[#1A1204]">7-kun</span>
                                <span className="font-head font-extrabold text-sm text-[#FFE19A] tabular-nums">{formatCoins(c)} + sandiq</span>
                                <span className="text-[10px] text-[#98A6B3] tabular-nums">+{DAILY_CHEST_BONUS} bonus</span>
                              </div>
                              <Gift size={30} color="#F5C45E" />
                            </>
                          ) : (
                            <>
                              <span className="text-[10px] font-bold" style={{ color: claimed ? '#39E6AB' : today ? '#F5C45E' : '#98A6B3' }}>{i + 1}-kun</span>
                              {claimed ? <Check size={22} color="#00C987" strokeWidth={3} /> : <CoinDot size={22} />}
                              <span className="text-xs font-extrabold text-[#F5F7FA] tabular-nums">{formatCoins(c)}</span>
                            </>
                          )}
                          {last && claimed && <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#00C987] flex items-center justify-center"><Check size={10} color="#04140E" strokeWidth={4} /></span>}
                        </motion.div>
                      );
                    })}
                  </motion.div>
                  <motion.button whileTap={{ scale: 0.96 }} transition={tapSpring} disabled={busy || !canClaim} onClick={() => void claim(api.claimDaily, (c) => `+${formatCoins(c)} tanga`)} className="kc-btn-green py-3.5 text-sm">
                    {canClaim ? `Mukofotni olish (+${formatCoins(DAILY_REWARDS[todayIdx] ?? 0)} tanga)` : 'Ertaga qaytib keling'}
                  </motion.button>
                  <div className="text-center kc-muted text-xs">Ketma-ketlik: <b className="text-[#00C987]">{me.daily.streak} / 7 kun</b></div>
                </>
              ) : tab === 'wheel' ? (
                <div className="flex flex-col items-center gap-4 py-2">
                  <h2 className="font-head text-2xl font-extrabold text-[#F5F7FA]">G‘ildirak</h2>
                  <div className="relative w-[286px] h-[286px]">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-0 h-0" style={{ borderLeft: '12px solid transparent', borderRight: '12px solid transparent', borderTop: '24px solid #FF5268', filter: 'drop-shadow(0 3px 4px rgba(0,0,0,.7))' }} />
                    {/* Oltin hoshiya va chiroqlar */}
                    <div className="absolute inset-0 rounded-full" style={{ background: 'conic-gradient(from 0deg,#FFE19A,#B8861F,#F5C45E,#8A6420,#FFE19A,#B8861F,#F5C45E,#8A6420,#FFE19A)', boxShadow: '0 0 36px rgba(245,196,94,.3), 0 10px 30px rgba(0,0,0,.5)' }} />
                    {Array.from({ length: BULBS }).map((_, i) => {
                      const a = (i / BULBS) * Math.PI * 2;
                      return (
                        <motion.span key={i} className="absolute w-2.5 h-2.5 rounded-full z-10"
                          style={{ left: `calc(50% + ${Math.sin(a) * 45.5}% - 5px)`, top: `calc(50% - ${Math.cos(a) * 45.5}% - 5px)`, background: '#FFF6D6', boxShadow: '0 0 8px 2px rgba(255,225,154,.9)' }}
                          animate={reduce ? undefined : { opacity: spinning ? [1, 0.25, 1] : i % 2 ? [1, 0.35, 1] : [0.35, 1, 0.35] }}
                          transition={{ duration: spinning ? 0.35 : 1.4, repeat: Infinity, delay: spinning ? (i % 4) * 0.08 : 0 }} />
                      );
                    })}
                    <div className="absolute inset-[18px]">
                      <motion.div className="w-full h-full rounded-full relative overflow-hidden" style={{ background: wheelBg, border: '3px solid #8A6420' }}
                        animate={{ rotate: rot }} transition={{ duration: spinning ? 4.5 : 0, ease: [0.12, 0.8, 0.2, 1] }}>
                        {WHEEL_PRIZES.map((p, i) => {
                          const t = ((i + 0.5) * seg * Math.PI) / 180;
                          return (
                            <React.Fragment key={i}>
                              <div className="absolute left-1/2 top-1/2 h-1/2 w-[2px] origin-top bg-[#F5C45E]/60" style={{ transform: `translateX(-50%) rotate(${180 + i * seg}deg)` }} />
                              <span
                                className="absolute font-head font-extrabold text-[14px] whitespace-nowrap"
                                style={{ color: p.coins >= 500 || !p.coins ? '#FFE19A' : '#F5F7FA', left: `${50 + 34 * Math.sin(t)}%`, top: `${50 - 34 * Math.cos(t)}%`, transform: `translate(-50%,-50%) rotate(${(i + 0.5) * seg}deg)` }}
                              >
                                {p.label}
                              </span>
                            </React.Fragment>
                          );
                        })}
                      </motion.div>
                    </div>
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full z-10 flex items-center justify-center" style={{ background: 'radial-gradient(circle at 35% 30%,#FFE9A8,#F5C45E 60%,#B8861F)', boxShadow: '0 3px 10px rgba(0,0,0,.6), inset 0 0 0 3px rgba(122,84,10,.45)' }}>
                      <span className="font-head font-black text-[10px] text-[#3A2606]">KC</span>
                    </div>
                  </div>
                  <motion.button whileTap={{ scale: 0.96 }} transition={tapSpring} disabled={busy || spinning || !me.wheelReady} onClick={() => void spin()} className="kc-btn-gold w-full py-3.5 text-sm">
                    {spinning ? 'Aylanmoqda...' : me.wheelReady ? 'Aylantirish' : 'Ertaga yana aylantiring'}
                  </motion.button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <h2 className="font-head text-2xl font-extrabold text-[#F5F7FA]">Vazifalar</h2>
                  <motion.div variants={listVariants} initial="hidden" animate="show" className="flex flex-col gap-2">
                    {DAILY_TASKS.map((t) => {
                      const s = me.tasks.find((x) => x.id === t.id);
                      const progress = Math.min(s?.progress ?? 0, t.goal);
                      return (
                        <motion.div key={t.id} variants={itemVariants} className="kc-card p-3 flex items-center gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-bold text-[#F5F7FA]">{t.title}</div>
                            <div className="h-2 rounded-full bg-[#0D151D] mt-1.5 overflow-hidden">
                              <motion.div className="h-full rounded-full bg-gradient-to-r from-[#08A672] to-[#39E6AB]" initial={{ width: 0 }} animate={{ width: `${(progress / t.goal) * 100}%` }} transition={{ duration: 0.7, ease: 'easeOut' }} />
                            </div>
                            <div className="flex items-center justify-between mt-1 text-[10px] kc-muted"><span className="tabular-nums">{progress} / {t.goal}</span><span className="flex items-center gap-1 kc-gold-text font-bold tabular-nums"><CoinDot size={10} />{t.reward}</span></div>
                          </div>
                          {s?.claimed ? <span className="text-xs font-bold text-[#00C987] flex items-center gap-1"><Check size={13} strokeWidth={4} />Olindi</span>
                            : s?.done ? <motion.button whileTap={{ scale: 0.94 }} animate={reduce ? undefined : { scale: [1, 1.06, 1] }} transition={{ duration: 1.4, repeat: Infinity }} disabled={busy} onClick={() => void claim(() => api.claimTask(t.id))} className="kc-btn-green px-3 py-1.5 text-xs">Olish</motion.button> : null}
                        </motion.div>
                      );
                    })}
                    <motion.div variants={itemVariants} className="kc-card-glow p-3 flex items-center gap-3">
                      <div className="flex-1 text-xs font-bold text-[#F5F7FA]">Hammasini bajarish bonusi +{ALL_TASKS_BONUS}</div>
                      <motion.button whileTap={{ scale: 0.94 }} disabled={busy || !me.allTasksBonusReady} onClick={() => void claim(() => api.claimTask('all'))} className="kc-btn-gold px-3 py-1.5 text-xs">Olish</motion.button>
                    </motion.div>
                  </motion.div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}

        {me && me.bailoutReady && (
          <div className="kc-card p-3 flex items-center gap-3" style={{ borderColor: '#FF5268' }}>
            <div className="flex-1 text-xs"><div className="font-bold text-[#F5F7FA]">O‘yin puli tugadimi?</div><div className="kc-muted">2 000 pul bepul yordam (kuniga 1 marta)</div></div>
            <motion.button whileTap={{ scale: 0.94 }} disabled={busy} onClick={() => void claim(api.claimBailout)} className="kc-btn-green px-3 py-1.5 text-xs">Olish</motion.button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};
