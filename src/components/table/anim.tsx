// O'yin stoli animatsiyalari: umumiy sozlamalar va komponentlar
// (karta tarqatish, aralashtirish, ag'darish, navbat taymeri halqasi)
import React from 'react';
import { motion } from 'motion/react';
import { CardBackFace } from '../CardBackFace';

export type SeatPos = 'bottom' | 'top' | 'left' | 'right';

/** Dizayn tizimidagi vaqtlar (ms) va easing */
export const EASE_DEAL = [0.22, 1, 0.36, 1] as const;
export const EASE_PLAY = [0.16, 1, 0.3, 1] as const;
export const EASE_COLLECT = [0.65, 0, 0.35, 1] as const;
export const DEAL_MS = 420;
export const DEAL_STAGGER_MS = 65;
export const SHUFFLE_MS = 900;

/** O'rindiq tomonga yo'nalish (stol markaziga nisbatan px) */
export const SEAT_VEC: Record<SeatPos, { x: number; y: number; rotate: number }> = {
  top: { x: 0, y: -190, rotate: 180 },
  left: { x: -170, y: -20, rotate: 90 },
  right: { x: 170, y: -20, rotate: -90 },
  bottom: { x: 0, y: 230, rotate: 0 },
};

/** Kolodaning taxminiy joyi (qo'lga nisbatan) — kartalar shu yerdan uchib keladi */
export const DECK_FROM_HAND = { x: -120, y: -250 };

/** Karta aralashtirish animatsiyasi: koloda ikkiga bo'linib, navbatma-navbat qo'shiladi */
export const ShuffleAnim: React.FC<{ backId?: string }> = ({ backId }) => {
  const cards = Array.from({ length: 8 });
  return (
    <div className="relative w-[120px] h-[100px] pointer-events-none">
      {cards.map((_, i) => {
        const left = i % 2 === 0;
        return (
          <motion.div
            key={i}
            className="absolute left-1/2 top-1/2"
            style={{ marginLeft: -27, marginTop: -38, zIndex: i }}
            initial={{ x: 0, y: 0, rotate: 0 }}
            animate={{
              x: [0, left ? -38 : 38, left ? -38 : 38, 0],
              y: [0, -i * 1.5, -i * 1.5, -i * 0.8],
              rotate: [0, left ? -14 : 14, left ? -6 : 6, (i % 3) - 1],
            }}
            transition={{ duration: SHUFFLE_MS / 1000, times: [0, 0.35, 0.55, 1], ease: [0.45, 0, 0.55, 1], delay: (i % 2) * 0.04 + Math.floor(i / 2) * 0.03 }}
          >
            <CardBackFace backId={backId} className="w-[54px] h-[76px] rounded-xl" emblemSize="text-sm" />
          </motion.div>
        );
      })}
      <motion.div
        className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-bold text-[#FFE19A]"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1, 0] }}
        transition={{ duration: SHUFFLE_MS / 1000 }}
      >
        Aralashtirilmoqda…
      </motion.div>
    </div>
  );
};

/** Ikki tomonlama ag'dariladigan karta (kozir ochilishi) */
export const FlipCard: React.FC<{ back: React.ReactNode; front: React.ReactNode; delay?: number }> = ({ back, front, delay = 0 }) => (
  <motion.div
    className="relative"
    style={{ transformStyle: 'preserve-3d' }}
    initial={{ rotateY: 180, scale: 0.7 }}
    animate={{ rotateY: 0, scale: 1 }}
    transition={{ duration: 0.65, ease: EASE_PLAY, delay }}
  >
    <div style={{ backfaceVisibility: 'hidden' }}>{front}</div>
    <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
      {back}
    </div>
  </motion.div>
);

/** Avatar atrofidagi navbat taymeri: yashil → oltin → qizil */
export const TurnRing: React.FC<{ frac: number; size: number; active: boolean }> = ({ frac, size, active }) => {
  if (!active) return null;
  const r = size / 2 + 3;
  const c = 2 * Math.PI * r;
  const color = frac > 0.5 ? '#00C987' : frac > 0.2 ? '#F5C45E' : '#FF5268';
  return (
    <svg className="absolute pointer-events-none" style={{ left: -6, top: -6, width: size + 12, height: size + 12 }} viewBox={`0 0 ${size + 12} ${size + 12}`}>
      <circle cx={(size + 12) / 2} cy={(size + 12) / 2} r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={3} />
      <circle
        cx={(size + 12) / 2}
        cy={(size + 12) / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - frac)}
        transform={`rotate(-90 ${(size + 12) / 2} ${(size + 12) / 2})`}
        style={{ transition: 'stroke-dashoffset 250ms linear, stroke 300ms', filter: `drop-shadow(0 0 4px ${color})` }}
      />
    </svg>
  );
};

/** Gapirayotgan o'yinchi atrofidagi pulsatsiya halqasi (ovozli chat) */
export const SpeakingRing: React.FC<{ size: number; on: boolean }> = ({ size, on }) =>
  on ? (
    <motion.span
      className="absolute rounded-full border-2 border-[#00C987] pointer-events-none"
      style={{ left: -5, top: -5, width: size + 10, height: size + 10 }}
      animate={{ scale: [1, 1.18, 1], opacity: [0.9, 0.35, 0.9] }}
      transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
    />
  ) : null;
