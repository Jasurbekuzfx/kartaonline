import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Check, ShoppingBag, X } from 'lucide-react';
import { api, useMe } from '../../utils/api';
import { CARD_BACKS, TABLE_CLOTHS, STICKERS, STICKER_PACKS, STICKER_CHARS, STICKER_EMOS, type StickerEmo } from '../../shared/economy';
import { CardBackFace } from '../CardBackFace';
import { StickerArt } from '../StickerArt';
import { CoinDot, CoinPill, formatCoins } from './CoinPill';
import { CoinBurst, FlashBanner, ScreenHeader, SegTabs, itemVariants, listVariants, tapSpring, useFlash } from './common';

type Tab = 'back' | 'table' | 'sticker';
const TABS: { id: Tab; label: string }[] = [
  { id: 'back', label: 'Karta orqasi' },
  { id: 'table', label: 'Stol matosi' },
  { id: 'sticker', label: 'Stikerlar' },
];

const shopImg = (img: string) => img.replace(/\.webp$/, '-shop.webp');

const Price: React.FC<{ price: number }> = ({ price }) =>
  price === 0 ? (
    <span className="text-[11px] font-extrabold text-[#00C987]">Bepul</span>
  ) : (
    <span className="flex items-center gap-1 text-[12px] font-extrabold text-[#F5C45E] tabular-nums"><CoinDot size={13} />{formatCoins(price)}</span>
  );

