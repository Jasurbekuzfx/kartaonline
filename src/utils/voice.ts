/**
 * Ovozli chat: "bosib gapirish" (push-to-talk), WebRTC mesh.
 * Server faqat signalizatsiyani uzatadi; ovoz brauzerlar orasida to'g'ridan-to'g'ri yuradi.
 * Mikrofon faqat birinchi marta gapirish tugmasi bosilganda so'raladi.
 */
import { useEffect, useState } from 'react';
import { multiplayerClient } from './socketClient';

const ICE: RTCConfiguration = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };

export type MicState = 'idle' | 'asking' | 'ready' | 'talking' | 'denied' | 'unsupported';

interface Peer {
  pc: RTCPeerConnection;
  audio: HTMLAudioElement;
  sender: RTCRtpSender | null;
  userId: string;
}

type Listener = () => void;

class VoiceChat {
  roomId: string | null = null;
  private peers = new Map<string, Peer>();
  private stream: MediaStream | null = null;
  private listeners = new Set<Listener>();
  mic: MicState = typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function' && typeof RTCPeerConnection !== 'undefined' ? 'idle' : 'unsupported';
  speaking = new Set<string>();
  incomingMuted = false;
  private bound = false;

  private emit() {
    for (const l of this.listeners) l();
  }
  subscribe(l: Listener) {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  }

  private get socket() {
    return multiplayerClient.socket;
  }

  private bind() {
    const s = this.socket;
    if (!s || this.bound) return;
    this.bound = true;
    s.on('voice:peers', (list: { socketId: string; userId: string }[]) => {
      for (const p of list) void this.call(p.socketId, p.userId);
    });
    s.on('voice:peer-joined', (p: { socketId: string; userId: string }) => {
      // Yangi kelgan o'zi taklif yuboradi — biz javob beramiz
      this.ensurePeer(p.socketId, p.userId);
    });
    s.on('voice:peer-left', (p: { socketId: string }) => this.drop(p.socketId));
    s.on('voice:signal', (m: { from: string; data: { sdp?: RTCSessionDescriptionInit; ice?: RTCIceCandidateInit } }) => void this.onSignal(m.from, m.data));
    s.on('voice:speaking', (m: { userId: string; on: boolean }) => {
      if (m.on) this.speaking.add(m.userId);
      else this.speaking.delete(m.userId);
      this.emit();
    });
    s.on('connect', () => {
      // Qayta ulanganda xonaga qayta kiramiz
      if (this.roomId) {
        for (const id of [...this.peers.keys()]) this.drop(id);
        s.emit('voice:join', { roomId: this.roomId });
      }
    });
  }

  join(roomId: string) {
    if (this.mic === 'unsupported') return;
    this.bind();
    if (this.roomId === roomId) return;
    this.leave();
    this.roomId = roomId;
    this.socket?.emit('voice:join', { roomId });
  }

  leave() {
    if (!this.roomId) return;
    this.socket?.emit('voice:leave');
    for (const id of [...this.peers.keys()]) this.drop(id);
    this.roomId = null;
    this.speaking.clear();
    this.stopTalking();
    this.emit();
  }

  private ensurePeer(socketId: string, userId: string): Peer {
    const ex = this.peers.get(socketId);
    if (ex) return ex;
    const pc = new RTCPeerConnection(ICE);
    const audio = new Audio();
    audio.autoplay = true;
    audio.muted = this.incomingMuted;
    const tr = pc.addTransceiver('audio', { direction: 'sendrecv' });
    const peer: Peer = { pc, audio, sender: tr.sender, userId };
    const track = this.stream?.getAudioTracks()[0];
    if (track) void tr.sender.replaceTrack(track);
    pc.ontrack = (e) => {
      audio.srcObject = e.streams[0] ?? new MediaStream([e.track]);
      void audio.play().catch(() => {});
    };
    pc.onicecandidate = (e) => {
      if (e.candidate) this.socket?.emit('voice:signal', { to: socketId, data: { ice: e.candidate.toJSON() } });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.drop(socketId);
    };
    this.peers.set(socketId, peer);
    return peer;
  }

  private async call(socketId: string, userId: string) {
    const { pc } = this.ensurePeer(socketId, userId);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    this.socket?.emit('voice:signal', { to: socketId, data: { sdp: pc.localDescription!.toJSON() } });
  }

  private async onSignal(from: string, data: { sdp?: RTCSessionDescriptionInit; ice?: RTCIceCandidateInit }) {
    const peer = this.ensurePeer(from, this.peers.get(from)?.userId ?? '');
    try {
      if (data.sdp) {
        await peer.pc.setRemoteDescription(data.sdp);
        if (data.sdp.type === 'offer') {
          const ans = await peer.pc.createAnswer();
          await peer.pc.setLocalDescription(ans);
          this.socket?.emit('voice:signal', { to: from, data: { sdp: peer.pc.localDescription!.toJSON() } });
        }
      } else if (data.ice) {
        await peer.pc.addIceCandidate(data.ice);
      }
    } catch (e) {
      console.warn('[voice] signal', e);
    }
  }

  private drop(socketId: string) {
    const p = this.peers.get(socketId);
    if (!p) return;
    p.pc.close();
    p.audio.srcObject = null;
    this.peers.delete(socketId);
    if (p.userId) this.speaking.delete(p.userId);
    this.emit();
  }

  private async ensureMic(): Promise<boolean> {
    if (this.stream) return true;
    if (this.mic === 'denied' || this.mic === 'unsupported') return false;
    this.mic = 'asking';
    this.emit();
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      const track = this.stream.getAudioTracks()[0];
      track.enabled = false;
      for (const p of this.peers.values()) await p.sender?.replaceTrack(track);
      this.mic = 'ready';
      this.emit();
      return true;
    } catch {
      this.mic = 'denied';
      this.emit();
      return false;
    }
  }

  private talking = false;
  private wantTalk = false;

  async startTalking() {
    this.wantTalk = true;
    if (!(await this.ensureMic()) || !this.wantTalk) return;
    const t = this.stream!.getAudioTracks()[0];
    t.enabled = true;
    this.talking = true;
    this.mic = 'talking';
    this.speaking.add(multiplayerClient.userId);
    this.socket?.emit('voice:speaking', { on: true });
    this.emit();
  }

  stopTalking() {
    this.wantTalk = false;
    if (!this.talking) return;
    this.talking = false;
    const t = this.stream?.getAudioTracks()[0];
    if (t) t.enabled = false;
    this.mic = 'ready';
    this.speaking.delete(multiplayerClient.userId);
    this.socket?.emit('voice:speaking', { on: false });
    this.emit();
  }

  setIncomingMuted(m: boolean) {
    this.incomingMuted = m;
    for (const p of this.peers.values()) p.audio.muted = m;
    this.emit();
  }

  get peerCount() {
    return this.peers.size;
  }
}

export const voice = new VoiceChat();

/** Komponentda ovoz holatini kuzatish */
export function useVoice(roomId: string | null, enabled: boolean) {
  const [, force] = useState(0);
  useEffect(() => voice.subscribe(() => force((x) => x + 1)), []);
  useEffect(() => {
    if (!enabled || !roomId) return;
    voice.join(roomId);
    return () => voice.leave();
  }, [roomId, enabled]);
  return voice;
}

/** Faqat kim gapirayotganini kuzatish (xonaga kirmaydi) */
export function useSpeaking(): Set<string> {
  const [, force] = useState(0);
  useEffect(() => voice.subscribe(() => force((x) => x + 1)), []);
  return voice.speaking;
}
