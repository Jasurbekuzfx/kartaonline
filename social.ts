/**
 * Profil, tanga, do'kon, reyting, do'stlar, shaxsiy xabar va stikerlar uchun socket handlerlar.
 * Foydalanuvchi socket ulanishida (handshake.auth) userId+token bilan tasdiqlanadi.
 */
import type { Server, Socket } from 'socket.io';
import { UserStore, UserRecord } from './userStore';
import type { GameId } from './src/games/types';
import { GAMES } from './src/games/types';
import { STICKERS, STICKER_COOLDOWN_MS, MatchReward, GameInvite } from './src/shared/economy';

type Ack = (res: Record<string, unknown>) => void;

export class Social {
  readonly store = new UserStore();
  private sockets = new Map<string, Set<string>>(); // userId -> socketIds
  private lastSticker = new Map<string, number>();
  private lastDm = new Map<string, number>();
  private lastBotMatch = new Map<string, number>();

  constructor(private io: Server, private roomOf: (userId: string) => string | null) {}

  uidOf(socket: Socket): string | null {
    return (socket.data.uid as string | undefined) ?? null;
  }

  isOnline(userId: string) {
    return (this.sockets.get(userId)?.size ?? 0) > 0;
  }

  private emitTo(userId: string, event: string, data: unknown) {
    for (const sid of this.sockets.get(userId) ?? []) this.io.to(sid).emit(event, data);
  }

  pushMe(userId: string) {
    const u = this.store.get(userId);
    if (u) this.emitTo(userId, 'me:state', this.store.view(u));
  }

  private notifyFriends(u: UserRecord) {
    for (const f of u.friends) this.emitTo(f, 'friends:changed', {});
  }

  /** O'yin menejerlari chaqiradi: match natijalarini hisoblash va o'yinchilarga yuborish */
  settle(game: GameId, stake: number, players: { userId: string | null; won: boolean; paid: number }[]) {
    const rewards = this.store.settleMatch(game, stake, players);
    for (const [uid, r] of rewards) {
      this.emitTo(uid, 'match:reward', r satisfies MatchReward);
      this.pushMe(uid);
    }
  }

