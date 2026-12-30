import React, { useRef } from 'react';
import { motion } from 'motion/react';
import {
  ChevronLeft,
  Volume2,
  VolumeX,
  User,
  Sparkles,
  Camera,
  Trash2,
} from 'lucide-react';
import { AvatarIllustration } from './AvatarIllustration';
import { processProfileImageFile } from '../utils/imageUpload';
import { itemVariants, listVariants, tapSpring } from './screens/common';

const Toggle: React.FC<{ on: boolean; onClick: () => void; label: string }> = ({ on, onClick, label }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onClick}
    className="relative w-12 h-7 rounded-full shrink-0 transition-colors" style={{ background: on ? '#00C987' : '#293743' }}>
    <motion.span className="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow" animate={{ x: on ? 20 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} />
  </button>
);

interface SettingsViewProps {
  playerName: string;
  playerPhotoUrl: string | null;
  soundEnabled: boolean;
  autoSortHand: boolean;
  onChangePlayerName: (name: string) => void;
  onChangePlayerPhoto: (dataUrl: string | null) => void;
  onToggleSound: () => void;
  onToggleAutoSort: () => void;
  onBack: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  playerName,
  playerPhotoUrl,
  soundEnabled,
  autoSortHand,
  onChangePlayerName,
  onChangePlayerPhoto,
  onToggleSound,
  onToggleAutoSort,
  onBack,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await processProfileImageFile(file);
      onChangePlayerPhoto(dataUrl);
    } catch {}
    e.target.value = '';
  };

  return (
    <div className="flex flex-col h-full w-full select-none bg-[#080D13]">
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />

      <div className="flex items-center gap-3 px-4 pt-4 pb-3 border-b border-[#293743]/70">
        <motion.button whileTap={{ scale: 0.92 }} transition={tapSpring} type="button" onClick={onBack} className="w-10 h-10 rounded-xl bg-[#101923] border border-[#293743] flex items-center justify-center text-[#F5F7FA]" aria-label="Orqaga">
          <ChevronLeft className="w-5 h-5" />
        </motion.button>
        <h1 className="font-head text-xl font-extrabold text-[#F5F7FA]">Sozlamalar</h1>
      </div>

      <motion.div variants={listVariants} initial="hidden" animate="show" className="flex-1 px-4 py-4 flex flex-col gap-3 overflow-y-auto kc-scroll">
        <motion.div variants={itemVariants} className="kc-card p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-[3px] rounded-full shrink-0" style={{ background: 'linear-gradient(180deg,#19E39F,#087A55)' }}>
              <AvatarIllustration id="javohir" customPhotoUrl={playerPhotoUrl} className="w-14 h-14 border-2 border-[#080D13]" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#F5F7FA]">Profil rasmi</div>
              <div className="text-[11px] text-[#98A6B3]">Barcha o‘yinchilarga ko‘rinadi</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <motion.button whileTap={{ scale: 0.95 }} type="button" onClick={() => fileInputRef.current?.click()} className="kc-btn-gold px-3 py-2 text-xs flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5" /><span>Rasm</span>
            </motion.button>
            {playerPhotoUrl && (
              <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => onChangePlayerPhoto(null)} title="Rasmni o‘chirish" className="w-9 h-9 rounded-xl bg-[#FF5268]/15 border border-[#FF5268]/40 flex items-center justify-center text-[#FF5268]">
                <Trash2 className="w-4 h-4" />
              </motion.button>
            )}
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="kc-card p-4 space-y-2">
          <label className="flex items-center gap-2 text-xs font-bold text-[#F5C45E]">
            <User className="w-4 h-4" /><span>O‘yinchi ismi</span>
          </label>
          <input type="text" value={playerName} onChange={(e) => onChangePlayerName(e.target.value)} maxLength={18} placeholder="Ismingizni kiriting" className="kc-input w-full h-11 px-3.5 text-sm font-bold" />
        </motion.div>

        <motion.div variants={itemVariants} className="kc-card p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {soundEnabled ? <Volume2 className="w-5 h-5 text-[#00C987]" /> : <VolumeX className="w-5 h-5 text-[#657583]" />}
            <div>
              <div className="text-sm font-bold text-[#F5F7FA]">Ovoz effektlari</div>
              <div className="text-[11px] text-[#98A6B3]">Karta tashlash va yutuq ovozlari</div>
            </div>
          </div>
          <Toggle on={soundEnabled} onClick={onToggleSound} label="Ovoz effektlari" />
        </motion.div>

        <motion.div variants={itemVariants} className="kc-card p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[#F5C45E]" />
            <div>
              <div className="text-sm font-bold text-[#F5F7FA]">Kartalarni tartiblash</div>
              <div className="text-[11px] text-[#98A6B3]">Kozir va mastlar bo‘yicha avtomatik terish</div>
            </div>
          </div>
          <Toggle on={autoSortHand} onClick={onToggleAutoSort} label="Kartalarni tartiblash" />
        </motion.div>
      </motion.div>

      <div className="px-4 pb-5 pt-2">
        <motion.button whileTap={{ scale: 0.96 }} transition={tapSpring} type="button" onClick={onBack} className="kc-btn-green w-full h-12 text-sm">
          Saqlash va qaytish
        </motion.button>
      </div>
    </div>
  );
};
