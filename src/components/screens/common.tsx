import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, animate, AnimatePresence, useReducedMotion, type Variants } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { AvatarIllustration, type AvatarId } from '../AvatarIllustration';

const AVATAR_IDS: AvatarId[] = ['javohir', 'sardor', 'oson_bola', 'ortacha_aka', 'kuchli_ota', 'usta_bobo', 'malika', 'aziz'];

export function avatarIdFor(userId: string): AvatarId {
  let h = 0;
  for (let i = 0; i < userId.length; i++) h = (h * 31 + userId.charCodeAt(i)) >>> 0;
  return AVATAR_IDS[h % AVATAR_IDS.length];
}

export const UserAvatar: React.FC<{ userId: string; photoUrl: string | null; className?: string }> = ({ userId, photoUrl, className = 'w-11 h-11' }) => (
  <div className={`rounded-full overflow-hidden shrink-0 bg-[#101923] ${className}`}>
    <AvatarIllustration id={avatarIdFor(userId)} customPhotoUrl={photoUrl} className="w-full h-full object-cover" />
  </div>
);

/** Xabar (xato yoki muvaffaqiyat) 3 soniyadan so'ng avtomatik yo'qoladi */
export function useFlash() {
  const [flash, setFlash] = useState<{ text: string; kind: 'error' | 'ok' } | null>(null);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((text: string, kind: 'error' | 'ok' = 'error') => {
    setFlash({ text, kind });
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => setFlash(null), 3000);
  }, []);
  useEffect(() => () => { if (t.current) clearTimeout(t.current); }, []);
  return { flash, show };
}

export const FlashBanner: React.FC<{ flash: { text: string; kind: 'error' | 'ok' } | null }> = ({ flash }) => (
  <AnimatePresence>
    {flash && (
      <motion.div
        key={flash.text}
        initial={{ opacity: 0, y: 24, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16 }}
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        className="absolute bottom-4 left-4 right-4 z-[60] rounded-xl px-3 py-2.5 text-[13px] font-bold text-center shadow-2xl backdrop-blur"
        style={{
          background: flash.kind === 'ok' ? 'rgba(6,40,30,.95)' : 'rgba(48,14,20,.95)',
          border: `1px solid ${flash.kind === 'ok' ? '#00C987' : '#FF5268'}`,
          color: flash.kind === 'ok' ? '#00C987' : '#FF5268',
        }}
      >
        {flash.text}
      </motion.div>
    )}
  </AnimatePresence>
);

export const Spinner: React.FC = () => (
  <div className="flex justify-center py-10">
    <div className="w-8 h-8 rounded-full border-2 border-[#293743] border-t-[#00C987] animate-spin" />
  </div>
);


/** Raqam 0 dan (yoki oldingi qiymatdan) yangisigacha sanab o'sadi */
export const CountUp: React.FC<{ value: number; duration?: number; format?: (n: number) => string; className?: string; prefix?: string }> = ({ value, duration = 0.9, format, className, prefix = '' }) => {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? value : 0);
  const prev = useRef(reduce ? value : 0);
  useEffect(() => {
    if (reduce) { setV(value); prev.current = value; return; }
    const c = animate(prev.current, value, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: (x) => setV(Math.round(x)) });
    prev.current = value;
    return () => c.stop();
  }, [value, duration, reduce]);
  const f = format ?? ((n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '));
  return <span className={`tabular-nums ${className ?? ''}`}>{prefix}{f(v)}</span>;
};

/** Ketma-ket paydo bo'ladigan ro'yxat variantlari */
export const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.04 } },
};
export const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 380, damping: 30 } },
};
export const tapSpring = { type: 'spring' as const, stiffness: 500, damping: 22 };
export const press = { whileTap: { scale: 0.96 }, transition: tapSpring };
export const lift = { whileHover: { y: -3 }, whileTap: { scale: 0.97 }, transition: tapSpring };

/** Animatsiyali tab paneli (aktiv indikator layoutId orqali suzib o'tadi) */
export function SegTabs<T extends string>({ tabs, value, onChange, id, className = '', badge }: {
  tabs: { id: T; label: string }[]; value: T; onChange: (t: T) => void; id: string; className?: string; badge?: Partial<Record<T, boolean>>;
}) {
  return (
    <div className={`flex gap-1 p-1 rounded-2xl bg-[#0D151D] border border-[#293743] ${className}`}>
      {tabs.map((t) => (
        <motion.button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          whileTap={{ scale: 0.96 }}
          transition={tapSpring}
          className="relative flex-1 min-w-0 py-2 px-1 rounded-xl text-[12px] font-bold whitespace-nowrap"
          style={{ color: value === t.id ? '#04140E' : '#98A6B3' }}
        >
          {value === t.id && (
            <motion.span
              layoutId={`seg-${id}`}
              className="absolute inset-0 rounded-xl"
              style={{ background: 'linear-gradient(180deg,#19E39F,#00C987 55%,#08A672)', boxShadow: '0 4px 14px rgba(0,201,135,.35)' }}
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            />
          )}
          <span className="relative z-10">{t.label}</span>
          {badge?.[t.id] && <span className="absolute top-1 right-2 z-10 w-2 h-2 rounded-full bg-[#FF5268]" />}
        </motion.button>
      ))}
    </div>
  );
}

/** Ekran sarlavhasi (orqaga tugmasi ixtiyoriy) */
export const ScreenHeader: React.FC<{ title: string; subtitle?: string; onBack?: () => void; right?: React.ReactNode; icon?: React.ReactNode }> = ({ title, subtitle, onBack, right, icon }) => (
  <motion.div
    initial={{ opacity: 0, y: -12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
    className="flex items-center gap-3 px-4 pt-4 pb-3 border-b border-[#293743]/70 bg-[#080D13]/90 backdrop-blur"
  >
    {onBack && (
      <motion.button whileTap={{ scale: 0.92 }} transition={tapSpring} onClick={onBack} className="w-10 h-10 rounded-xl bg-[#101923] border border-[#293743] flex items-center justify-center text-[#F5F7FA]" aria-label="Orqaga"><ArrowLeft size={18} /></motion.button>
    )}
    {icon}
    <div className="flex-1 min-w-0">
      <h1 className="font-head text-xl font-extrabold text-[#F5F7FA] leading-tight truncate">{title}</h1>
      {subtitle && <p className="text-[11px] text-[#98A6B3] truncate">{subtitle}</p>}
    </div>
    {right}
  </motion.div>
);

/** Tangalar sochilishi (xarid/mukofot paytida) */
export const CoinBurst: React.FC<{ n?: number; emoji?: string }> = ({ n = 14, emoji = '🪙' }) => {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible z-40">
      {Array.from({ length: n }).map((_, i) => {
        const ang = (i / n) * Math.PI * 2 + (i % 2) * 0.3;
        const d = 60 + (i % 3) * 28;
        return (
          <motion.span
            key={i}
            className="absolute text-xl"
            initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
            animate={{ x: Math.cos(ang) * d, y: Math.sin(ang) * d - 40, opacity: [1, 1, 0], scale: [0.4, 1.1, 0.8], rotate: (i % 2 ? 1 : -1) * 220 }}
            transition={{ duration: 0.95, ease: 'easeOut' }}
          >
            {i % 4 === 0 ? '✨' : emoji}
          </motion.span>
        );
      })}
    </div>
  );
};
