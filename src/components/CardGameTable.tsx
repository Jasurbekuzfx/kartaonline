// Durak, Bura, Kozel va 108 uchun umumiy o'yin stoli.
// Barcha qoidalar serverda: bu komponent faqat holatni chizadi va harakatni yuboradi.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, LayoutGroup, TargetAndTransition } from 'motion/react';
import { ChevronLeft } from 'lucide-react';
import { PlayingCard } from './PlayingCard';
import { CardBackFace } from './CardBackFace';
import { SpeakingRing, DEAL_MS, DEAL_STAGGER_MS, DECK_FROM_HAND, EASE_COLLECT, EASE_DEAL, EASE_PLAY, FlipCard, SEAT_VEC, SHUFFLE_MS, ShuffleAnim, TurnRing } from './table/anim';
import { AvatarIllustration, AvatarId } from './AvatarIllustration';
import { multiplayerClient, TableStateMsg } from '../utils/socketClient';
import { soundFX } from '../utils/sound';
import { Card, Suit, SUIT_INFO } from '../rules/burkozelRules';
import { GAMES, SUITS, TableGameId, CenterView } from '../games/types';
import { TABLE_CLOTHS } from '../shared/economy';
import { useMe } from '../utils/api';
import { StickerControl, RewardStrip, useMatchReward, VoiceControl } from './table/TableSocial';
import { useSpeaking } from '../utils/voice';
import { CoinDot, formatCoins } from './screens/CoinPill';

interface Props {
  roomId: string;
  roomName: string;
  game: TableGameId;
  playerCount: number;
  solo: boolean;
  stake?: number;
  playerName: string;
  playerPhotoUrl: string | null;
  onExit: () => void;
}

type Pos = 'bottom' | 'top' | 'left' | 'right';
const POSITIONS: Record<number, Pos[]> = {
  2: ['bottom', 'top'],
  3: ['bottom', 'left', 'right'],
  4: ['bottom', 'left', 'top', 'right'],
};

const BOT_AVATARS: Record<string, AvatarId> = { Malika: 'malika', Aziz: 'aziz', Sardor: 'sardor' };

