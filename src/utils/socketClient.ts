import type { Card, Suit } from '../rules/burkozelRules';
import { io, Socket } from 'socket.io-client';
import type { GameId, PlayerView, RoundResult, TableGameId, EnginePhase } from '../games/types';

interface TableStateMsg {
  roomId: string;
  game: TableGameId;
  roomName: string;
  phase: 'waiting' | EnginePhase;
  isHost: boolean;
  mySeat: number;
  playerCount: number;
  players: { userId: string | null; name: string; isBot: boolean; photoUrl: string | null }[];
  view: PlayerView | null;
  result: RoundResult | null;
  turnRemainingMs: number | null;
  turnTimeMs: number;
}

export interface RemotePlayerProfile {
  socketId: string;
  userId: string;
  name: string;
  photoUrl: string | null;
  roomId: string | null;
  updatedAt: number;
}

export interface RealtimeChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  sender: string;
  senderPhotoUrl: string | null;
  text: string;
  time: string;
}

export interface OnlineSeatView {
  name: string;
  photoUrl: string | null;
  avatar: string;
  isBot: boolean;
  handCount: number;
  hand?: Card[];
  roundPoints: number;
  tricksWon: number;
  penaltyPoints: number;
  teamId?: number;
}

export type { TableStateMsg };

export interface PublicRoomInfo {
  roomId: string;
  stake: number;
  name: string;
  game: GameId;
  playerCount: 2 | 3 | 4;
  isPairMode: boolean;
  difficulty: 'oson' | 'ortacha' | 'kuchli';
  humans: number;
  freeSeats: number;
  started: boolean;
}

export interface OnlineGameState {
  roomId: string;
  phase: 'waiting' | 'playing' | 'resolving' | 'roundOver' | 'matchOver';
  playerCount: 2 | 3 | 4;
  isPairMode: boolean;
  isHost: boolean;
  mySeat: number;
  seats: OnlineSeatView[];
  deckCount: number;
  trumpCard: Card | null;
  trumpSuit: Suit;
  turn: number;
  lead: number;
  winningIdx: number;
  winningCards: Card[];
  throws: { id: string; playerId: number; cards: Card[]; beatenPrevious: boolean }[];
  roundNumber: number;
  /** Joriy navbat tugashiga qolgan vaqt (ms); bot navbatida null */
  turnRemainingMs: number | null;
  turnTimeMs: number;
}

class MultiplayerClient {
  public socket: Socket | null = null;
  public userId: string;

  constructor() {
    let savedId = '';
    try {
      savedId = localStorage.getItem('burkozel_user_id') || '';
      if (!savedId) {
        savedId = 'usr_' + Math.random().toString(36).substring(2, 10);
        localStorage.setItem('burkozel_user_id', savedId);
      }
    } catch {
      savedId = 'usr_' + Math.random().toString(36).substring(2, 10);
    }
    this.userId = savedId;
    // Maxfiy token: server shu bilan profil egasini tasdiqlaydi (tanga, reyting)
    let token = '';
    try {
      token = localStorage.getItem('burkozel_token') || '';
      if (token.length < 16) {
        token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
        localStorage.setItem('burkozel_token', token);
      }
    } catch {
      token = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    }
    let name = 'O‘yinchi';
    try {
      name = localStorage.getItem('burkozel_player_name') || name;
    } catch {}
    this.socket = io({
      transports: ['websocket', 'polling'],
      auth: { userId: this.userId, token, name },
    });
    // Token mos kelmasa (boshqa qurilma/eski ma'lumot) — yangi profil bilan qayta ulanamiz
    this.socket.on('auth:reset', () => {
      try {
        localStorage.removeItem('burkozel_user_id');
        localStorage.removeItem('burkozel_token');
      } catch {}
      window.location.reload();
    });
  }