export const ShopView: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const { me, setMe } = useMe();
  const reduce = useReducedMotion();
  const [tab, setTab] = useState<Tab>('back');
  const [pending, setPending] = useState<string | null>(null);
  const [bought, setBought] = useState<string | null>(null);
  const [emo, setEmo] = useState<StickerEmo>('salom');
  const [sheet, setSheet] = useState<string | null>(null); // char id
  const { flash, show } = useFlash();

  const run = async (id: string, kind: 'buy' | 'equip') => {
    if (pending) return;
    setPending(id);
    const r = kind === 'buy' ? await api.buy(id) : await api.equip(id);
    setPending(null);
    if (r.me) setMe(r.me);
    if (r.ok === false || r.error) show(r.error ?? 'Xatolik yuz berdi');
    else if (kind === 'buy') {
      show('Xarid qilindi!', 'ok');
      setBought(id);
      setTimeout(() => setBought((b) => (b === id ? null : b)), 1400);
    }
  };

  const owned = (id: string, price: number) => price === 0 || !!me?.inventory.includes(id);

  const Btn: React.FC<{ id: string; price: number; equipped?: boolean; equippable?: boolean; small?: boolean }> = ({ id, price, equipped, equippable = true, small }) => {
    const has = owned(id, price);
    const busy = pending === id;
    const cls = `w-full ${small ? 'py-1.5 text-xs' : 'py-2.5 text-[13px]'}`;
    const tapProps = { whileTap: { scale: 0.96 }, transition: tapSpring };
    if (!has) {
      const poor = (me?.coins ?? 0) < price;
      return (
        <motion.button {...tapProps} disabled={poor || !!pending} onClick={(e) => { e.stopPropagation(); void run(id, 'buy'); }} className={`kc-btn-gold ${cls}`} style={poor ? { opacity: 0.55 } : undefined}>
          {busy ? '...' : poor ? 'Tanga yetmaydi' : 'Sotib olish'}
        </motion.button>
      );
    }
    if (!equippable) return <div className={`${cls} rounded-[14px] text-center font-bold text-[#00C987] bg-[#00C987]/10 border border-[#00C987]/40 flex items-center justify-center gap-1`}><Check size={14} strokeWidth={4} />Sizda bor</div>;
    if (equipped) return <button disabled className={`kc-btn-green ${cls}`}>Tanlangan</button>;
    return <motion.button {...tapProps} disabled={!!pending} onClick={(e) => { e.stopPropagation(); void run(id, 'equip'); }} className={`kc-btn-ghost ${cls}`}>{busy ? '...' : 'Tanlash'}</motion.button>;
  };

  const itemCard = (id: string, name: string, price: number, equipped: boolean, preview: React.ReactNode) => (
    <motion.div
      key={id}
      variants={itemVariants}
      whileHover={{ y: -4 }}
      transition={tapSpring}
      className={`${equipped ? 'kc-card-glow' : 'kc-card'} relative p-2 flex flex-col gap-1.5`}
    >
      {bought === id && <CoinBurst />}
      {equipped && (
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={tapSpring} className="absolute top-1.5 right-1.5 z-10 w-5 h-5 rounded-full bg-[#00C987] flex items-center justify-center">
          <Check size={12} color="#04140E" strokeWidth={4} />
        </motion.span>
      )}
      <motion.div
        className="flex justify-center py-1"
        animate={bought === id && !reduce ? { rotateY: [0, 360], scale: [1, 1.12, 1] } : { rotateY: 0, scale: 1 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        style={{ perspective: 600 }}
      >
        {preview}
      </motion.div>
      <div className="text-xs font-bold text-[#F5F7FA] text-center truncate">{name}</div>
      <div className="flex justify-center"><Price price={price} /></div>
      <Btn id={id} price={price} equipped={equipped} small />
    </motion.div>
  );

  const sheetChar = STICKER_CHARS.find((c) => c.id === sheet) ?? null;
  const emoPacks = STICKER_PACKS.filter((p) => !p.id.startsWith('char_'));

  return (
    <div className="relative h-full w-full flex flex-col">
      <FlashBanner flash={flash} />
      <ScreenHeader
        title="Do‘kon"
        subtitle="O‘yin ko‘rinishingizni bezang!"
        onBack={onBack}
        icon={<span className="w-10 h-10 rounded-xl bg-[#F5C45E]/10 border border-[#F5C45E]/40 flex items-center justify-center"><ShoppingBag size={20} color="#F5C45E" /></span>}
        right={<CoinPill />}
      />
      <div className="px-4 pt-3 pb-3">
        <SegTabs id="shop" tabs={TABS} value={tab} onChange={setTab} />
      </div>
      <div className="flex-1 overflow-y-auto kc-scroll px-4 pb-6">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.18 }}>
            {tab === 'back' && (
              <motion.div variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-3 gap-3">
                {CARD_BACKS.map((b) =>
                  itemCard(b.id, b.name, b.price, me?.equipped.back === b.id,
                    b.img ? (
                      <div className="w-full aspect-[2/3] rounded-lg overflow-hidden border border-[#293743] shadow-md" style={{ background: `#111 url(${shopImg(b.img)}) center/cover no-repeat` }} />
                    ) : (
                      <CardBackFace backId={b.id} className="w-full aspect-[2/3] rounded-lg" emblemSize="text-2xl" />
                    )),
                )}
              </motion.div>
            )}
            {tab === 'table' && (
              <motion.div variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-3 gap-3">
                {TABLE_CLOTHS.map((c) =>
                  itemCard(c.id, c.name, c.price, me?.equipped.table === c.id,
                    <div className="w-full aspect-[4/5] rounded-[50%] shadow-lg" style={{ padding: 5, background: c.rim }}>
                      <div className="w-full h-full rounded-[50%]" style={{ background: c.felt, boxShadow: 'inset 0 4px 14px rgba(0,0,0,.55)' }} />
                    </div>),
                )}
              </motion.div>
            )}
            {tab === 'sticker' && (
              <div className="flex flex-col gap-4">
                <div>
                  <div className="text-xs font-bold text-[#98A6B3] mb-2">Ifodalar bo‘yicha ko‘rish</div>
                  <div className="flex flex-wrap gap-2">
                    {STICKER_EMOS.map((e) => (
                      <motion.button key={e.id} whileTap={{ scale: 0.94 }} transition={tapSpring} onClick={() => setEmo(e.id)}
                        className={`${emo === e.id ? 'kc-chip-active' : 'kc-chip'} px-3.5 py-1.5 text-xs`}>{e.name}</motion.button>
                    ))}
                  </div>
                </div>
                <div className="kc-card flex items-center gap-3 p-3" style={{ borderColor: '#00C98766' }}>
                  <span className="w-10 h-10 rounded-full bg-[#00C987]/15 flex items-center justify-center text-xl">{STICKER_EMOS.find((e) => e.id === emo)?.emoji}</span>
                  <div className="min-w-0">
                    <div className="font-head font-extrabold text-sm text-[#F5F7FA]">“{STICKER_EMOS.find((e) => e.id === emo)?.name}” stikeri</div>
                    <div className="text-[11px] text-[#98A6B3]">Har bir to‘plamda 8 ta animatsiyali stiker mavjud</div>
                  </div>
                </div>
                <motion.div variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-2 gap-3">
                  {STICKER_CHARS.map((c) => {
                    const has = owned(c.pack, c.price);
                    const st = STICKERS.find((s) => s.char === c.id && s.emo === emo)!;
                    return (
                      <motion.div key={c.id} variants={itemVariants} whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }} transition={tapSpring}
                        onClick={() => setSheet(c.id)}
                        className={`${has ? 'kc-card-glow' : 'kc-card'} relative p-2.5 flex flex-col gap-2 cursor-pointer`}>
                        {bought === c.pack && <CoinBurst />}
                        <span className="absolute top-3.5 left-3.5 z-10 text-[10px] font-extrabold rounded-full px-2 py-0.5" style={has ? { background: '#00C98733', color: '#39E6AB', border: '1px solid #00C98788' } : { background: '#F5C45E', color: '#1A1204' }}>
                          {has ? 'Ochilgan' : c.price === 0 ? 'Bepul' : 'Yangi'}
                        </span>
                        <div className="rounded-xl bg-[#0D151D] border border-[#293743] h-[150px] flex items-center justify-center">
                          <StickerArt key={`${c.id}-${emo}`} sticker={st} size={124} loop fx />
                        </div>
                        <div>
                          <div className="font-head font-extrabold text-sm text-[#F5F7FA] truncate">{c.name}</div>
                          <div className="text-[11px] text-[#98A6B3] truncate">{c.desc}</div>
                          <div className="mt-1"><Price price={c.price} /></div>
                        </div>
                        <Btn id={c.pack} price={c.price} equippable={false} />
                      </motion.div>
                    );
                  })}
                </motion.div>

                <div>
                  <div className="font-head font-extrabold text-[#F5F7FA] mb-2">Emoji to‘plamlari</div>
                  <motion.div variants={listVariants} initial="hidden" animate="show" className="flex flex-col gap-2">
                    {emoPacks.map((p) => (
                      <motion.div key={p.id} variants={itemVariants} className="kc-card p-3 flex items-center gap-3 relative">
                        {bought === p.id && <CoinBurst n={10} />}
                        <div className="flex-1 min-w-0">
                          <div className="font-head font-extrabold text-sm text-[#F5F7FA]">{p.name}</div>
                          <div className="flex gap-1.5 text-xl mt-1">{STICKERS.filter((s) => s.pack === p.id).map((s) => <span key={s.id}>{s.emoji}</span>)}</div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 w-[110px]">
                          <Price price={p.price} />
                          <Btn id={p.id} price={p.price} equippable={false} small />
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {sheetChar && (
          <motion.div key="sheet" className="absolute inset-0 z-40 flex items-end bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(null)}>
            <motion.div
              className="w-full max-h-[88%] overflow-y-auto kc-scroll rounded-t-3xl bg-[#0D151D] border-t border-[#293743] p-4 pb-6 flex flex-col gap-3"
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="font-head text-xl font-extrabold text-[#F5F7FA]">{sheetChar.name}</div>
                  <div className="text-xs text-[#98A6B3]">{sheetChar.desc}</div>
                </div>
                <motion.button whileTap={{ scale: 0.9 }} onClick={() => setSheet(null)} className="w-9 h-9 rounded-full kc-btn-ghost flex items-center justify-center" aria-label="Yopish"><X size={16} /></motion.button>
              </div>
              <motion.div variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-4 gap-2">
                {STICKER_EMOS.map((e) => {
                  const st = STICKERS.find((s) => s.char === sheetChar.id && s.emo === e.id)!;
                  return (
                    <motion.div key={e.id} variants={itemVariants} className="rounded-xl bg-[#17232D] border border-[#293743] p-1.5 flex flex-col items-center gap-1">
                      <StickerArt sticker={st} size={68} loop fx />
                      <span className="text-[10px] font-bold text-[#98A6B3]">{e.name}</span>
                    </motion.div>
                  );
                })}
              </motion.div>
              <div className="flex items-center justify-between gap-3">
                <Price price={sheetChar.price} />
                <div className="w-44"><Btn id={sheetChar.pack} price={sheetChar.price} equippable={false} /></div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
