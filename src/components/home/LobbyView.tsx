// Online lobby: tanlangan o'yinning ochiq xonalari, stavka filtrlari, xona yaratish, do'st kodi bilan kirish
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Plus, Shuffle, UserPlus, Users, X, Copy, Check } from 'lucide-react';
import { GAMES, GameId } from '../../games/types';
import { multiplayerClient, PublicRoomInfo } from '../../utils/socketClient';
import { QUICK_STAKE, STAKES, STAKE_NAMES } from '../../shared/economy';
import { useMe } from '../../utils/api';
import { CashPill, CashDot, formatCoins } from '../screens/CoinPill';
import { GameIcon } from './HomeViews';

export interface LobbyRoom {
  id: string; // "Xona #" siz kalit
  name: string;
  game: GameId;
  maxPlayers: 2 | 3 | 4;
  stake: number;
  isPairMode: boolean;
}

interface Props {
  game: GameId;
  inviteCode: string;
  onBack: () => void;
  onJoin: (room: LobbyRoom) => void;
  onOpenShop: () => void;
}

export const LobbyView: React.FC<Props> = ({ game, inviteCode, onBack, onJoin, onOpenShop }) => {
  const { me } = useMe();
  const [rooms, setRooms] = useState<PublicRoomInfo[] | null>(null);
  const [filter, setFilter] = useState<number | 'all'>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [showFriend, setShowFriend] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => multiplayerClient.subscribeRooms(setRooms), []);
  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 3000);
    return () => clearTimeout(t);
  }, [error]);

  const list = useMemo(
    () => (rooms ?? []).filter((r) => r.game === game && (filter === 'all' || r.stake === filter)),
    [rooms, game, filter]
  );

  const tryJoin = (room: LobbyRoom) => {
    if (room.stake > 0 && (me?.cash ?? 0) < room.stake) return setError('Bu stol uchun pulingiz yetarli emas');
    onJoin(room);
  };

  const quick = () => {
    const stake = filter === 'all' ? QUICK_STAKE : filter;
    const open = list.find((r) => r.freeSeats > 0 && r.stake === stake);
    if (open) return tryJoin(toLobby(open));
    tryJoin({ id: `TEZKOR-${game.toUpperCase()}-${stake}`, name: `Tezkor ${GAMES[game].name}`, game, maxPlayers: GAMES[game].defaultCount, stake, isPairMode: game === 'kozel' });
  };

  return (
    <div className="relative h-full flex flex-col px-4 pt-4 pb-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} aria-label="Orqaga" className="w-10 h-10 rounded-full kc-btn-ghost flex items-center justify-center cursor-pointer">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <CashPill />
      </div>
      <div className="flex items-center gap-3 mt-3">
        <div className="w-14 rounded-xl bg-[#17232D] border border-[#293743] py-1 flex justify-center">
          <GameIcon game={game} className="w-12 h-12" />
        </div>
        <div>
          <h1 className="font-head text-2xl font-extrabold text-[#F5F7FA]">{GAMES[game].name}</h1>
          <p className="text-[12px] text-[#98A6B3]">Xonalar ({list.length} ta)</p>
        </div>
      </div>

      {/* Stavka filtri */}
      <div className="flex gap-1.5 mt-3 overflow-x-auto kc-scroll">
        {(['all', ...STAKES.filter((s) => s > 0)] as const).map((s) => (
          <button key={s} type="button" onClick={() => setFilter(s)} className={`shrink-0 px-3.5 h-8 text-[12px] cursor-pointer ${filter === s ? 'kc-chip-active' : 'kc-chip'}`}>
            {s === 'all' ? 'Barchasi' : formatCoins(s)}
          </button>
        ))}
      </div>

      {error && <div className="mt-2 px-3 py-2 rounded-xl bg-[#FF5268]/15 border border-[#FF5268]/50 text-[#FF8A99] text-xs font-bold">{error}</div>}

      {/* Xonalar */}
      <div className="flex-1 overflow-y-auto kc-scroll mt-3 space-y-2">
        {rooms === null && <p className="text-center text-[#98A6B3] text-sm py-10">Xonalar yuklanmoqda…</p>}
        {rooms !== null && list.length === 0 && (
          <div className="kc-card p-6 text-center">
            <div className="text-3xl mb-1">🃏</div>
            <p className="font-bold text-[#F5F7FA] text-sm">Hozircha ochiq xonalar yo‘q</p>
            <p className="text-[12px] text-[#98A6B3] mt-1">Xona yarating yoki “Tasodifiy o‘yin”ni bosing — boshqalar sizni shu yerda ko‘radi.</p>
          </div>
        )}
        {list.map((r) => {
          const can = r.freeSeats > 0;
          return (
            <div key={r.roomId} className="kc-card px-3 py-2.5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#0E5A40] to-[#073426] border border-[#00C987]/40 flex items-center justify-center text-lg">🃏</div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-[14px] text-[#F5F7FA] truncate">
                  {r.name} <span className="text-[#98A6B3] font-semibold text-[12px]">#{r.roomId.replace(/^Xona #/, '').slice(0, 10)}</span>
                </div>
                <div className="flex items-center gap-3 text-[12px] text-[#98A6B3] font-semibold mt-0.5">
                  <span className="inline-flex items-center gap-1 text-[#F5C45E]">
                    <CashDot size={12} /> {r.stake ? formatCoins(r.stake) : 'Bepul'}
                  </span>
                  <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" />{r.humans}/{r.playerCount}</span>
                  <span className={r.started ? 'text-[#F5C45E]' : 'text-[#00C987]'}>{r.started ? 'O‘yinda' : 'Kutilmoqda'}</span>
                </div>
              </div>
              <button
                type="button"
                disabled={!can}
                onClick={() => tryJoin(toLobby(r))}
                className={`px-4 h-9 text-[13px] shrink-0 cursor-pointer ${can ? 'kc-btn-green' : 'kc-btn-ghost opacity-50 cursor-not-allowed'}`}
              >
                {can ? 'Kirish' : 'To‘la'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Pastki tugmalar */}
      <div className="pt-3 space-y-2">
        <button type="button" onClick={() => setShowCreate(true)} className="w-full h-12 kc-btn-gold flex items-center justify-center gap-2 text-[15px] cursor-pointer">
          <Plus className="w-5 h-5" /> Xona yaratish
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={quick} className="h-11 kc-btn-ghost flex items-center justify-center gap-2 text-[13px] cursor-pointer">
            <Shuffle className="w-4 h-4 text-[#00C987]" /> Tasodifiy o‘yin
          </button>
          <button type="button" onClick={() => setShowFriend(true)} className="h-11 kc-btn-ghost flex items-center justify-center gap-2 text-[13px] cursor-pointer">
            <UserPlus className="w-4 h-4 text-[#4C9BFF]" /> Do‘st bilan o‘ynash
          </button>
        </div>
      </div>

      {showCreate && (
        <CreateRoomModal
          game={game}
          inviteCode={inviteCode}
          coins={me?.cash ?? 0}
          onClose={() => setShowCreate(false)}
          onCreate={(room) => {
            setShowCreate(false);
            tryJoin(room);
          }}
        />
      )}
      {showFriend && (
        <FriendCodeModal
          game={game}
          inviteCode={inviteCode}
          onClose={() => setShowFriend(false)}
          onJoin={(room) => {
            setShowFriend(false);
            tryJoin(room);
          }}
        />
      )}
    </div>
  );
};

function toLobby(r: PublicRoomInfo): LobbyRoom {
  return { id: r.roomId.replace(/^Xona #/, ''), name: r.name, game: r.game, maxPlayers: r.playerCount, stake: r.stake ?? 0, isPairMode: r.isPairMode };
}

const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
  <div className="absolute inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
    <div className="w-full kc-card p-4 space-y-3 border-[#F5C45E]/40" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between">
        <h3 className="font-head text-lg font-extrabold text-[#F5F7FA]">{title}</h3>
        <button type="button" onClick={onClose} aria-label="Yopish" className="w-8 h-8 rounded-full kc-btn-ghost flex items-center justify-center cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

const CreateRoomModal: React.FC<{ game: GameId; inviteCode: string; coins: number; onClose: () => void; onCreate: (r: LobbyRoom) => void }> = ({ game, inviteCode, coins, onClose, onCreate }) => {
  const [name, setName] = useState('Mening xonam');
  const [count, setCount] = useState<2 | 3 | 4>(GAMES[game].defaultCount);
  const [stake, setStake] = useState<number>(coins >= QUICK_STAKE ? QUICK_STAKE : 0);
  const [pair, setPair] = useState(false);
  return (
    <Modal title="Xona yaratish" onClose={onClose}>
      <label className="block text-[12px] text-[#98A6B3] font-semibold">Xona nomi</label>
      <input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} className="w-full h-11 px-3 kc-input text-sm" />
      <label className="block text-[12px] text-[#98A6B3] font-semibold">O‘yinchilar soni</label>
      <div className="grid grid-cols-3 gap-2">
        {GAMES[game].counts.map((c) => (
          <button key={c} type="button" onClick={() => setCount(c)} className={`h-10 text-sm cursor-pointer ${count === c ? 'kc-chip-active' : 'kc-chip'}`}>
            {c} kishi
          </button>
        ))}
      </div>
      {game === 'burkozel' && count === 4 && (
        <button type="button" onClick={() => setPair(!pair)} className={`w-full h-10 text-sm cursor-pointer ${pair ? 'kc-chip-active' : 'kc-chip'}`}>
          Juftlik (2x2): {pair ? 'yoqilgan' : 'o‘chiq'}
        </button>
      )}
      <label className="block text-[12px] text-[#98A6B3] font-semibold">Stavka</label>
      <div className="grid grid-cols-5 gap-1.5">
        {STAKES.map((s) => (
          <button key={s} type="button" disabled={s > coins} onClick={() => setStake(s)} className={`h-12 text-[11px] leading-tight cursor-pointer disabled:opacity-40 ${stake === s ? 'kc-chip-active' : 'kc-chip'} !rounded-xl`}>
            <div className="font-extrabold">{s ? formatCoins(s) : '0'}</div>
            <div className="text-[9px] opacity-80">{STAKE_NAMES[s]}</div>
          </button>
        ))}
      </div>
      <p className="text-[11px] text-[#98A6B3]">G‘olib bankni oladi (5% komissiya). Kod: <span className="text-[#F5C45E] font-bold">{inviteCode}</span></p>
      <button
        type="button"
        onClick={() => onCreate({ id: inviteCode, name: name.trim() || 'Mening xonam', game, maxPlayers: count, stake, isPairMode: game === 'kozel' || (game === 'burkozel' && pair && count === 4) })}
        className="w-full h-12 kc-btn-green text-[15px] cursor-pointer"
      >
        Xonani ochish
      </button>
    </Modal>
  );
};

const FriendCodeModal: React.FC<{ game: GameId; inviteCode: string; onClose: () => void; onJoin: (r: LobbyRoom) => void }> = ({ game, inviteCode, onClose, onJoin }) => {
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  return (
    <Modal title="Do‘st bilan o‘ynash" onClose={onClose}>
      <div className="kc-card-glow p-3 flex items-center justify-between">
        <div>
          <div className="text-[11px] text-[#98A6B3] font-semibold">Sizning xona kodingiz</div>
          <div className="font-head text-2xl font-black text-[#F5C45E] tracking-widest">{inviteCode}</div>
        </div>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(inviteCode).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
          className="px-3 h-9 kc-btn-ghost text-xs flex items-center gap-1.5 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4 text-[#00C987]" /> : <Copy className="w-4 h-4" />} {copied ? 'Nusxalandi' : 'Nusxalash'}
        </button>
      </div>
      <p className="text-[12px] text-[#98A6B3]">Kodni do‘stingizga yuboring yoki uning kodini kiriting. Do‘stlar bo‘limidan to‘g‘ridan-to‘g‘ri taklif ham qilishingiz mumkin.</p>
      <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Do‘st xona kodi" maxLength={12} className="w-full h-11 px-3 kc-input text-sm tracking-widest" />
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => onJoin({ id: inviteCode, name: 'Do‘stlar xonasi', game, maxPlayers: GAMES[game].defaultCount, stake: 0, isPairMode: game === 'kozel' })} className="h-11 kc-btn-ghost text-[13px] cursor-pointer">
          O‘z xonamni ochish
        </button>
        <button type="button" disabled={code.trim().length < 4} onClick={() => onJoin({ id: code.trim(), name: `Do‘st xonasi`, game, maxPlayers: GAMES[game].defaultCount, stake: 0, isPairMode: game === 'kozel' })} className="h-11 kc-btn-green text-[13px] cursor-pointer">
          Kirish
        </button>
      </div>
    </Modal>
  );
};
