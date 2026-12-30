import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Copy, MessageCircle, Send, Shield, Users } from 'lucide-react';
import { api, onServer, useMe } from '../../utils/api';
import type { DirectMessage, FriendView, GameInvite } from '../../shared/economy';
import { GAMES } from '../../games/types';
import { FlashBanner, ScreenHeader, SegTabs, Spinner, UserAvatar, itemVariants, listVariants, tapSpring, useFlash } from './common';

type Tab = 'requests' | 'friends' | 'online';
const STATUS: Record<FriendView['status'], { color: string; text: string }> = {
  online: { color: '#00C987', text: 'Onlayn' },
  playing: { color: '#9B7AFF', text: 'O‘yinda' },
  offline: { color: '#6B7782', text: 'Oflayn' },
};

const League: React.FC<{ f: FriendView }> = ({ f }) => (
  <span className="flex items-center gap-0.5 text-[10px] font-bold" style={{ color: f.league.color }}>
    <Shield size={11} fill={f.league.color} fillOpacity={0.25} />{f.league.name}
  </span>
);

const DmPanel: React.FC<{ friend: FriendView; hint: boolean; onClose: () => void }> = ({ friend, hint, onClose }) => {
  const { me } = useMe();
  const [msgs, setMsgs] = useState<DirectMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const { flash, show } = useFlash();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.dmHistory(friend.userId).then((r) => { if (r.messages) setMsgs(r.messages); else if (r.error) show(r.error); });
    return onServer<DirectMessage>('dm:message', (m) => {
      if (m.from === friend.userId || m.to === friend.userId) setMsgs((p) => [...p, m]);
    });
  }, [friend.userId, show]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);

  const send = async () => {
    const t = text.trim();
    if (!t || sending) return;
    setSending(true);
    const r = await api.sendDm(friend.userId, t.slice(0, 200));
    setSending(false);
    if (r.ok === false || r.error) show(r.error ?? 'Yuborilmadi');
    else setText('');
  };

  return (
    <motion.div className="absolute inset-0 z-30 flex flex-col bg-[#080D13]" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 340, damping: 34 }}>
      <FlashBanner flash={flash} />
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[#293743]">
        <button onClick={onClose} className="w-9 h-9 kc-btn-ghost flex items-center justify-center rounded-full" aria-label="Orqaga"><ArrowLeft size={18} /></button>
        <UserAvatar userId={friend.userId} photoUrl={friend.photoUrl} className="w-9 h-9" />
        <div className="min-w-0">
          <div className="font-head font-extrabold text-[#F5F7FA] truncate">{friend.name}</div>
          <div className="text-[11px]" style={{ color: STATUS[friend.status].color }}>{STATUS[friend.status].text}</div>
        </div>
      </div>
      {hint && <div className="mx-4 mt-3 rounded-xl px-3 py-2 text-xs font-bold text-[#F5C45E] bg-[#F5C45E]/10 border border-[#F5C45E]/40">O‘yin stolidan taklif yuboring</div>}
      <div className="flex-1 overflow-y-auto kc-scroll px-4 py-3 flex flex-col gap-2">
        {msgs.length === 0 && <p className="kc-muted text-xs text-center py-8">Hali xabar yo‘q. Salom yozing!</p>}
        {msgs.map((m, i) => {
          const mine = m.from === me?.userId;
          return (
            <motion.div key={`${m.at}-${i}`} initial={{ opacity: 0, y: 10, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={tapSpring} className={`max-w-[78%] px-3 py-2 rounded-2xl text-sm break-words ${mine ? 'self-end bg-[#00C987] text-[#04140E] rounded-br-md font-semibold' : 'self-start bg-[#17232D] text-[#F5F7FA] rounded-bl-md'}`}>
              {m.text}
            </motion.div>
          );
        })}
        <div ref={endRef} />
      </div>
      <div className="flex gap-2 p-3 border-t border-[#293743]">
        <input
          className="kc-input flex-1 px-3 py-2.5 text-sm"
          value={text}
          maxLength={200}
          placeholder="Xabar yozing..."
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') void send(); }}
        />
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => void send()} disabled={sending || !text.trim()} className="kc-btn-green w-11 flex items-center justify-center" aria-label="Yuborish"><Send size={18} /></motion.button>
      </div>
    </motion.div>
  );
};

