// O'yin stoli uchun: stikerlar paneli va ko'rsatish, match mukofoti (tanga/XP/reyting)
import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Mic, MicOff, Smile, Volume2, VolumeX, X } from 'lucide-react';
import { useVoice } from '../../utils/voice';
import { api, onServer, useMe, StickerShow } from '../../utils/api';
import { ACHIEVEMENTS, MatchReward, STICKERS, STICKER_CHARS } from '../../shared/economy';
import { StickerArt } from '../StickerArt';
import { formatCoins } from '../screens/CoinPill';

/** Serverdan kelgan oxirgi match mukofoti */
export function useMatchReward() {
  const [reward, setReward] = useState<MatchReward | null>(null);
  useEffect(() => onServer<MatchReward>('match:reward', setReward), []);
  return [reward, () => setReward(null)] as const;
}

export const RewardStrip: React.FC<{ reward: MatchReward | null }> = ({ reward }) => {
  if (!reward) return null;
  const ach = reward.newAchievements.map((id) => ACHIEVEMENTS.find((a) => a.id === id)).filter(Boolean);
  return (
    <motion.div initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-3 space-y-2">
      <div className={`grid gap-2 ${reward.cashDelta ? 'grid-cols-4' : 'grid-cols-3'}`}>
        {reward.cashDelta !== 0 && (
          <div className="rounded-xl bg-[#00C987]/12 border border-[#00C987]/40 py-2">
            <div className={`font-head text-lg font-black ${reward.cashDelta >= 0 ? 'text-[#39E6AB]' : 'text-[#FF5268]'}`}>
              {reward.cashDelta >= 0 ? '+' : '−'}{formatCoins(Math.abs(reward.cashDelta))}
            </div>
            <div className="text-[10px] text-[#98A6B3] font-semibold">pul</div>
          </div>
        )}
        <div className="rounded-xl bg-[#F5C45E]/12 border border-[#F5C45E]/40 py-2">
          <div className={`font-head text-lg font-black ${reward.coinsDelta >= 0 ? 'text-[#F5C45E]' : 'text-[#FF5268]'}`}>
            {reward.coinsDelta >= 0 ? '+' : '−'}{formatCoins(Math.abs(reward.coinsDelta))}
          </div>
          <div className="text-[10px] text-[#98A6B3] font-semibold">tanga</div>
        </div>
        <div className="rounded-xl bg-[#9B7AFF]/12 border border-[#9B7AFF]/40 py-2">
          <div className="font-head text-lg font-black text-[#B9A3FF]">+{reward.xp}</div>
          <div className="text-[10px] text-[#98A6B3] font-semibold">XP</div>
        </div>
        <div className="rounded-xl bg-[#4C9BFF]/12 border border-[#4C9BFF]/40 py-2">
          <div className={`font-head text-lg font-black ${reward.ratingDelta >= 0 ? 'text-[#00C987]' : 'text-[#FF5268]'}`}>
            {reward.ratingDelta >= 0 ? '+' : ''}{reward.ratingDelta}
          </div>
          <div className="text-[10px] text-[#98A6B3] font-semibold">reyting</div>
        </div>
      </div>
      {ach.map((a) => (
        <div key={a!.id} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#00C987]/12 border border-[#00C987]/40 text-left">
          <span className="text-xl">{a!.icon}</span>
          <div className="text-[12px]">
            <b className="text-[#F5F7FA]">Yutuq: {a!.title}</b>
            <div className="text-[#98A6B3]">+{a!.reward} tanga</div>
          </div>
        </div>
      ))}
    </motion.div>
  );
};