export const CardGameTable: React.FC<Props> = ({
  roomId, roomName, game, playerCount, solo, stake = 0, playerName, playerPhotoUrl, onExit,
}) => {
  const [msg, setMsg] = useState<TableStateMsg | null>(null);
  const { me: profile } = useMe();
  const cloth = TABLE_CLOTHS.find((c) => c.id === profile?.equipped.table) ?? TABLE_CLOTHS[0];
  const [reward, clearReward] = useMatchReward();
  const speaking = useSpeaking();
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [suitPick, setSuitPick] = useState(false);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const prevCenterCount = useRef(0);
  const prevPhase = useRef<string>('');

  // Serverga ulanish
  useEffect(() => {
    const unsub = multiplayerClient.subscribeTable(
      (st) => {
        if (st.roomId !== roomId) return;
        setMsg(st);
        setDeadline(st.turnRemainingMs !== null ? Date.now() + st.turnRemainingMs : null);
      },
      (m) => {
        soundFX.playError();
        setError(m);
      }
    );
    const join = () =>
      multiplayerClient.emitGame('table:join', {
        roomId, roomName, game, playerCount, solo, stake,
        name: playerName || 'O‘yinchi',
        photoUrl: playerPhotoUrl,
      });
    join();
    const socket = multiplayerClient.socket;
    socket?.on('connect', join);
    return () => {
      unsub();
      socket?.off('connect', join);
      multiplayerClient.emitGame('table:leave', { roomId });
    };
  }, [roomId]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 3500);
    return () => clearTimeout(t);
  }, [error]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  const view = msg?.view ?? null;
  const n = msg?.playerCount ?? playerCount;
  const me = msg?.mySeat ?? 0;
  const myTurn = !!view && view.turn === me && msg?.phase === 'playing';

  // Tanlangan kartalar qo'lda bo'lmasa — tozalash
  useEffect(() => {
    if (!view) return;
    const ids = new Set(view.hand.map((c) => c.id));
    setSelected((s) => s.filter((id) => ids.has(id)));
  }, [view]);

  // Ovozlar
  useEffect(() => {
    if (!view || !msg) return;
    const c = view.center;
    const count = c.kind === 'pairs' ? c.pairs.reduce((t, p) => t + 1 + (p.defense ? 1 : 0), 0) : c.kind === 'throws' ? c.throws.length : c.pileCount;
    if (count > prevCenterCount.current) soundFX.playCardThrow();
    prevCenterCount.current = count;
    if ((msg.phase === 'roundOver' || msg.phase === 'matchOver') && prevPhase.current !== msg.phase) soundFX.playTrickWin();
    prevPhase.current = msg.phase;
  }, [msg]);

  const posOf = (seat: number): Pos => POSITIONS[n]?.[(seat - me + n) % n] ?? 'top';
  const players = msg?.players ?? [];

  const toggleCard = (c: Card) => {
    if (!myTurn) return;
    soundFX.playCardSelect();
    setSelected((s) => {
      if (s.includes(c.id)) return s.filter((x) => x !== c.id);
      return view?.multi ? [...s, c.id] : [c.id];
    });
  };

  const send = (action: { type: string; cardIds?: string[]; suit?: Suit }) => {
    multiplayerClient.emitGame('table:act', { roomId, action });
    setSelected([]);
    setSuitPick(false);
  };

  const handlePlay = () => {
    if (!view || selected.length === 0) return;
    const last = view.hand.find((c) => c.id === selected[selected.length - 1]);
    if (view.suitPickRank && last?.rank === view.suitPickRank) return setSuitPick(true);
    send({ type: 'play', cardIds: selected });
  };

  const turnLeft = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;
  const turnFrac = deadline && msg ? Math.max(0, Math.min(1, (deadline - now) / msg.turnTimeMs)) : 0;

  const meta = GAMES[msg?.game ?? game];
  const playable = new Set(view?.playable ?? []);

  // ---------- Animatsiya holati ----------
  const [shuffling, setShuffling] = useState(false);
  const roundRef = useRef<number | null>(null);
  const prevHandIds = useRef<Set<string>>(new Set());
  const prevCounts = useRef<number[]>([]);
  const prevTurn = useRef<number | null>(null);
  const lastPlayer = useRef<number | null>(null);
  const isNewRound = !!view && view.round !== roundRef.current;
  // Kim oxirgi bo'lib karta tashlaganini taxmin qilish (108 uyumi uchun)
  if (view && prevTurn.current !== null && view.turn !== prevTurn.current) lastPlayer.current = prevTurn.current;
  useEffect(() => {
    if (!view) return;
    if (view.round !== roundRef.current) {
      const first = roundRef.current === null && msg?.phase !== 'playing';
      roundRef.current = view.round;
      if (!first) {
        setShuffling(true);
        const t = setTimeout(() => setShuffling(false), SHUFFLE_MS);
        return () => clearTimeout(t);
      }
    }
  }, [view?.round]);
  useEffect(() => {
    if (!view) return;
    prevHandIds.current = new Set(view.hand.map((c) => c.id));
    prevCounts.current = view.seats.map((x) => x.cardCount);
    prevTurn.current = view.turn;
  });
  /** Yangi kartalar uchun kechikish: raund boshida aralashtirishdan keyin, birma-bir */
  const newCards = view ? view.hand.filter((c) => !prevHandIds.current.has(c.id)).map((c) => c.id) : [];
  const dealDelay = (id: string) => {
    const i = newCards.indexOf(id);
    if (i < 0) return 0;
    return (isNewRound || shuffling ? SHUFFLE_MS / 1000 : 0) + (i * DEAL_STAGGER_MS) / 1000;
  };
  const seatVec = (seat: number | null | undefined) => SEAT_VEC[seat === null || seat === undefined ? 'top' : posOf(seat)];
  /** Stoldan ketayotgan kartalar yo'nalishi: g'olibga yoki chetga (bito) */
  const collectTo = (() => {
    if (!view) return { x: 0, y: 0, rotate: 0 };
    if (view.center.kind === 'pairs') {
      const grew = view.seats.findIndex((x, i) => x.cardCount > (prevCounts.current[i] ?? x.cardCount));
      if (grew >= 0) return seatVec(grew);
      return { x: 210, y: -30, rotate: 40 };
    }
    return view.turn !== null ? seatVec(view.turn) : { x: 0, y: 0, rotate: 0 };
  })();
  /** Karta mening qo'limdan ketdimi (unda layoutId o'zi uchirib boradi) */
  const fromHand = (id: string) => prevHandIds.current.has(id);
  const roleSeat = (role: string) => view?.seats.findIndex((x) => x.role === role) ?? -1;

  // ---------- Qismlar ----------

  const renderSeat = (seat: number) => {
    const pos = posOf(seat);
    if (pos === 'bottom' || !view) return null;
    const p = players[seat];
    const sv = view.seats[seat];
    const isTurn = view.turn === seat;
    const cls = {
      top: '-top-2.5 left-1/2 -translate-x-1/2',
      left: 'left-1 top-[42%] -translate-y-1/2',
      right: 'right-1 top-[42%] -translate-y-1/2',
      bottom: '',
    }[pos];
    const isPartner = sv.teamId !== undefined && sv.teamId === view.seats[me].teamId;
    return (
      <div key={seat} className={`absolute ${cls} z-20 flex flex-col items-center select-none ${sv.out ? 'opacity-50' : ''}`}>
        <div className="relative">
        <TurnRing frac={turnFrac} size={44} active={isTurn && msg?.phase === 'playing' && deadline !== null} />
        <SpeakingRing size={44} on={!!p?.userId && speaking.has(p.userId)} />
        {!!p?.userId && speaking.has(p.userId) && (
          <span className="absolute -top-1 -right-1 z-10 w-5 h-5 rounded-full bg-[#00C987] text-[#080D13] text-[10px] flex items-center justify-center shadow">🎙</span>
        )}
        <motion.div
          animate={{ scale: isTurn ? 1.08 : 1 }}
          className={`w-11 h-11 rounded-full border-2 ${isTurn ? 'border-amber-300 ring-3 ring-amber-400/50' : isPartner ? 'border-emerald-300' : 'border-white'} shadow-md overflow-hidden bg-[#A3C9A8]`}
        >
          <AvatarIllustration id={p?.isBot ? BOT_AVATARS[p.name] ?? 'bot_robo' : 'javohir'} customPhotoUrl={p?.photoUrl} className="w-full h-full" />
        </motion.div>
        </div>
        <div className="-mt-1.5 z-10 flex items-center rounded-md overflow-hidden shadow-md border border-[#0B3B24]">
          <span className="bg-[#0B462B] text-white font-bold text-[10px] px-1.5 py-0.5 leading-tight max-w-[68px] truncate">
            {p?.name}{p?.isBot ? ' (bot)' : ''}
          </span>
          <span className="bg-[#052315] text-white font-extrabold text-[10px] px-1.5 py-0.5 leading-tight tabular-nums">{sv.cardCount}</span>
        </div>
        <div className="mt-0.5 px-1.5 rounded bg-black/40 text-[9px] text-amber-100 font-semibold whitespace-nowrap">
          {sv.role ? <span className="text-amber-300">{sv.role} · </span> : null}
          {isPartner ? <span className="text-emerald-300">Sherik · </span> : null}
          {sv.score}
        </div>
        <div className="relative flex items-center justify-center h-7 w-14 mt-0.5">
          {Array.from({ length: Math.min(sv.cardCount, 9) }).map((_, i, arr) => {
            const mid = (arr.length - 1) / 2;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 40, scale: 0.6 }}
                animate={{ opacity: 1, y: 0, scale: 1, x: (i - mid) * 5, rotate: (i - mid) * 4 }}
                transition={{ duration: DEAL_MS / 1000, ease: EASE_DEAL, delay: isNewRound || shuffling ? SHUFFLE_MS / 1000 + i * 0.05 : 0 }}
                className="absolute"
              >
                <CardBackFace backId={profile?.equipped.back} className="w-6 h-8 rounded" emblemSize="text-[8px]" />
              </motion.div>
            );
          })}
        </div>
      </div>
    );
  };

  const offset: Record<Pos, string> = {
    bottom: 'translate-y-[62px]',
    top: '-translate-y-[62px]',
    left: '-translate-x-[78px]',
    right: 'translate-x-[78px]',
  };

  const exitVariant = (to: { x: number; y: number; rotate: number }): TargetAndTransition => ({
    opacity: 0,
    scale: 0.45,
    x: to.x,
    y: to.y,
    rotate: to.rotate / 3,
    transition: { duration: 0.6, ease: [...EASE_COLLECT] },
  });

  const renderCenter = (c: CenterView) => {
    if (c.kind === 'pairs') {
      return (
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-5 max-w-[260px]">
          <AnimatePresence custom={collectTo}>
            {c.pairs.map((p) => {
              const from = seatVec(roleSeat('Hujum'));
              const dfrom = seatVec(roleSeat('Himoya'));
              return (
                <motion.div
                  key={p.attack.id}
                  layoutId={`card-${p.attack.id}`}
                  custom={collectTo}
                  initial={fromHand(p.attack.id) ? false : { opacity: 0, scale: 0.7, x: from.x, y: from.y, rotate: from.rotate / 4 }}
                  animate={{ opacity: 1, scale: 1, x: 0, y: 0, rotate: 0 }}
                  variants={{ gone: exitVariant }}
                  exit="gone"
                  transition={{ duration: 0.32, ease: EASE_PLAY }}
                  className="relative"
                >
                  <PlayingCard card={p.attack} size="sm" disabled isTrump={p.attack.suit === view?.trumpSuit} />
                  {p.defense && (
                    <motion.div
                      layoutId={`card-${p.defense.id}`}
                      initial={fromHand(p.defense.id) ? false : { opacity: 0, x: dfrom.x, y: dfrom.y, rotate: -20 }}
                      animate={{ opacity: 1, x: 0, y: 0, rotate: 14 }}
                      transition={{ duration: 0.32, ease: EASE_PLAY }}
                      className="absolute left-3 top-3"
                    >
                      <PlayingCard card={p.defense} size="sm" disabled isTrump={p.defense.suit === view?.trumpSuit} />
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      );
    }
    if (c.kind === 'throws') {
      return (
        <div className="relative w-[220px] h-[200px] flex items-center justify-center">
          <AnimatePresence custom={collectTo}>
            {c.throws.map((t) => {
              const from = seatVec(t.seat);
              return (
                <motion.div
                  key={t.cards.map((x) => x.id).join('-')}
                  custom={collectTo}
                  initial={t.cards.some((x) => fromHand(x.id)) ? false : { opacity: 0, scale: 0.7, x: from.x * 0.6, y: from.y * 0.6 }}
                  animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                  variants={{ gone: exitVariant }}
                  exit="gone"
                  transition={{ duration: 0.32, ease: EASE_PLAY }}
                  className={`absolute ${offset[posOf(t.seat)]} ${t.beaten ? 'z-10' : ''}`}
                >
                  <div className="flex -space-x-5">
                    {t.cards.map((card, k) => (
                      <motion.div
                        key={card.id}
                        layoutId={`card-${card.id}`}
                        initial={{ rotate: from.rotate / 6 }}
                        animate={{ rotate: (k - (t.cards.length - 1) / 2) * 8 }}
                        transition={{ duration: 0.32, ease: EASE_PLAY }}
                        className={t.beaten ? 'rounded-xl ring-2 ring-[#FFD36B] shadow-[0_0_14px_rgba(255,211,107,0.7)]' : ''}
                      >
                        <PlayingCard card={card} size="sm" disabled isTrump={card.suit === view?.trumpSuit || (game === 'kozel' && card.rank === 'J')} />
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      );
    }
    const canDraw = myTurn && view?.actions.some((a) => a.id === 'draw');
    return (
      <div className="flex items-center gap-4">
        <button
          type="button"
          disabled={!canDraw}
          onClick={() => send({ type: 'draw' })}
          className={`relative ${canDraw ? 'cursor-pointer ring-2 ring-amber-300 rounded-xl shadow-[0_0_16px_rgba(251,191,36,0.6)]' : ''}`}
        >
          <PlayingCard faceDown size="md" />
          <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] text-amber-100 font-bold whitespace-nowrap">Koloda: {view?.deckCount}</span>
        </button>
        <div className="relative">
          {c.top && (
            <motion.div
              key={c.top.id}
              layoutId={`card-${c.top.id}`}
              initial={fromHand(c.top.id) ? false : { scale: 0.7, opacity: 0, x: seatVec(lastPlayer.current).x * 0.7, y: seatVec(lastPlayer.current).y * 0.7, rotate: -25 }}
              animate={{ scale: 1, opacity: 1, x: 0, y: 0, rotate: 4 }}
              transition={{ duration: 0.32, ease: EASE_PLAY }}
            >
              <PlayingCard card={c.top} size="lg" disabled />
            </motion.div>
          )}
          <span
            className={`absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white border-2 border-amber-400 flex items-center justify-center text-lg shadow ${SUIT_INFO[c.suit].isRed ? 'text-rose-600' : 'text-slate-900'}`}
            title="Joriy mast"
          >
            {SUIT_INFO[c.suit].symbol}
          </span>
        </div>
      </div>
    );
  };

  const hand = view?.hand ?? [];
  const sortedHand = useMemo(() => {
    const order = (c: Card) => SUITS.indexOf(c.suit) * 20 + c.strength;
    return [...hand].sort((a, b) => order(a) - order(b));
  }, [hand]);

  const turnName = view && view.turn !== null ? (view.turn === me ? 'Sizda' : players[view.turn]?.name) : null;

  return (
    <LayoutGroup id={`table-${roomId}`}>
    <div className="relative flex flex-col justify-between h-full w-full kc-bg text-white overflow-hidden select-none px-2 pt-2 pb-2">
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[28rem] h-[28rem] rounded-full opacity-40" style={{ background: 'radial-gradient(circle, #00C98733 0%, transparent 70%)' }} />

      {/* Sarlavha */}
      <div className="shrink-0 z-30 px-1">
        <div className="relative flex items-center justify-between h-9">
          <button type="button" onClick={onExit} aria-label="Orqaga" className="w-9 h-9 rounded-full kc-btn-ghost flex items-center justify-center text-[#F5F7FA] cursor-pointer">
            <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
          </button>
          <div className="flex items-center gap-2">
            <h1 className="font-head text-lg font-extrabold text-[#F5F7FA]">{meta.name}</h1>
            {stake > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F5C45E]/12 border border-[#F5C45E]/40 text-[11px] font-bold text-[#F5C45E]">
                <CoinDot size={12} /> {formatCoins(stake)}
              </span>
            )}
            {view && view.round > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-400/15 border border-amber-400/40 text-[10px] font-bold text-amber-200 tabular-nums">{view.round}-raund</span>
            )}
          </div>
          <div className="w-9" />
        </div>
        {view && (
          <div className={`grid ${view.scores.length === 3 ? 'grid-cols-3' : 'grid-cols-2'} items-center rounded-2xl kc-card py-1 px-2 mt-1`}>
            {view.scores.map((s, i) => (
              <div key={i} className={`text-center ${i > 0 ? 'border-l border-white/10' : ''}`}>
                <div className="text-[9px] font-semibold text-amber-300/80 uppercase tracking-wide leading-tight">{s.label}</div>
                <div className="text-[13px] font-black text-white leading-tight">{s.value}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stol */}
      <div className="relative flex-1 flex flex-col mt-2 mb-0.5 min-h-0 w-full">
        <div
          className="relative w-full flex-1 rounded-[128px] p-[10px] overflow-visible"
          style={{
            background: cloth.rim,
            boxShadow: 'inset 0 0 0 2px rgba(251,191,36,0.55), inset 0 3px 6px rgba(255,215,0,0.25), 0 14px 34px rgba(0,0,0,0.7)',
          }}
        >
          <div
            className="relative w-full h-full rounded-[118px] flex items-center justify-center overflow-visible"
            style={{ background: cloth.felt, boxShadow: 'inset 0 0 55px rgba(0,0,0,0.6)' }}
          >
            <div className="pointer-events-none absolute inset-[10px] rounded-[108px] border border-amber-300/20" />
            {view && players.map((_, i) => renderSeat(i))}
            {view && !shuffling && <div className="z-10 -mt-6">{renderCenter(view.center)}</div>}
            {shuffling && (
              <div className="z-30 -mt-6">
                <ShuffleAnim backId={profile?.equipped.back} />
              </div>
            )}

            {/* Koloda va kozir (Durak, Bura) */}
            {view && view.center.kind !== 'pile' && (view.trumpCard || view.deckCount > 0) && (
              <div className="absolute left-[8%] bottom-[11%] z-10 flex flex-col items-center pointer-events-none">
                <div className="flex items-end gap-2">
                  {view.deckCount > 1 && <PlayingCard faceDown size="sm" />}
                  {view.trumpCard && (
                    <div className="flex flex-col items-center">
                      <span className="mb-1 px-2 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[9px] font-black uppercase tracking-wider shadow">Kozir</span>
                      <div key={`${view.round}-${view.trumpCard.id}`} className="rotate-[8deg] rounded-xl shadow-[0_0_18px_rgba(251,191,36,0.55)]" style={{ perspective: 600 }}>
                        <FlipCard
                          delay={shuffling || isNewRound ? SHUFFLE_MS / 1000 + 0.5 : 0.2}
                          back={<PlayingCard faceDown size="sm" />}
                          front={<PlayingCard card={view.trumpCard} size="sm" isTrump disabled />}
                        />
                      </div>
                    </div>
                  )}
                </div>
                <span className="mt-1 px-2 py-0.5 rounded-full bg-black/45 border border-amber-300/30 text-amber-100 text-[10px] font-bold tabular-nums">Koloda: {view.deckCount}</span>
              </div>
            )}

            {/* Mening o'rnim */}
            {view && (
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
                <div className="relative">
                  <TurnRing frac={turnFrac} size={40} active={myTurn && deadline !== null} />
                  <SpeakingRing size={40} on={speaking.has(multiplayerClient.userId)} />
                  <div className={`w-10 h-10 rounded-full border-2 overflow-hidden ${myTurn ? 'border-[#00C987]' : 'border-white'}`}>
                    <AvatarIllustration id="javohir" customPhotoUrl={playerPhotoUrl} className="w-full h-full" />
                  </div>
                </div>
                <div className="-mt-1 px-2 py-0.5 rounded-md bg-gradient-to-b from-amber-300 to-amber-500 text-slate-900 text-[10px] font-black whitespace-nowrap">
                  {view.seats[me]?.role ? `${view.seats[me].role} · ` : ''}{view.seats[me]?.score}
                </div>
              </div>
            )}

            {error && (
              <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-40 px-3 py-1.5 rounded-xl bg-rose-600/95 text-white text-xs font-bold shadow-lg whitespace-nowrap">{error}</div>
            )}
          </div>
        </div>
      </div>

      {/* Qo'l */}
      <div className="shrink-0 z-30 flex justify-center items-end h-[112px] pt-2">
        {sortedHand.map((c, i) => {
          const mid = (sortedHand.length - 1) / 2;
          const isSel = selected.includes(c.id);
          const dim = myTurn && !playable.has(c.id);
          // Qo'l ekranga sig'ishi uchun: karta ~72px, joy ~360px
          const step = Math.min(56, (360 - 72) / Math.max(1, sortedHand.length - 1));
          const overlap = step - 72;
          return (
            <motion.div
              key={c.id}
              layoutId={`card-${c.id}`}
              layout
              initial={newCards.includes(c.id) ? { x: DECK_FROM_HAND.x, y: DECK_FROM_HAND.y, rotate: -40, opacity: 0, scale: 0.6 } : false}
              animate={{ x: 0, y: isSel ? -15 : 0, rotate: (i - mid) * 3, opacity: 1, scale: isSel ? 1.04 : 1 }}
              transition={{
                default: { duration: DEAL_MS / 1000, ease: EASE_DEAL, delay: dealDelay(c.id) },
                y: { duration: 0.16, ease: 'easeOut', delay: newCards.includes(c.id) ? dealDelay(c.id) : 0 },
                scale: { duration: 0.16, ease: 'easeOut', delay: newCards.includes(c.id) ? dealDelay(c.id) : 0 },
                layout: { duration: 0.32, ease: EASE_PLAY },
              }}
              whileHover={myTurn && !dim ? { y: isSel ? -15 : -6 } : undefined}
              style={{ marginLeft: i === 0 ? 0 : overlap, zIndex: i }}
              className={dim ? 'brightness-[0.62] saturate-[0.6]' : ''}
            >
              <PlayingCard
                card={c}
                size="lg"
                selected={isSel}
                isTrump={c.suit === view?.trumpSuit || (game === 'kozel' && c.rank === 'J')}
                onClick={() => toggleCard(c)}
              />
            </motion.div>
          );
        })}
      </div>

      {/* Navbat va tugmalar */}
      <div className="shrink-0 z-30 flex flex-col items-center gap-1.5 mt-1">
        {turnName && msg?.phase === 'playing' && (
          <div className="flex flex-col items-center gap-0.5">
            <div className={`px-3 py-0.5 rounded-full border text-[11px] font-bold flex items-center gap-1.5 ${myTurn ? 'bg-amber-400/20 border-amber-300 text-amber-100' : 'bg-black/30 border-white/15 text-slate-200'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${myTurn ? 'bg-amber-300 animate-pulse' : 'bg-slate-400'}`} />
              Navbat: {turnName}
              {turnLeft !== null && <span className={turnLeft <= 5 ? 'text-rose-300' : ''}>· {turnLeft}s</span>}
              {myTurn && view?.status ? <span className="text-amber-200/90 font-semibold">· {view.status}</span> : null}
            </div>
            {turnLeft !== null && (
              <div className="w-40 h-1 rounded-full bg-white/10 overflow-hidden">
                <div className={`h-full ${turnLeft <= 5 ? 'bg-rose-400' : myTurn ? 'bg-amber-300' : 'bg-sky-400'}`} style={{ width: `${turnFrac * 100}%` }} />
              </div>
            )}
          </div>
        )}
        <div className="flex w-full gap-2">
          <StickerControl roomId={roomId} />
          <VoiceControl roomId={roomId} enabled={!solo} />
          {myTurn && view?.actions.map((a) => (
            <button key={a.id} type="button" onClick={() => send({ type: a.id })} className="flex-1 py-3 rounded-2xl kc-btn-ghost text-[#F5C45E] font-extrabold text-sm cursor-pointer">
              {a.label}
            </button>
          ))}
          <button
            type="button"
            disabled={!myTurn || selected.length === 0}
            onClick={handlePlay}
            className={`flex-[2] py-3 rounded-2xl font-extrabold text-base ${myTurn && selected.length ? 'kc-btn-green cursor-pointer' : 'kc-btn-ghost text-[#98A6B3]'}`}
          >
            Karta tashlash{selected.length > 1 ? ` (${selected.length})` : ''}
          </button>
        </div>
      </div>

      {/* Mast tanlash (108 — Dama) */}
      {suitPick && (
        <div className="absolute inset-0 z-50 bg-black/60 flex items-center justify-center p-6">
          <div className="w-full rounded-3xl bg-[#101923] border border-[#F5C45E]/50 p-4">
            <h3 className="text-center font-head kc-gold-text text-lg font-extrabold mb-3">Mastni tanlang</h3>
            <div className="grid grid-cols-2 gap-2">
              {SUITS.map((su) => (
                <button key={su} type="button" onClick={() => send({ type: 'play', cardIds: selected, suit: su })} className="py-3 rounded-2xl bg-white flex items-center justify-center gap-2 cursor-pointer active:scale-95">
                  <span className={`text-2xl ${SUIT_INFO[su].isRed ? 'text-rose-600' : 'text-slate-900'}`}>{SUIT_INFO[su].symbol}</span>
                  <span className="text-slate-900 font-bold text-sm">{SUIT_INFO[su].nameUz}</span>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setSuitPick(false)} className="mt-3 w-full py-2 kc-btn-ghost text-sm cursor-pointer">Bekor qilish</button>
          </div>
        </div>
      )}

      {/* Kutish */}
      {(!msg || msg.phase === 'waiting') && (
        <div className="absolute inset-0 z-50 bg-black/60 flex items-center justify-center p-5">
          <div className="w-full rounded-3xl bg-[#101923] border border-[#F5C45E]/50 p-4 text-center">
            <h3 className="font-head kc-gold-text text-lg font-extrabold uppercase">{msg ? 'O‘yinchilar kutilmoqda' : 'Ulanmoqda…'}</h3>
            {msg && (
              <>
                <p className="text-xs text-slate-300 mt-1">{msg.roomName} · {meta.name} · {msg.players.length}/{msg.playerCount}</p>
                <div className="mt-3 space-y-1.5">
                  {msg.players.map((p, i) => (
                    <div key={i} className="px-3 py-2 rounded-xl kc-card text-left text-sm font-bold">
                      {p.name}{i === msg.mySeat ? ' (siz)' : ''}
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400 mt-2">Xona to‘lganda o‘yin o‘zi boshlanadi.</p>
                {msg.isHost && (
                  <button type="button" onClick={() => multiplayerClient.emitGame('table:start', { roomId })} className="mt-3 w-full py-2.5 kc-btn-green text-sm cursor-pointer">
                    Botlar bilan boshlash
                  </button>
                )}
              </>
            )}
            <button type="button" onClick={onExit} className="mt-2 w-full py-2.5 kc-btn-ghost text-sm cursor-pointer">Chiqish</button>
          </div>
        </div>
      )}

      {/* Raund natijasi */}
      {msg?.result && (msg.phase === 'roundOver' || msg.phase === 'matchOver') && (
        <div className="absolute inset-0 z-50 bg-black/60 flex items-center justify-center p-5">
          <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full rounded-3xl bg-[#101923] border border-[#F5C45E]/50 p-4 text-center">
            <h3 className="font-head kc-gold-text text-xl font-extrabold">{msg.result.title}</h3>
            <div className="mt-3 space-y-1">
              {msg.result.lines.map((l, i) => (
                <div key={i} className="px-3 py-1.5 rounded-lg bg-white/5 text-[13px] text-slate-100 text-left">{l}</div>
              ))}
            </div>
            {msg.phase === 'matchOver' && <RewardStrip reward={reward} />}
            <button type="button" onClick={() => { clearReward(); multiplayerClient.emitGame('table:next', { roomId }); }} className="mt-4 w-full py-3 kc-btn-green cursor-pointer">
              {msg.phase === 'matchOver' ? 'Yangi o‘yin' : 'Keyingi raund'}
            </button>
            <button type="button" onClick={onExit} className="mt-2 w-full py-2.5 kc-btn-ghost text-sm cursor-pointer">Chiqish</button>
          </motion.div>
        </div>
      )}
    </div>
    </LayoutGroup>
  );
};