export const FriendsView: React.FC<{ onJoinInvite: (inv: GameInvite) => void }> = ({ onJoinInvite }) => {
  const { me } = useMe();
  const [friends, setFriends] = useState<FriendView[]>([]);
  const [incoming, setIncoming] = useState<FriendView[]>([]);
  const [outgoing, setOutgoing] = useState<FriendView[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('friends');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [dm, setDm] = useState<{ friend: FriendView; hint: boolean } | null>(null);
  const [invite, setInvite] = useState<GameInvite | null>(null);
  const { flash, show } = useFlash();

  const load = useCallback(() => {
    api.friends().then((r) => {
      setLoading(false);
      if (r.ok === false || r.error) { show(r.error ?? 'Xatolik yuz berdi'); return; }
      setFriends(r.friends ?? []); setIncoming(r.incoming ?? []); setOutgoing(r.outgoing ?? []);
    });
  }, [show]);

  useEffect(() => {
    load();
    const off1 = onServer('friends:changed', load);
    const off2 = onServer<GameInvite>('invite:received', setInvite);
    return () => { off1(); off2(); };
  }, [load]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(me?.friendCode ?? ''); show('Nusxalandi', 'ok'); } catch { show('Nusxalab bo‘lmadi'); }
  };
  const add = async () => {
    const c = code.trim();
    if (!c || busy) return;
    setBusy(true);
    const r = await api.addFriend(c);
    setBusy(false);
    if (r.ok === false || r.error) show(r.error ?? 'Xatolik yuz berdi');
    else { show('So‘rov yuborildi', 'ok'); setCode(''); load(); }
  };
  const respond = async (id: string, accept: boolean) => {
    if (busy) return;
    setBusy(true);
    const r = await api.respondFriend(id, accept);
    setBusy(false);
    if (r.ok === false || r.error) show(r.error ?? 'Xatolik yuz berdi'); else load();
  };

  const online = friends.filter((f) => f.status !== 'offline');
  const list = tab === 'online' ? online : friends;

  const row = (f: FriendView, extra: React.ReactNode) => (
    <motion.div key={f.userId} variants={itemVariants} layout whileHover={{ y: -2 }} className="kc-card p-3 flex items-center gap-3">
      <div className="relative">
        <UserAvatar userId={f.userId} photoUrl={f.photoUrl} className="w-11 h-11" />
        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-[#17232D]" style={{ background: STATUS[f.status].color }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-bold text-[#F5F7FA] truncate">{f.name}</div>
        <div className="flex items-center gap-2">
          <span className="text-[11px]" style={{ color: STATUS[f.status].color }}>{STATUS[f.status].text}</span>
          <League f={f} />
        </div>
      </div>
      {extra}
    </motion.div>
  );

  const empty = (icon: React.ReactNode, title: string, sub: string) => (
    <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-2 py-10 text-center">
      <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 2.2, repeat: Infinity }} className="w-16 h-16 rounded-full bg-[#17232D] border border-[#293743] flex items-center justify-center">{icon}</motion.div>
      <p className="font-head font-extrabold text-[#F5F7FA]">{title}</p>
      <p className="kc-muted text-xs max-w-[240px]">{sub}</p>
    </motion.div>
  );

  return (
    <div className="relative h-full w-full flex flex-col">
      <FlashBanner flash={flash} />
      <ScreenHeader title="Do‘stlar" subtitle="Do‘stlar bilan o‘ynash yanada qiziqarli!" icon={<span className="w-10 h-10 rounded-xl bg-[#F5C45E]/10 border border-[#F5C45E]/40 flex items-center justify-center"><Users size={20} color="#F5C45E" /></span>} />
      <div className="flex-1 overflow-y-auto kc-scroll px-4 pb-4 flex flex-col gap-3">
        <AnimatePresence>
        {invite && (
          <motion.div initial={{ opacity: 0, y: -16, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="kc-card-glow p-3 flex flex-col gap-2">
            <div className="text-sm font-bold text-[#F5F7FA]">{invite.fromName} sizni {GAMES[invite.game].name} o‘yiniga taklif qildi</div>
            <div className="flex gap-2">
              <button onClick={() => { onJoinInvite(invite); setInvite(null); }} className="kc-btn-green flex-1 py-2 text-xs">Qo‘shilish</button>
              <button onClick={() => setInvite(null)} className="kc-btn-ghost flex-1 py-2 text-xs">Yopish</button>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
        <div className="kc-card p-3 flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <div className="kc-muted text-xs font-bold">Mening do‘st kodim</div>
            <div className="font-head text-2xl font-black kc-gold-text tracking-wide truncate">{me?.friendCode ?? '—'}</div>
          </div>
          <motion.button whileTap={{ scale: 0.94 }} onClick={() => void copy()} className="kc-btn-ghost px-3 py-2 text-xs flex items-center gap-1.5"><Copy size={14} />Nusxalash</motion.button>
        </div>
        <div className="kc-card p-3 flex flex-col gap-2">
          <div className="kc-muted text-xs font-bold">Do‘st kodini kiriting</div>
          <div className="flex gap-2">
            <input className="kc-input flex-1 min-w-0 px-3 py-2.5 text-sm" placeholder="Masalan: KCL-123456" value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void add(); }} />
            <motion.button whileTap={{ scale: 0.94 }} onClick={() => void add()} disabled={busy || !code.trim()} className="kc-btn-green px-4 text-sm">Qo‘shish</motion.button>
          </div>
        </div>
        <SegTabs id="friends" value={tab} onChange={setTab} badge={{ requests: incoming.length > 0 }} tabs={[
          { id: 'requests', label: `So‘rovlar (${incoming.length})` },
          { id: 'friends', label: `Do‘stlar (${friends.length})` },
          { id: 'online', label: `Onlayn (${online.length})` },
        ]} />
        {loading ? <Spinner /> : tab === 'requests' ? (
          incoming.length + outgoing.length === 0 ? empty(<Users size={28} color="#98A6B3" />, 'So‘rovlar yo‘q', 'Yangi do‘stlik so‘rovlari shu yerda paydo bo‘ladi') : (
            <motion.div key="req" variants={listVariants} initial="hidden" animate="show" className="flex flex-col gap-3">
              {incoming.map((f) => row(f, (
                <div className="flex gap-1.5">
                  <motion.button whileTap={{ scale: 0.94 }} disabled={busy} onClick={() => void respond(f.userId, true)} className="kc-btn-green px-3 py-1.5 text-xs">Qabul</motion.button>
                  <button disabled={busy} onClick={() => void respond(f.userId, false)} className="kc-btn-ghost px-3 py-1.5 text-xs">Rad</button>
                </div>
              )))}
              {outgoing.map((f) => row(f, <span className="text-[11px] kc-muted font-bold">Kutilmoqda</span>))}
            </motion.div>
          )
        ) : list.length === 0 ? (
          tab === 'online' ? empty(<Users size={28} color="#98A6B3" />, 'Hozir onlayn do‘st yo‘q', 'Do‘stlaringiz kirganda shu yerda ko‘rinadi') : empty(<Users size={28} color="#98A6B3" />, 'Hali do‘stlar yo‘q', 'Do‘st kodini yuqoridagi maydonga kiriting yoki o‘z kodingizni ulashing')
        ) : (
          <motion.div key={tab} variants={listVariants} initial="hidden" animate="show" className="flex flex-col gap-3">{list.map((f) => row(f, (
            <div className="flex items-center gap-1.5">
              <button onClick={() => setDm({ friend: f, hint: false })} className="kc-btn-ghost w-9 h-9 flex items-center justify-center" aria-label="Xabar"><MessageCircle size={16} /></button>
              {f.status !== 'offline' && <button onClick={() => setDm({ friend: f, hint: true })} className="kc-btn-green px-3 py-2 text-xs">Taklif</button>}
            </div>
          )))}</motion.div>
        )}
      </div>
      <AnimatePresence>{dm && <DmPanel key="dm" friend={dm.friend} hint={dm.hint} onClose={() => setDm(null)} />}</AnimatePresence>
    </div>
  );
};
