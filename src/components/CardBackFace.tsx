import React from 'react';
import { CARD_BACKS } from '../shared/economy';

/** Karta orqa tomoni (do'kondagi dizayn bo'yicha). O'lchamni className beradi. */
export const CardBackFace: React.FC<{ backId?: string; className?: string; emblemSize?: string }> = ({
  backId = 'back_klassik',
  className = 'w-12 h-16 rounded-lg',
  emblemSize = 'text-lg',
}) => {
  const b = CARD_BACKS.find((x) => x.id === backId) ?? CARD_BACKS[0];
  if (b.img) {
    return (
      <div
        className={`${/\babsolute\b/.test(className) ? '' : 'relative '}overflow-hidden shadow-md kc-shine ${className}`}
        style={{ background: `#111 url(${b.img}) center/cover no-repeat`, border: `1.5px solid ${b.border}99` }}
      />
    );
  }
  return (
    <div
      className={`${/\babsolute\b/.test(className) ? "" : "relative "}overflow-hidden shadow-md ${className}`}
      style={{ background: b.bg, border: `2px solid ${b.border}` }}
    >
      <div className="absolute inset-0" style={{ backgroundImage: b.pattern, backgroundSize: b.id === 'back_cyber' ? '8px 8px' : b.id === 'back_galaktika' ? '7px 7px' : b.id === 'back_zumrad' ? '6px 6px' : b.id === 'back_minimal' ? '100% 6px' : undefined }} />
      <div className="absolute inset-[3px] rounded-[inherit] border" style={{ borderColor: `${b.border}66` }} />
      <div className={`absolute inset-0 flex items-center justify-center ${emblemSize}`} style={{ color: b.border, textShadow: '0 1px 3px rgba(0,0,0,.6)' }}>
        {b.emblem}
      </div>
    </div>
  );
};