  public connect(
    initialName: string,
    initialPhotoUrl: string | null,
    onPlayersSync: (players: RemotePlayerProfile[]) => void,
    onChatMessage?: (msg: RealtimeChatMessage) => void
  ) {
    if (!this.socket) return;
    this.socket.off('players:sync');
    this.socket.on('players:sync', (players: RemotePlayerProfile[]) => {
      onPlayersSync(players);
    });

    if (onChatMessage) {
      this.socket.off('chat:message');
      this.socket.on('chat:message', (msg: RealtimeChatMessage) => {
        onChatMessage(msg);
      });
    }

    this.socket.on('connect', () => {
      this.syncProfile(initialName, initialPhotoUrl);
    });

    if (this.socket.connected) {
      this.syncProfile(initialName, initialPhotoUrl);
    }
  }

  public syncProfile(
    name: string,
    photoUrl: string | null,
    roomId?: string | null
  ) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('profile:update', {
        userId: this.userId,
        name,
        photoUrl,
        roomId,
      });
    }
    // Also persist via REST API as fallback
    fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: this.userId,
        name,
        photoUrl,
        roomId,
      }),
    }).catch(() => {});
  }

  public joinRoom(name: string, photoUrl: string | null, roomId: string) {
    if (this.socket) {
      this.socket.emit('room:join', {
        userId: this.userId,
        name,
        photoUrl,
        roomId,
      });
    }
  }

  /** Online o'yin: server yuborgan o'yin holati va xatolarga obuna bo'lish */
  public subscribeGame(
    onState: (state: OnlineGameState) => void,
    onError: (message: string) => void
  ): () => void {
    if (!this.socket) return () => {};
    const socket = this.socket;
    socket.on('game:state', onState);
    socket.on('game:error', onError);
    return () => {
      socket.off('game:state', onState);
      socket.off('game:error', onError);
    };
  }

  /** Durak, Bura, Kozel, 108 stol holatiga obuna */
  public subscribeTable(
    onState: (state: TableStateMsg) => void,
    onError: (message: string) => void
  ): () => void {
    if (!this.socket) return () => {};
    const socket = this.socket;
    socket.on('table:state', onState);
    socket.on('table:error', onError);
    return () => {
      socket.off('table:state', onState);
      socket.off('table:error', onError);
    };
  }

  /** Online o'yin harakatini serverga yuborish (userId avtomatik qo'shiladi) */
  public emitGame(
    event:
      | 'game:join' | 'game:leave' | 'game:start' | 'game:play' | 'game:next'
      | 'table:join' | 'table:leave' | 'table:start' | 'table:act' | 'table:next',
    payload: Record<string, unknown>
  ) {
    this.socket?.emit(event, { ...payload, userId: this.userId });
  }

  /** Xonadagi boshqa o'yinchilardan kelgan chat xabarlariga obuna bo'lish */
  /** Serverdagi ochiq xonalar ro'yxatini kuzatish */
  public subscribeRooms(handler: (rooms: PublicRoomInfo[]) => void): () => void {
    if (!this.socket) return () => {};
    const socket = this.socket;
    const request = () => socket.emit('rooms:get');
    socket.on('rooms:list', handler);
    socket.on('connect', request);
    request();
    return () => {
      socket.off('rooms:list', handler);
      socket.off('connect', request);
    };
  }

  public subscribeChat(handler: (msg: RealtimeChatMessage) => void): () => void {
    if (!this.socket) return () => {};
    const socket = this.socket;
    socket.on('chat:message', handler);
    return () => {
      socket.off('chat:message', handler);
    };
  }

  public sendChatMessage(
    roomId: string,
    sender: string,
    senderPhotoUrl: string | null,
    text: string
  ) {
    const msg: RealtimeChatMessage = {
      id: `${this.userId}_${Date.now()}`,
      roomId,
      senderId: this.userId,
      sender,
      senderPhotoUrl,
      text,
      time: 'Hozir',
    };
    if (this.socket && this.socket.connected) {
      this.socket.emit('chat:message', msg);
    }
    return msg;
  }
}

export const multiplayerClient = new MultiplayerClient();