  attach(socket: Socket) {
    const a = (socket.handshake.auth ?? {}) as { userId?: string; token?: string; name?: string };
    const u = a.userId && a.token ? this.store.auth(a.userId, a.token, a.name ?? '') : null;
    if (!u) {
      socket.emit('auth:reset');
      return;
    }
    socket.data.uid = u.userId;
    const set = this.sockets.get(u.userId) ?? new Set<string>();
    set.add(socket.id);
    this.sockets.set(u.userId, set);
    this.notifyFriends(u);

    const me = () => this.store.get(u.userId)!;
    const reply = (ack: unknown, err: string | null, extra: Record<string, unknown> = {}) => {
      if (typeof ack !== 'function') return;
      (ack as Ack)(err ? { ok: false, error: err } : { ok: true, me: this.store.view(me()), ...extra });
    };
    const on = (event: string, fn: (p: Record<string, unknown>, ack: unknown) => void) =>
      socket.on(event, (p: unknown, ack: unknown) => {
        // ack birinchi argument bo'lib kelsa (payloadsiz emit)
        if (typeof p === 'function') return fn({}, p);
        try {
          fn((p ?? {}) as Record<string, unknown>, ack);
        } catch (e) {
          console.error(`[social] ${event}`, e);
          reply(ack, 'Server xatosi');
        }
      });

    on('me:get', (_p, ack) => reply(ack, null));
    on('me:update', (p, ack) => {
      this.store.updateProfile(me(), p.name as string | undefined, p.photoUrl as string | null | undefined);
      reply(ack, null);
    });
    on('daily:claim', (_p, ack) => {
      const r = this.store.claimDaily(me());
      typeof r === 'string' ? reply(ack, r) : reply(ack, null, { coins: r });
    });
    on('wheel:spin', (_p, ack) => {
      const r = this.store.spinWheel(me());
      typeof r === 'string' ? reply(ack, r) : reply(ack, null, r);
    });
    on('tasks:claim', (p, ack) => reply(ack, this.store.claimTask(me(), String(p.id))));
    on('bailout:claim', (_p, ack) => reply(ack, this.store.claimBailout(me())));
    on('cash:exchange', (p, ack) => reply(ack, this.store.exchange(me(), p.dir === 'sell' ? 'sell' : 'buy', Number(p.coins))));
    on('shop:buy', (p, ack) => reply(ack, this.store.buy(me(), String(p.itemId))));
    on('shop:equip', (p, ack) => reply(ack, this.store.equip(me(), String(p.itemId))));

    on('leaderboard:get', (p, ack) => {
      const scope = (['weekly', 'all', 'friends'].includes(p.scope as string) ? p.scope : 'weekly') as 'weekly' | 'all' | 'friends';
      const game = (p.game && (p.game as string) in GAMES ? p.game : 'all') as GameId | 'all';
      if (typeof ack === 'function') (ack as Ack)({ ok: true, ...this.store.leaderboard(scope, game, u.userId) });
    });

    // ---------- Do'stlar ----------
    const presence = (id: string) => ({ online: this.isOnline(id), roomId: this.roomOf(id) });
    on('friends:list', (_p, ack) => {
      const m = me();
      const map = (ids: string[]) => ids.map((id) => this.store.friendView(id, presence)).filter(Boolean);
      if (typeof ack === 'function') (ack as Ack)({ ok: true, friends: map(m.friends), incoming: map(m.reqIn), outgoing: map(m.reqOut) });
    });
    on('friends:add', (p, ack) => {
      const r = this.store.addFriend(me(), String(p.code ?? ''));
      if (r.error) return reply(ack, r.error);
      this.emitTo(r.target!.userId, 'friends:changed', {});
      this.emitTo(u.userId, 'friends:changed', {});
      this.pushMe(r.target!.userId);
      reply(ack, null, { accepted: !!r.accepted });
    });
    on('friends:respond', (p, ack) => {
      const other = String(p.userId);
      this.store.respond(me(), other, Boolean(p.accept));
      this.emitTo(other, 'friends:changed', {});
      this.pushMe(other);
      this.pushMe(u.userId);
      reply(ack, null);
    });
    on('friends:remove', (p, ack) => {
      const other = String(p.userId);
      this.store.removeFriend(me(), other);
      this.emitTo(other, 'friends:changed', {});
      reply(ack, null);
    });
    on('friends:invite', (p, ack) => {
      const to = String(p.to);
      if (!me().friends.includes(to)) return reply(ack, 'Faqat do‘stlarni taklif qilish mumkin');
      if (!this.isOnline(to)) return reply(ack, 'Do‘stingiz hozir oflayn');
      const game = (String(p.game) in GAMES ? p.game : 'burkozel') as GameId;
      const inv: GameInvite = {
        fromId: u.userId, fromName: me().name, roomId: String(p.roomId).slice(0, 40), roomName: String(p.roomName ?? '').slice(0, 24),
        game, count: Number(p.count) || GAMES[game].defaultCount, stake: Number(p.stake) || 0, at: Date.now(),
      };
      this.emitTo(to, 'invite:received', inv);
      reply(ack, null);
    });

    // ---------- Shaxsiy xabarlar ----------
    on('dm:send', (p, ack) => {
      const to = String(p.to);
      const text = String(p.text ?? '').trim();
      if (!text) return reply(ack, 'Xabar bo‘sh');
      if (!me().friends.includes(to)) return reply(ack, 'Faqat do‘stlarga yozish mumkin');
      const now = Date.now();
      if (now - (this.lastDm.get(u.userId) ?? 0) < 1000) return reply(ack, 'Juda tez — biroz kuting');
      this.lastDm.set(u.userId, now);
      const m = this.store.addDm(u.userId, to, text);
      this.emitTo(to, 'dm:message', m);
      this.emitTo(u.userId, 'dm:message', m);
      this.store.count(me(), 'chat');
      reply(ack, null);
    });
    on('dm:history', (p, ack) => {
      if (typeof ack === 'function') (ack as Ack)({ ok: true, messages: this.store.dmHistory(u.userId, String(p.with)) });
    });

    // ---------- Stikerlar ----------
    on('sticker:send', (p, ack) => {
      const stickerId = String(p.stickerId);
      const roomId = String(p.roomId);
      if (!STICKERS.some((s) => s.id === stickerId)) return reply(ack, 'Stiker topilmadi');
      if (!this.store.canUseSticker(me(), stickerId)) return reply(ack, 'Bu stiker to‘plamini do‘kondan oling');
      if (!socket.rooms.has(roomId)) return reply(ack, 'Siz bu xonada emassiz');
      const now = Date.now();
      if (now - (this.lastSticker.get(u.userId) ?? 0) < STICKER_COOLDOWN_MS) return reply(ack, 'Stikerni 5 soniyada bir marta yuborish mumkin');
      this.lastSticker.set(u.userId, now);
      this.io.to(roomId).emit('sticker:show', { roomId, userId: u.userId, name: me().name, stickerId });
      this.store.count(me(), 'sticker');
      reply(ack, null);
    });

    // Brauzerdagi Burkozel bot o'yini (klient hisoblaydi) — kichik mukofot, tez-tez yuborib bo'lmaydi
    on('match:botResult', (p, ack) => {
      const now = Date.now();
      if (now - (this.lastBotMatch.get(u.userId) ?? 0) < 60_000) return reply(ack, 'Juda tez');
      this.lastBotMatch.set(u.userId, now);
      const won = Boolean(p.won);
      this.settle('burkozel', 0, [{ userId: u.userId, won, paid: 0 }, { userId: null, won: !won, paid: 0 }]);
      reply(ack, null);
    });

    // Xona chati (chat:message) ham vazifaga hisoblanadi (eski chat:message) ham vazifaga hisoblanadi
    socket.on('chat:message', () => this.store.count(me(), 'chat'));

    socket.on('disconnect', () => {
      const s = this.sockets.get(u.userId);
      s?.delete(socket.id);
      if (s && s.size === 0) {
        this.sockets.delete(u.userId);
        this.notifyFriends(me());
      }
    });
  }
}
