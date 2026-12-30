import React from 'react';
import { motion } from 'motion/react';
import { useMe } from '../../utils/api';
import { CountUp } from './common';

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