/** Stiker tugmasi + panel; stol ustida kelgan stikerlarni ko'rsatadi */
export const StickerControl: React.FC<{ roomId: string; className?: string }> = ({ roomId, className = '' }) => {
  const { me } = useMe();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [shown, setShown] = useState<(StickerShow & { key: number })[]>([]);
  const [tab, setTab] = useState<string>('otaxon');

  useEffect(
    () =>
      onServer<StickerShow>('sticker:show', (s) => {
        if (s.roomId !== roomId) return;
        const key = Date.now() + Math.random();
        setShown((l) => [...l.slice(-2), { ...s, key }]);
        setTimeout(() => setShown((l) => l.filter((x) => x.key !== key)), 3200);
      }),
    [roomId]
  );

  const owned = (pack: string) => pack === 'pack_oddiy' || me?.inventory.includes(pack);

  const send = async (id: string) => {
    try {
      const r = await api.sendSticker(roomId, id);
      if (!r.ok) {
        setErr(r.error ?? 'Xato');
        setTimeout(() => setErr(null), 2500);
        return;
      }
      setOpen(false);
    } catch {
      setErr('Aloqa yo‘q');
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(!open)} aria-label="Stikerlar" className={`w-12 h-12 shrink-0 rounded-2xl kc-btn-ghost flex items-center justify-center cursor-pointer ${className}`}>
        <Smile className="w-6 h-6 text-[#F5C45E]" />
      </button>

      {/* Kelgan stikerlar */}
      <div className="pointer-events-none absolute top-24 left-0 right-0 z-40 flex flex-col items-center gap-2">
        <AnimatePresence>
          {shown.map((s) => {
            const st = STICKERS.find((x) => x.id === s.stickerId);
            if (!st) return null;
            return (
              <motion.div
                key={s.key}
                initial={{ scale: 0.4, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ type: 'spring', stiffness: 380, damping: 18 }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#101923]/95 border border-[#F5C45E]/50 shadow-xl"
              >
                <StickerArt sticker={st} size={st.char ? 84 : 40} loop fx />
                <div className="text-left leading-tight">
                  <div className="text-[10px] font-bold text-[#98A6B3]">{s.name}</div>
                  <div className="text-[13px] font-extrabold text-[#F5F7FA]">{st.text}</div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="absolute left-2 right-2 bottom-20 z-50 rounded-3xl bg-[#101923] border border-[#293743] p-3 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-head font-extrabold text-[#F5F7FA]">Stikerlar</span>
              <button type="button" onClick={() => setOpen(false)} aria-label="Yopish" className="w-8 h-8 rounded-full kc-btn-ghost flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {err && <div className="mb-2 text-[12px] font-bold text-[#FF8A99]">{err}</div>}
            <div className="flex gap-1.5 mb-2 overflow-x-auto kc-scroll pb-1">
              {[...STICKER_CHARS.map((c) => ({ id: c.id as string, name: c.id[0].toUpperCase() + c.id.slice(1), pack: c.pack })), { id: 'emoji', name: 'Emoji', pack: 'pack_oddiy' }].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`relative shrink-0 px-3 h-8 rounded-full text-[12px] font-bold cursor-pointer ${tab === t.id ? 'text-[#080D13]' : 'text-[#98A6B3] bg-[#17232D]'}`}
                >
                  {tab === t.id && <motion.span layoutId="stk-tab" className="absolute inset-0 rounded-full bg-[#F5C45E]" />}
                  <span className="relative">{t.name}{!owned(t.pack) && ' 🔒'}</span>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-2 max-h-[46vh] overflow-y-auto kc-scroll">
              {STICKERS.filter((s) => (tab === 'emoji' ? !s.char : s.char === tab)).map((s, i) => {
                const ok = owned(s.pack);
                return (
                  <motion.button
                    key={s.id}
                    type="button"
                    disabled={!ok}
                    onClick={() => send(s.id)}
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.025, type: 'spring', stiffness: 420, damping: 22 }}
                    whileTap={ok ? { scale: 0.9 } : undefined}
                    className={`relative ${s.char ? 'h-[84px]' : 'h-16'} rounded-2xl border flex flex-col items-center justify-center cursor-pointer ${ok ? 'bg-[#17232D] border-[#293743] hover:border-[#F5C45E]/60' : 'bg-[#0B1219] border-[#1B2630] opacity-45'}`}
                  >
                    <StickerArt sticker={s} size={s.char ? 56 : 30} />
                    <span className="text-[9px] text-[#98A6B3] font-semibold truncate max-w-full px-1">{s.text}</span>
                    {!ok && <span className="absolute top-1 right-1 text-[10px]">🔒</span>}
                  </motion.button>
                );
              })}
            </div>
            <p className="mt-2 text-[10px] text-[#98A6B3]">🔒 Qulflangan to‘plamlar — Do‘kon → Stikerlar</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

/** Ovozli chat: bosib turib gapirish tugmasi + kiruvchi ovozni o'chirish */
export const VoiceControl: React.FC<{ roomId: string; enabled: boolean; compact?: boolean }> = ({ roomId, enabled, compact }) => {
  const v = useVoice(roomId, enabled);
  const [hint, setHint] = useState<string | null>(null);
  useEffect(() => {
    if (!hint) return;
    const t = setTimeout(() => setHint(null), 2200);
    return () => clearTimeout(t);
  }, [hint]);
  if (!enabled || v.mic === 'unsupported') return null;
  const talking = v.mic === 'talking';
  const size = compact ? 'w-8 h-8 rounded-xl' : 'w-12 h-12 rounded-2xl';
  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    if (v.mic === 'denied') return setHint('Mikrofonga ruxsat bering (brauzer sozlamalari)');
    void v.startTalking();
  };
  const up = () => v.stopTalking();
  return (
    <div className="relative flex items-center gap-1 shrink-0">
      <motion.button
        type="button"
        aria-label="Gapirish uchun bosib turing"
        title="Gapirish uchun bosib turing"
        onPointerDown={down}
        onPointerUp={up}
        onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
        whileTap={{ scale: 0.92 }}
        className={`relative ${size} flex items-center justify-center cursor-pointer select-none touch-none border ${
          talking ? 'bg-[#00C987] border-[#39E6AB] text-[#080D13] shadow-[0_0_18px_rgba(0,201,135,0.7)]' : v.mic === 'denied' ? 'bg-[#FF5268]/15 border-[#FF5268]/50 text-[#FF8A99]' : 'kc-btn-ghost text-[#00C987]'
        }`}
      >
        {talking && <motion.span className="absolute inset-0 rounded-[inherit] border-2 border-[#00C987]" animate={{ scale: [1, 1.35], opacity: [0.8, 0] }} transition={{ duration: 0.9, repeat: Infinity }} />}
        {v.mic === 'denied' ? <MicOff className={compact ? 'w-4 h-4' : 'w-6 h-6'} /> : <Mic className={compact ? 'w-4 h-4' : 'w-6 h-6'} />}
      </motion.button>
      <button
        type="button"
        aria-label={v.incomingMuted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
        onClick={() => v.setIncomingMuted(!v.incomingMuted)}
        className={`${compact ? 'w-7 h-8' : 'w-8 h-12'} rounded-xl flex items-center justify-center cursor-pointer ${v.incomingMuted ? 'text-[#FF8A99]' : 'text-[#98A6B3]'}`}
      >
        {v.incomingMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>
      <AnimatePresence>
        {(hint || talking || v.mic === 'asking') && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-full mb-2 left-0 z-50 whitespace-nowrap px-2.5 py-1 rounded-lg bg-[#101923] border border-[#293743] text-[11px] font-bold text-[#F5F7FA]"
          >
            {hint ?? (v.mic === 'asking' ? 'Mikrofonga ruxsat bering…' : 'Mikrofon yoqildi — gapiring')}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
