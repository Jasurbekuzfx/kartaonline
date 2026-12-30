// Tanga ⇄ O'yin puli almashtirish oynasi (ikkalasi ham virtual, haqiqiy pulga chiqarilmaydi)
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, X } from 'lucide-react';
import { api, useMe } from '../../utils/api';
import { CASH_PER_COIN, CASH_PER_COIN_SELL } from '../../shared/economy';
import { CashDot, CoinDot, formatCoins } from './CoinPill';

const PRESETS = [100, 500, 1000, 5000];

export const ExchangeModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { me, setMe } = useMe();
  const [dir, setDir] = useState<'buy' | 'sell'>('buy');
  const [coins, setCoins] = useState(100);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [flash, setFlash] = useState(0);

  const myCoins = me?.coins ?? 0;
  const myCash = me?.cash ?? 0;
  const cash = dir === 'buy' ? coins * CASH_PER_COIN : coins * CASH_PER_COIN_SELL;
  const maxCoins = dir === 'buy' ? myCoins : Math.floor(myCash / CASH_PER_COIN_SELL);
  const ok = coins > 0 && coins <= maxCoins;

  const submit = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.exchange(dir, coins);
      if (!r.ok) setMsg({ ok: false, text: r.error ?? 'Xato' });
      else {
        if (r.me) setMe(r.me);
        setMsg({ ok: true, text: dir === 'buy' ? `+${formatCoins(cash)} pul` : `+${formatCoins(coins)} tanga` });
        setFlash((x) => x + 1);
      }
    } catch {
      setMsg({ ok: false, text: 'Aloqa yo‘q' });
    }
    setBusy(false);
  };

  const Row: React.FC<{ kind: 'coin' | 'cash'; amount: number; label: string; balance: number }> = ({ kind, amount, label, balance }) => (
    <div className="rounded-2xl bg-[#0D151D] border border-[#293743] px-3.5 py-3">
      <div className="flex items-center justify-between text-[11px] text-[#98A6B3] font-semibold">
        <span>{label}</span>
        <span>Balans: {formatCoins(balance)}</span>
      </div>
      <div className="flex items-center gap-2 mt-1">
        {kind === 'coin' ? <CoinDot size={22} /> : <CashDot size={20} />}
        <span className={`font-head text-2xl font-extrabold tabular-nums ${kind === 'coin' ? 'text-[#F5C45E]' : 'text-[#39E6AB]'}`}>{formatCoins(amount)}</span>
        <span className="text-[12px] text-[#98A6B3] font-bold">{kind === 'coin' ? 'tanga' : 'pul'}</span>
      </div>
    </div>
  );

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[380px] rounded-[22px] bg-[#17232D] border border-[#293743] p-4 space-y-3 shadow-2xl text-[#F5F7FA]"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-head text-xl font-extrabold">Almashtirish</h2>
            <p className="text-[11px] text-[#98A6B3]">Stollarda o‘yin puli tikiladi</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Yopish" className="w-9 h-9 rounded-full kc-btn-ghost flex items-center justify-center cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative grid grid-cols-2 p-1 rounded-xl bg-[#0D151D] border border-[#293743]">
          {(['buy', 'sell'] as const).map((d) => (
            <button key={d} type="button" onClick={() => { setDir(d); setMsg(null); }} className={`relative h-9 text-[12px] font-bold cursor-pointer ${dir === d ? 'text-[#04140E]' : 'text-[#98A6B3]'}`}>
              {dir === d && <motion.span layoutId="ex-tab" className="absolute inset-0 rounded-lg bg-[#00C987]" />}
              <span className="relative">{d === 'buy' ? 'Tanga → Pul' : 'Pul → Tanga'}</span>
            </button>
          ))}
        </div>

        <div className="relative space-y-2">
          {dir === 'buy' ? (
            <>
              <Row kind="coin" amount={coins} label="Berasiz" balance={myCoins} />
              <Row kind="cash" amount={cash} label="Olasiz" balance={myCash} />
            </>
          ) : (
            <>
              <Row kind="cash" amount={cash} label="Berasiz" balance={myCash} />
              <Row kind="coin" amount={coins} label="Olasiz" balance={myCoins} />
            </>
          )}
          <motion.div
            key={dir}
            initial={{ rotate: -180 }}
            animate={{ rotate: 0 }}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#20313D] border border-[#293743] flex items-center justify-center"
          >
            <ArrowDown className="w-4 h-4 text-[#F5C45E]" />
          </motion.div>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {PRESETS.map((p) => (
            <button key={p} type="button" onClick={() => setCoins(p)} className={`h-9 text-[12px] cursor-pointer ${coins === p ? 'kc-chip-active' : 'kc-chip'} !rounded-xl`}>
              {formatCoins(p)}
            </button>
          ))}
        </div>
        <input
          type="number"
          min={1}
          value={coins || ''}
          onChange={(e) => setCoins(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
          aria-label="Tanga miqdori"
          className="w-full h-10 px-3 kc-input text-sm"
          placeholder="Tanga miqdori"
        />
        <p className="text-[11px] text-[#98A6B3]">
          Kurs: 1 tanga = {CASH_PER_COIN} pul · {CASH_PER_COIN_SELL} pul = 1 tanga. Ikkalasi ham virtual, haqiqiy pulga almashtirilmaydi.
        </p>

        <AnimatePresence mode="wait">
          {msg && (
            <motion.div key={flash + msg.text} initial={{ opacity: 0, y: 6, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} className={`text-center text-[13px] font-extrabold ${msg.ok ? 'text-[#39E6AB]' : 'text-[#FF8A99]'}`}>
              {msg.text}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button type="button" whileTap={{ scale: 0.96 }} disabled={!ok || busy} onClick={() => void submit()} className="w-full h-12 kc-btn-green text-[15px] cursor-pointer disabled:opacity-40">
          {ok ? 'Almashtirish' : dir === 'buy' ? 'Tangangiz yetarli emas' : 'Pulingiz yetarli emas'}
        </motion.button>
      </motion.div>
    </div>,
    document.body
  );
};
