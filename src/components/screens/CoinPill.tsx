import React from 'react';
import { motion } from 'motion/react';
import { useMe } from '../../utils/api';
import { CountUp } from './common';
import { ExchangeModal } from './ExchangeModal';

export function formatCoins(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export const CoinDot: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <span
    className="inline-block rounded-full shrink-0"
    style={{
      width: size,
      height: size,
      background: 'radial-gradient(circle at 35% 30%, #FFE9A8, #F5C45E 55%, #B8861F)',
      boxShadow: 'inset 0 0 0 2px rgba(122,84,10,.45), 0 1px 3px rgba(0,0,0,.5)',
    }}
  />
);

export const CoinPill: React.FC<{ onClick?: () => void }> = ({ onClick }) => {
  const { me } = useMe();
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.94 }}
      whileHover={{ scale: 1.03 }}
      transition={{ type: 'spring', stiffness: 500, damping: 22 }}
      className="flex items-center gap-2 rounded-full pl-2 pr-1.5 py-1.5"
      style={{ background: '#101923', border: '1px solid #293743' }}
    >
      <CoinDot />
      <CountUp value={me?.coins ?? 0} duration={0.7} className="font-head font-extrabold text-sm text-[#F5C45E]" />
      <span className="w-5 h-5 rounded-full bg-[#00C987] text-[#04140E] font-black text-sm leading-none flex items-center justify-center">+</span>
    </motion.button>
  );
};

/** O'yin puli belgisi (yashil banknota) */
export const CashDot: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <span
    className="inline-flex items-center justify-center rounded-[5px] shrink-0 font-black text-[#04140E]"
    style={{
      width: size * 1.25,
      height: size * 0.85,
      fontSize: size * 0.55,
      background: 'linear-gradient(135deg, #7DF5C6, #00C987 55%, #087A55)',
      boxShadow: 'inset 0 0 0 1.5px rgba(4,40,28,.45), 0 1px 3px rgba(0,0,0,.5)',
    }}
  >
    $
  </span>
);

/** O'yin puli ko'rsatkichi; bosilganda almashtirish oynasi ochiladi */
export const CashPill: React.FC = () => {
  const { me } = useMe();
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <motion.button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="O‘yin puli — almashtirish"
        whileTap={{ scale: 0.94 }}
        whileHover={{ scale: 1.03 }}
        transition={{ type: 'spring', stiffness: 500, damping: 22 }}
        className="flex items-center gap-1.5 rounded-full pl-2 pr-1.5 py-1.5 cursor-pointer"
        style={{ background: '#101923', border: '1px solid #293743' }}
      >
        <CashDot size={15} />
        <CountUp value={me?.cash ?? 0} duration={0.7} className="font-head font-extrabold text-sm text-[#39E6AB]" />
        <span className="w-5 h-5 rounded-full bg-[#F5C45E] text-[#1A1204] font-black text-[11px] leading-none flex items-center justify-center">⇄</span>
      </motion.button>
      {open && <ExchangeModal onClose={() => setOpen(false)} />}
    </>
  );
};
