// Personajli animatsiyali stiker: bitta personaj rasmi + his-tuyg'uga mos harakat va effekt
import React from 'react';
import { motion, TargetAndTransition } from 'motion/react';
import { Sticker, StickerEmo, stickerImg } from '../shared/economy';

const MOTION: Record<StickerEmo, TargetAndTransition> = {
  salom: { rotate: [0, -10, 8, -10, 6, 0], transition: { duration: 1.1, ease: 'easeInOut' } },
  kulgi: { y: [0, -10, 0, -8, 0, -5, 0], scale: [1, 1.04, 1, 1.03, 1], transition: { duration: 1 } },
  xafa: { y: [0, 6, 6, 0], scaleY: [1, 0.94, 0.94, 1], rotate: [0, -4, -4, 0], transition: { duration: 1.4 } },
  gazab: { x: [0, -7, 7, -6, 6, -3, 3, 0], transition: { duration: 0.7 } },
  galaba: { y: [0, -22, 0, -12, 0], scale: [1, 1.12, 1, 1.06, 1], transition: { duration: 1, ease: 'easeOut' } },
  oylanish: { rotate: [0, 7, 7, 0], x: [0, 4, 4, 0], transition: { duration: 1.6, ease: 'easeInOut' } },
  omad: { rotate: [0, 360], scale: [0.8, 1.1, 1], transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } },
  rahmat: { rotate: [0, 12, 12, 0], y: [0, 5, 5, 0], transition: { duration: 1.3, ease: 'easeInOut' } },
};

/** His-tuyg'u ustidagi kichik effekt (emoji/zarrachalar) */
const Fx: React.FC<{ emo: StickerEmo; big: boolean }> = ({ emo, big }) => {
  const sz = big ? 'text-2xl' : 'text-base';
  const particles: Record<StickerEmo, string[]> = {
    salom: ['👋'], kulgi: ['😂', '😆'], xafa: ['💧'], gazab: ['💢', '😤'], galaba: ['🎉', '✨', '🏆'],
    oylanish: ['💭'], omad: ['🍀', '✨'], rahmat: ['🙏', '💚'],
  };
  return (
    <>
      {particles[emo].map((p, i) => (
        <motion.span
          key={i}
          className={`absolute pointer-events-none ${sz}`}
          style={{ left: `${62 + i * 14}%`, top: `${4 + i * 10}%` }}
          initial={{ opacity: 0, scale: 0.3, y: 10 }}
          animate={{ opacity: [0, 1, 1, 0], scale: [0.3, 1.15, 1, 0.9], y: [10, -6, -14, -22] }}
          transition={{ duration: 1.5, delay: 0.15 + i * 0.18, repeat: Infinity, repeatDelay: 1.2 }}
        >
          {p}
        </motion.span>
      ))}
    </>
  );
};

interface Props {
  sticker: Sticker;
  /** px */
  size?: number;
  /** Harakatni takrorlash (do'kon/panelda hover yoki doim) */
  loop?: boolean;
  /** Effekt emojilarini ko'rsatish */
  fx?: boolean;
  className?: string;
}

export const StickerArt: React.FC<Props> = ({ sticker, size = 64, loop = false, fx = false, className = '' }) => {
  if (!sticker.char || !sticker.emo) {
    return (
      <span className={`inline-flex items-center justify-center ${className}`} style={{ width: size, height: size, fontSize: size * 0.6 }}>
        {sticker.emoji}
      </span>
    );
  }
  const m = MOTION[sticker.emo];
  const anim: TargetAndTransition = loop
    ? { ...m, transition: { ...(m.transition as object), repeat: Infinity, repeatDelay: 0.8 } }
    : m;
  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }}>
      <motion.img
        src={stickerImg(sticker.char)}
        alt={sticker.text}
        draggable={false}
        className={`w-full h-full object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)] ${sticker.emo === 'gazab' ? 'saturate-150 hue-rotate-[-12deg]' : ''} ${sticker.emo === 'xafa' ? 'saturate-50' : ''}`}
        style={{ transformOrigin: '50% 90%' }}
        animate={anim}
      />
      {/* His-tuyg'u belgisi */}
      <span className="absolute -bottom-1 -right-1 rounded-full bg-[#101923] border border-[#293743] shadow" style={{ fontSize: Math.max(11, size * 0.2), padding: size > 80 ? 4 : 2, lineHeight: 1 }}>
        {sticker.emoji}
      </span>
      {fx && <Fx emo={sticker.emo} big={size > 90} />}
    </div>
  );
};
