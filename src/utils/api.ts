// Profil, tanga, do'kon, reyting, do'stlar va xabarlar uchun klient API.
// Barcha hisob-kitob serverda; bu yerda faqat so'rov yuboriladi va javob olinadi.
import React, { createContext, useContext, useEffect, useState } from 'react';
import { multiplayerClient } from './socketClient';
import type {
  MeView, FriendView, LeaderRow, MatchReward, DirectMessage, GameInvite,
} from '../shared/economy';
import type { GameId } from '../games/types';

type Ack<T> = T & { ok?: boolean; error?: string };

function call<T = Record<string, unknown>>(event: string, payload: Record<string, unknown> = {}): Promise<Ack<T>> {
  const s = multiplayerClient.socket;
  if (!s) return Promise.resolve({ ok: false, error: 'Server bilan aloqa yo‘q' } as Ack<T>);
  return s
    .timeout(6000)
    .emitWithAck(event, payload)
    .catch(() => ({ ok: false, error: 'Server javob bermadi' })) as Promise<Ack<T>>;
}

export const api = {
  me: () => call<{ me: MeView }>('me:get'),
  updateProfile: (name: string, photoUrl: string | null) => call<{ me: MeView }>('me:update', { name, photoUrl }),
  claimDaily: () => call<{ coins: number; me: MeView }>('daily:claim'),
  spinWheel: () => call<{ prizeIndex: number; coins: number; me: MeView }>('wheel:spin'),
  claimTask: (id: string) => call<{ me: MeView }>('tasks:claim', { id }),
  claimBailout: () => call<{ me: MeView }>('bailout:claim'),
  exchange: (dir: 'buy' | 'sell', coins: number) => call<{ me: MeView }>('cash:exchange', { dir, coins }),
  buy: (itemId: string) => call<{ me: MeView }>('shop:buy', { itemId }),
  equip: (itemId: string) => call<{ me: MeView }>('shop:equip', { itemId }),
  leaderboard: (scope: 'weekly' | 'all' | 'friends', game: GameId | 'all' = 'all') =>
    call<{ rows: LeaderRow[]; me: LeaderRow | null }>('leaderboard:get', { scope, game }),
  friends: () => call<{ friends: FriendView[]; incoming: FriendView[]; outgoing: FriendView[] }>('friends:list'),
  addFriend: (code: string) => call('friends:add', { code }),
  respondFriend: (userId: string, accept: boolean) => call('friends:respond', { userId, accept }),
  removeFriend: (userId: string) => call('friends:remove', { userId }),
  invite: (to: string, inv: { roomId: string; roomName: string; game: GameId; count: number; stake: number }) =>
    call('friends:invite', { to, ...inv }),
  sendDm: (to: string, text: string) => call('dm:send', { to, text }),
  dmHistory: (withId: string) => call<{ messages: DirectMessage[] }>('dm:history', { with: withId }),
  sendSticker: (roomId: string, stickerId: string) => call('sticker:send', { roomId, stickerId }),
  /** Mahalliy (brauzerdagi) Burkozel bot o'yini natijasi */
  reportBotMatch: (won: boolean) => call<{ reward: MatchReward }>('match:botResult', { game: 'burkozel', won }),
};

/** Server yuboradigan voqealarga obuna */
export function onServer<T>(event: 'me:state' | 'friends:changed' | 'invite:received' | 'dm:message' | 'sticker:show' | 'match:reward', handler: (data: T) => void) {
  const s = multiplayerClient.socket;
  if (!s) return () => {};
  s.on(event, handler as (d: unknown) => void);
  return () => void s.off(event, handler as (d: unknown) => void);
}

export interface StickerShow { roomId: string; userId: string; name: string; stickerId: string }
export type { MeView, FriendView, LeaderRow, MatchReward, DirectMessage, GameInvite };

// ---------- Profil konteksti ----------
const MeContext = createContext<{ me: MeView | null; setMe: (m: MeView) => void }>({ me: null, setMe: () => {} });

export function MeProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<MeView | null>(null);
  useEffect(() => {
    const off = onServer<MeView>('me:state', setMe);
    const load = () => api.me().then((r) => r.me && setMe(r.me));
    load();
    const s = multiplayerClient.socket;
    s?.on('connect', load);
    return () => {
      off();
      s?.off('connect', load);
    };
  }, []);
  return React.createElement(MeContext.Provider, { value: { me, setMe } }, children);
}

export const useMe = () => useContext(MeContext);
