import React from 'react';
import { motion } from 'motion/react';
import { Card, SUIT_INFO } from '../rules/burkozelRules';

interface PlayingCardProps {
  card?: Card;
  faceDown?: boolean;
  selected?: boolean;
  disabled?: boolean;
  isTrump?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  layoutId?: string;
  onClick?: () => void;
  className?: string;
}

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  faceDown = false,
  selected = false,
  disabled = false,
  isTrump = false,
  size = 'md',
  layoutId,
  onClick,
  className = '',
}) => {
  const sizeClasses = {
    xs: 'w-8 h-11 rounded-md text-xs',
    sm: 'w-[54px] h-[76px] rounded-xl text-sm',
    md: 'w-[60px] h-[84px] rounded-xl text-sm',
    lg: 'w-[68px] h-[96px] sm:w-[72px] sm:h-[102px] rounded-xl text-base',
  }[size];

  if (faceDown || !card) {
    return (
      <motion.div
        layoutId={layoutId}
        className={`${sizeClasses} relative select-none border-2 border-amber-200/90 shadow-[0_4px_10px_rgba(0,0,0,0.45)] overflow-hidden flex items-center justify-center ${className}`}
        style={{
          background: 'linear-gradient(145deg, #1E3A8A 0%, #172554 55%, #0B1640 100%)',
        }}
      >
        <div
          className="absolute inset-[3px] rounded-[inherit] border border-amber-300/50"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, rgba(251,191,36,0.16) 0 2px, transparent 2px 7px), repeating-linear-gradient(-45deg, rgba(251,191,36,0.16) 0 2px, transparent 2px 7px)',
          }}
        />
        <span className="relative text-amber-300/80 text-[1.1em] drop-shadow">♦</span>
      </motion.div>
    );
  }

  const suitInfo = SUIT_INFO[card.suit];
  const colorClass = suitInfo.isRed ? 'text-[#D61F45]' : 'text-[#0F172A]';
  const isFace = card.rank === 'J' || card.rank === 'Q' || card.rank === 'K';
  const centerSize =
    size === 'lg' ? 'text-[2rem]' : size === 'md' ? 'text-[1.7rem]' : size === 'sm' ? 'text-2xl' : 'text-base';

  return (
    <motion.button
      layoutId={layoutId}
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      whileTap={!disabled ? { scale: 0.95 } : undefined}
      animate={{
        y: selected ? -12 : 0,
        scale: selected ? 1.05 : 1,
      }}
      transition={{
        type: 'spring',
        stiffness: 420,
        damping: 26,
      }}
      className={`${sizeClasses} relative select-none overflow-hidden ${
        selected
          ? 'ring-3 ring-amber-300 shadow-[0_10px_24px_rgba(251,191,36,0.45)] z-30'
          : 'shadow-[0_4px_10px_rgba(0,0,0,0.4)]'
      } ${
        isTrump
          ? 'border-2 border-amber-400'
          : 'border border-slate-300/80'
      } flex flex-col justify-between p-1 ${
        disabled ? 'cursor-default' : 'cursor-pointer'
      } ${className}`}
      style={{
        background: 'linear-gradient(160deg, #FFFFFF 0%, #FBF8F1 60%, #F1EADB 100%)',
      }}
    >
      {/* Yuqori-chap indeks */}
      <div
        className={`flex flex-col items-center leading-none ${colorClass} self-start`}
      >
        <span className="font-black tracking-tighter text-[1.05em]">
          {card.rank}
        </span>
        <span className="text-[0.85em] -mt-px">{suitInfo.symbol}</span>
      </div>

      {/* Markaz */}
      <div className={`absolute inset-0 flex items-center justify-center ${colorClass}`}>
        {isFace ? (
          <div className="w-[58%] h-[56%] rounded-md border border-current/30 bg-current/[0.06] flex flex-col items-center justify-center">
            <span className="font-display font-black text-[1.3em] leading-none">
              {card.rank}
            </span>
            <span className="text-[1em] leading-none mt-0.5">{suitInfo.symbol}</span>
          </div>
        ) : (
          <span className={`${centerSize} ${card.rank === 'A' ? 'scale-125' : ''} drop-shadow-sm`}>
            {suitInfo.symbol}
          </span>
        )}
      </div>

      {/* Pastki-o'ng indeks (teskari) */}
      <div
        className={`flex flex-col items-center leading-none ${colorClass} self-end rotate-180`}
      >
        <span className="font-black tracking-tighter text-[1.05em]">
          {card.rank}
        </span>
        <span className="text-[0.85em] -mt-px">{suitInfo.symbol}</span>
      </div>

      {/* Kozir belgisi */}
      {isTrump && (
        <span
          title="Kozir"
          className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-amber-400 text-[8px] font-black text-amber-950 flex items-center justify-center shadow"
        >
          ★
        </span>
      )}
    </motion.button>
  );
};
