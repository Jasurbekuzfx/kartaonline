/**
 * KARTA CLUB — Burkozel, Durak, Bura, Kozel, 108.
 * Ilova karkasi: pastki navigatsiya (5 bo'lim), lobby, o'yin stollari, do'kon, kunlik mukofot.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BotDifficulty } from './rules/burkozelRules';
import { BotSetupView } from './components/BotSetupView';
import { GameTableView } from './components/GameTableView';
import { CardGameTable } from './components/CardGameTable';
import { RulesView } from './components/RulesView';
import { SettingsView } from './components/SettingsView';
import { GAMES, GameId, TableGameId } from './games/types';
import { soundFX } from './utils/sound';
import { multiplayerClient, PublicRoomInfo, RemotePlayerProfile } from './utils/socketClient';
import { api, MeProvider, onServer, useMe } from './utils/api';
import type { GameInvite } from './shared/economy';
import { QUICK_STAKE } from './shared/economy';
import { BottomNav, GameSheet, GamesView, HomeView, Tab } from './components/home/HomeViews';
import { LobbyView, LobbyRoom } from './components/home/LobbyView';
import { ShopView } from './components/screens/ShopView';
import { RatingView } from './components/screens/RatingView';
import { FriendsView } from './components/screens/FriendsView';
import { ProfileView } from './components/screens/ProfileView';
import { DailyRewardModal } from './components/screens/DailyRewardModal';

type Overlay = null | 'LOBBY' | 'BOT_SETUP' | 'GAME_TABLE' | 'RULES' | 'SETTINGS' | 'SHOP';

interface ActiveTable {
  game: GameId;
  roomId: string;
  roomName: string;
  count: 2 | 3 | 4;
  stake: number;
  solo: boolean;
  isPairMode: boolean;
  online: boolean;
}

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {}
};

export default function App() {
  return (
    <MeProvider>
      <Shell />
    </MeProvider>
  );
}

function Shell() {
  const { me } = useMe();
  const [tab, setTab] = useState<Tab>('home');
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [sheetGame, setSheetGame] = useState<GameId | null>(null);
  const [game, setGame] = useState<GameId>(() => {
    const g = read('burkozel_game') as GameId | null;
    return g && g in GAMES ? g : 'burkozel';
  });
  const [table, setTable] = useState<ActiveTable | null>(null);
  const [showDaily, setShowDaily] = useState(false);
  const [dailyAutoShown, setDailyAutoShown] = useState(false);
  const [invite, setInvite] = useState<GameInvite | null>(null);
  const [rooms, setRooms] = useState<PublicRoomInfo[]>([]);

  const [playerName, setPlayerName] = useState(() => read('burkozel_player_name') || 'O‘yinchi');
  const [playerPhotoUrl, setPlayerPhotoUrl] = useState<string | null>(() => read('burkozel_player_photo'));
  const [onlinePlayers, setOnlinePlayers] = useState<RemotePlayerProfile[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoSortHand, setAutoSortHand] = useState(true);
  const [difficulty, setDifficulty] = useState<BotDifficulty>('ortacha');
  const [botCount, setBotCount] = useState<2 | 3 | 4>(4);
  const [botPair, setBotPair] = useState(false);

  // Har bir o'yinchining o'z xona kodi (do'stlar shu kod bilan kiradi)
  const [inviteCode] = useState<string>(() => {
    const saved = read('burkozel_invite_code');
    if (saved) return saved;
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    write('burkozel_invite_code', code);
    return code;
  });

  useEffect(() => {
    multiplayerClient.connect(playerName, playerPhotoUrl, setOnlinePlayers);
    return multiplayerClient.subscribeRooms(setRooms);
  }, []);

  // Serverdagi profil bilan ism/rasmni moslash
  useEffect(() => {
    if (!me) return;
    if (me.name !== playerName || (me.photoUrl ?? null) !== (playerPhotoUrl ?? null)) {
      api.updateProfile(playerName, playerPhotoUrl).catch(() => {});
    }
  }, [me?.userId]);

  // Kunlik sovg'a tayyor bo'lsa — bir marta o'zi ochiladi
  useEffect(() => {
    if (me && me.daily.canClaim && !dailyAutoShown) {
      setDailyAutoShown(true);
      setShowDaily(true);
    }
  }, [me, dailyAutoShown]);

  // Do'stdan o'yinga taklif
  useEffect(
    () =>
      onServer<GameInvite>('invite:received', (inv) => {
        soundFX.playSpecialCombo();
        setInvite(inv);
      }),
    []
  );

  const onlineCounts = useMemo(() => {
    const c: Partial<Record<GameId, number>> = {};
    for (const r of rooms) c[r.game] = (c[r.game] ?? 0) + 1;
    return c;
  }, [rooms]);

  const chooseGame = (g: GameId) => {
    setGame(g);
    write('burkozel_game', g);
  };

  const handleName = (n: string) => {
    setPlayerName(n);
    write('burkozel_player_name', n);
    api.updateProfile(n, playerPhotoUrl).catch(() => {});
    multiplayerClient.syncProfile(n, playerPhotoUrl, table?.roomId ?? null);
  };
  const handlePhoto = (url: string | null) => {
    setPlayerPhotoUrl(url);
    write('burkozel_player_photo', url);
    api.updateProfile(playerName, url).catch(() => {});
    multiplayerClient.syncProfile(playerName, url, table?.roomId ?? null);
  };

  // ---------- O'yinga kirish ----------
  const enterTable = (t: ActiveTable) => {
    setTable(t);
    setSheetGame(null);
    multiplayerClient.joinRoom(playerName, playerPhotoUrl, t.roomId);
    setOverlay('GAME_TABLE');
  };

  const joinRoom = (r: LobbyRoom) =>
    enterTable({
      game: r.game, roomId: `Xona #${r.id}`, roomName: r.name, count: r.maxPlayers, stake: r.stake,
      solo: false, isPairMode: r.isPairMode, online: true,
    });

  const startBots = (g: GameId, count: 2 | 3 | 4, pair = false) =>
    enterTable({
      game: g, roomId: g === 'burkozel' ? 'Xona 2841' : `Bot #${Math.random().toString(36).slice(2, 8)}`,
      roomName: `${GAMES[g].name} · botlar`, count, stake: 0, solo: true, isPairMode: pair, online: false,
    });

  const quickOnline = (g: GameId = game) =>
    joinRoom({ id: `TEZKOR-${g.toUpperCase()}-${QUICK_STAKE}`, name: `Tezkor ${GAMES[g].name}`, game: g, maxPlayers: GAMES[g].defaultCount, stake: QUICK_STAKE, isPairMode: g === 'kozel' });

  const exitTable = () => {
    multiplayerClient.syncProfile(playerName, playerPhotoUrl, null);
    const wasOnline = table?.online;
    setTable(null);
    setOverlay(wasOnline ? 'LOBBY' : null);
  };

  const acceptInvite = (inv: GameInvite) => {
    setInvite(null);
    chooseGame(inv.game);
    joinRoom({
      id: inv.roomId.replace(/^Xona #/, ''), name: inv.roomName || 'Do‘st xonasi', game: inv.game,
      maxPlayers: inv.count as 2 | 3 | 4, stake: inv.stake, isPairMode: inv.game === 'kozel',
    });
  };

  const openGame = (g: GameId) => {
    chooseGame(g);
    setSheetGame(g);
  };

  // ---------- Ko'rinish ----------
  const renderTab = () => {
    switch (tab) {
      case 'home':
        return (
          <HomeView
            onOpenDaily={() => setShowDaily(true)}
            onOpenShop={() => setOverlay('SHOP')}
            onOpenGame={openGame}
            onQuickOnline={() => quickOnline()}
            onQuickBots={() => startBots(game, GAMES[game].defaultCount)}
            onOpenProfile={() => setTab('profile')}
          />
        );
      case 'games':
        return <GamesView onOpenGame={openGame} onlineCounts={onlineCounts} onOpenShop={() => setOverlay('SHOP')} />;
      case 'rating':
        return <RatingView />;
      case 'friends':
        return <FriendsView onJoinInvite={acceptInvite} />;
      case 'profile':
        return <ProfileView onOpenSettings={() => setOverlay('SETTINGS')} onOpenShop={() => setOverlay('SHOP')} onEditPhoto={() => setOverlay('SETTINGS')} />;
    }
  };

  const renderOverlay = () => {
    switch (overlay) {
      case 'LOBBY':
        return <LobbyView game={game} inviteCode={inviteCode} onBack={() => setOverlay(null)} onJoin={joinRoom} onOpenShop={() => setOverlay('SHOP')} />;
      case 'SHOP':
        return <ShopView onBack={() => setOverlay(null)} />;
      case 'RULES':
        return <RulesView game={game} onBack={() => setOverlay(null)} />;
      case 'SETTINGS':
        return (
          <SettingsView
            playerName={playerName}
            playerPhotoUrl={playerPhotoUrl}
            soundEnabled={soundEnabled}
            autoSortHand={autoSortHand}
            onChangePlayerName={handleName}
            onChangePlayerPhoto={handlePhoto}
            onToggleSound={() => {
              soundFX.enabled = !soundEnabled;
              setSoundEnabled(!soundEnabled);
            }}
            onToggleAutoSort={() => setAutoSortHand((v) => !v)}
            onBack={() => setOverlay(null)}
          />
        );
      case 'BOT_SETUP':
        return (
          <BotSetupView
            game={game}
            difficulty={difficulty}
            playerCount={botCount}
            isPairMode={botPair}
            onChangeDifficulty={setDifficulty}
            onChangePlayerCount={setBotCount}
            onChangePairMode={setBotPair}
            onStartGame={() => startBots(game, botCount, botPair && botCount === 4)}
            onBack={() => setOverlay(null)}
          />
        );
      case 'GAME_TABLE':
        if (!table) return null;
        if (table.game !== 'burkozel') {
          return (
            <CardGameTable
              key={table.roomId}
              roomId={table.roomId}
              roomName={table.roomName}
              game={table.game as TableGameId}
              playerCount={table.count}
              stake={table.stake}
              solo={table.solo}
              playerName={playerName}
              playerPhotoUrl={playerPhotoUrl}
              onExit={exitTable}
            />
          );
        }
        return (
          <GameTableView
            key={table.roomId}
            roomTitle={table.roomId}
            roomName={table.roomName}
            stake={table.stake}
            playerName={playerName}
            playerPhotoUrl={playerPhotoUrl}
            onlinePlayers={onlinePlayers}
            currentUserId={multiplayerClient.userId}
            playerCount={table.count}
            isPairMode={table.isPairMode}
            difficulty={difficulty}
            autoSortHand={autoSortHand}
            isOnline={table.online}
            onChangePlayerPhoto={handlePhoto}
            onExitToMenu={exitTable}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#04080C] text-[#F5F7FA] flex items-center justify-center sm:p-6 overflow-hidden">
      <main className="relative w-full sm:w-[412px] h-[100dvh] sm:h-[820px] sm:max-h-[94vh] kc-bg sm:rounded-[38px] sm:border sm:border-[#293743] shadow-[0_20px_60px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col shrink-0">
        <AnimatePresence mode="wait">
          {overlay ? (
            <motion.div key={`o-${overlay}`} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.2 }} className="relative w-full flex-1 min-h-0 flex flex-col">
              {renderOverlay()}
            </motion.div>
          ) : (
            <motion.div key={`t-${tab}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="relative flex-1 min-h-0 flex flex-col">
              <div className="flex-1 min-h-0">{renderTab()}</div>
            </motion.div>
          )}
        </AnimatePresence>
        {!overlay && <BottomNav tab={tab} onChange={setTab} friendBadge={me?.friendRequests ?? 0} />}

        {sheetGame && !overlay && (
          <GameSheet
            game={sheetGame}
            onClose={() => setSheetGame(null)}
            onOnline={() => {
              setSheetGame(null);
              setOverlay('LOBBY');
            }}
            onBots={() => {
              const g = sheetGame;
              setSheetGame(null);
              setBotCount(GAMES[g].defaultCount);
              setOverlay('BOT_SETUP');
            }}
            onRules={() => {
              setSheetGame(null);
              setOverlay('RULES');
            }}
          />
        )}

        {showDaily && <DailyRewardModal onClose={() => setShowDaily(false)} />}

        {invite && tab !== 'friends' && overlay !== 'GAME_TABLE' && (
          <div className="absolute top-3 left-3 right-3 z-50 kc-card-glow p-3 flex items-center gap-3">
            <div className="text-2xl">🃏</div>
            <div className="flex-1 text-[13px] font-semibold">
              <b>{invite.fromName}</b> sizni {GAMES[invite.game].name} o‘yiniga taklif qildi
            </div>
            <button type="button" onClick={() => acceptInvite(invite)} className="px-3 h-9 kc-btn-green text-xs cursor-pointer">Qo‘shilish</button>
            <button type="button" onClick={() => setInvite(null)} aria-label="Yopish" className="px-2 h-9 kc-btn-ghost text-xs cursor-pointer">✕</button>
          </div>
        )}
      </main>
    </div>
  );
}
