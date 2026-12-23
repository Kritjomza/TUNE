"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { BUILTIN_SPECTRUMS } from "@/data/spectrums";
import { sfx } from "@/lib/audio";
import { bgm } from "@/lib/bgm";
import {
  advanceAfterReveal,
  confirmPassToPsychic,
  createInitialGameState,
  endMatchNow,
  forceRevealNow,
  lockGuess,
  rerollCurrentCard,
  skipOpponentSteal,
  startNewMatch,
  submitOpponentSteal,
  submitPsychicClue,
} from "@/lib/gameEngine";
import { WavelengthPeerManager } from "@/lib/peer";
import { loadCustomCards, saveCustomCards } from "@/lib/randomizer";
import { PLAYER_COLORS, generateRoomCode } from "@/lib/scoring";
import { GameScreen } from "@/components/GameScreen";
import { HeaderBar } from "@/components/HeaderBar";
import { HomeScreen } from "@/components/HomeScreen";
import { HowToPlayModal } from "@/components/HowToPlayModal";
import { LobbyScreen } from "@/components/LobbyScreen";
import { TabletopBackdrop } from "@/components/TabletopBackdrop";
import { TopicDeckModal } from "@/components/TopicDeckModal";
import type {
  FloatingReaction,
  GameState,
  Language,
  PeerAction,
  ReactionId,
  RoomSettings,
  SpectrumCard,
  TeamId,
} from "@/types/game";

function createPlayerId(): string {
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function WavelengthApp() {
  const [lang, setLang] = useState<Language>("th");
  const [muted, setMuted] = useState(false);
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [playerName, setPlayerName] = useState("");
  const [localPlayerId] = useState<string>(() => createPlayerId());
  const [customCards, setCustomCards] = useState<SpectrumCard[]>([]);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isHost, setIsHost] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [howToOpen, setHowToOpen] = useState(false);
  const [decksOpen, setDecksOpen] = useState(false);
  const [initialJoinCode, setInitialJoinCode] = useState("");
  const [floatingReactions, setFloatingReactions] = useState<
    FloatingReaction[]
  >([]);

  const peerRef = useRef<WavelengthPeerManager | null>(null);
  const stateRef = useRef<GameState | null>(null);
  stateRef.current = gameState;

  const spawnFloatingReaction = useCallback(
    (reaction: ReactionId, senderName: string) => {
      const id = `rx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const xPercent = 20 + Math.random() * 60;
      setFloatingReactions((prev) => [
        ...prev.slice(-10),
        { id, reaction, senderName, xPercent },
      ]);
      setTimeout(() => {
        setFloatingReactions((prev) => prev.filter((item) => item.id !== id));
      }, 2100);
    },
    []
  );

  // Hydrate persisted preferences & optional ?join=CODE invite
  useEffect(() => {
    setMuted(sfx.isMuted());
    setBgmEnabled(bgm.isEnabled());
    setCustomCards(loadCustomCards());
    try {
      const savedName = window.localStorage.getItem("wavelength_player_name");
      if (savedName) setPlayerName(savedName);
      const savedLang = window.localStorage.getItem("wavelength_lang");
      if (savedLang === "en" || savedLang === "th") setLang(savedLang);
    } catch {
      // ignore
    }

    const params = new URLSearchParams(window.location.search);
    const joinParam = params.get("join");
    if (joinParam) {
      setInitialJoinCode(joinParam.trim().toUpperCase());
    }

    // Unlock & start BGM on the first user interaction (browser autoplay policy)
    const handleFirstGesture = () => {
      bgm.unlock();
      window.removeEventListener("pointerdown", handleFirstGesture);
      window.removeEventListener("keydown", handleFirstGesture);
    };
    window.addEventListener("pointerdown", handleFirstGesture, { passive: true });
    window.addEventListener("keydown", handleFirstGesture, { passive: true });

    // Pause BGM cleanly when user switches browser tabs
    const handleVisibility = () => {
      bgm.setDocumentHidden(document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("pointerdown", handleFirstGesture);
      window.removeEventListener("keydown", handleFirstGesture);
      document.removeEventListener("visibilitychange", handleVisibility);
      bgm.stop();
      peerRef.current?.destroy();
    };
  }, []);

  // Switch BGM mood smoothly between Home/Lobby ("menu") and Active Match ("game")
  const isPlayingMatch = gameState !== null && gameState.phase !== "lobby";
  useEffect(() => {
    bgm.setTrack(isPlayingMatch ? "game" : "menu");
  }, [isPlayingMatch]);

  const handlePlayerNameChange = (name: string) => {
    setPlayerName(name);
    try {
      window.localStorage.setItem("wavelength_player_name", name);
    } catch {
      // ignore
    }
  };

  const handleToggleLang = () => {
    const next: Language = lang === "th" ? "en" : "th";
    setLang(next);
    try {
      window.localStorage.setItem("wavelength_lang", next);
    } catch {
      // ignore
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    sfx.setMuted(next);
    setMuted(next);
    if (!next) sfx.playClick();
  };

  const handleToggleBgm = () => {
    const next = !bgmEnabled;
    bgm.setEnabled(next);
    setBgmEnabled(next);
    sfx.playClick();
  };

  const commitHostState = useCallback(
    (updater: (prev: GameState) => GameState) => {
      setGameState((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        if (next.connection === "online") {
          peerRef.current?.broadcastState(next);
        }
        return next;
      });
    },
    []
  );

  const handleHostPeerAction = useCallback(
    (action: PeerAction) => {
      switch (action.type) {
        case "JOIN": {
          commitHostState((prev) => {
            const existing = prev.players.find(
              (p) => p.id === action.player.id
            );
            if (existing) {
              return {
                ...prev,
                players: prev.players.map((p) =>
                  p.id === action.player.id
                    ? { ...p, name: action.player.name, connected: true }
                    : p
                ),
              };
            }
            const teamACount = prev.players.filter((p) => p.team === "A").length;
            const teamBCount = prev.players.filter((p) => p.team === "B").length;
            const autoTeam: TeamId = teamACount <= teamBCount ? "A" : "B";
            return {
              ...prev,
              players: [
                ...prev.players,
                {
                  id: action.player.id,
                  name: action.player.name || `Player ${prev.players.length + 1}`,
                  team: autoTeam,
                  color: PLAYER_COLORS[prev.players.length % PLAYER_COLORS.length],
                  score: 0,
                  isHost: false,
                  connected: true,
                },
              ],
            };
          });
          break;
        }
        case "UPDATE_PLAYER": {
          commitHostState((prev) => ({
            ...prev,
            players: prev.players.map((p) =>
              p.id === action.playerId
                ? {
                    ...p,
                    name: action.name ?? p.name,
                    team: action.team ?? p.team,
                  }
                : p
            ),
          }));
          break;
        }
        case "SYNC_DIAL": {
          setGameState((prev) => {
            if (!prev || prev.phase !== "guessing") return prev;
            if (prev.settings.gameMode === "ffa") return prev;
            return { ...prev, dialAngle: action.angle };
          });
          peerRef.current?.broadcastDialPreview(action.angle, action.playerId);
          break;
        }
        case "SUBMIT_CLUE": {
          commitHostState((prev) => {
            if (prev.psychicId !== action.playerId) return prev;
            return submitPsychicClue(prev, action.clue);
          });
          break;
        }
        case "REROLL_CARD": {
          commitHostState((prev) => {
            if (prev.psychicId !== action.playerId) return prev;
            return rerollCurrentCard(prev);
          });
          break;
        }
        case "LOCK_GUESS": {
          commitHostState((prev) =>
            lockGuess(prev, action.playerId, action.angle)
          );
          break;
        }
        case "SUBMIT_STEAL": {
          commitHostState((prev) => submitOpponentSteal(prev, action.side));
          break;
        }
        case "SKIP_STEAL": {
          commitHostState((prev) => skipOpponentSteal(prev));
          break;
        }
        case "FORCE_REVEAL": {
          commitHostState((prev) => forceRevealNow(prev));
          break;
        }
        case "NEXT_ROUND": {
          commitHostState((prev) => advanceAfterReveal(prev));
          break;
        }
        case "END_GAME": {
          commitHostState((prev) => endMatchNow(prev));
          break;
        }
        case "SYNC_CUSTOM_CARDS": {
          commitHostState((prev) => ({ ...prev, customCards: action.cards }));
          break;
        }
        case "SEND_REACTION": {
          sfx.playReactionPop();
          spawnFloatingReaction(action.reaction, action.senderName);
          peerRef.current?.broadcastReaction(
            action.reaction,
            action.senderName
          );
          break;
        }
        default:
          break;
      }
    },
    [commitHostState, spawnFloatingReaction]
  );

  const handleStartLocal = () => {
    peerRef.current?.destroy();
    peerRef.current = null;
    setConnectionError(null);
    setIsHost(true);

    const initial = createInitialGameState({
      connection: "local",
      roomCode: "LOCAL",
      hostPlayer: {
        id: localPlayerId,
        name: playerName.trim() || "Player 1",
      },
      customCards,
    });
    setGameState(initial);
  };

  const handleCreateOnline = async () => {
    setIsConnecting(true);
    setConnectionError(null);
    peerRef.current?.destroy();

    const code = generateRoomCode();
    const manager = new WavelengthPeerManager();
    peerRef.current = manager;

    const initial = createInitialGameState({
      connection: "online",
      roomCode: code,
      hostPlayer: {
        id: localPlayerId,
        name: playerName.trim() || "Host",
      },
      customCards,
    });

    try {
      await manager.hostRoom(code, {
        onReady: () => {
          setIsHost(true);
          setGameState(initial);
          setIsConnecting(false);
        },
        onAction: handleHostPeerAction,
        onGuestDisconnect: (pid) => {
          commitHostState((prev) => ({
            ...prev,
            players: prev.players.map((p) =>
              p.id === pid ? { ...p, connected: false } : p
            ),
          }));
        },
        onError: (msg) => {
          setConnectionError(msg);
          setIsConnecting(false);
        },
      });
    } catch {
      setIsConnecting(false);
    }
  };

  const handleJoinOnline = async (code: string) => {
    setIsConnecting(true);
    setConnectionError(null);
    peerRef.current?.destroy();

    const manager = new WavelengthPeerManager();
    peerRef.current = manager;

    try {
      await manager.joinRoom(
        code,
        {
          id: localPlayerId,
          name: playerName.trim() || "Guest",
        },
        {
          onConnected: () => {
            setIsHost(false);
            setIsConnecting(false);
          },
          onStateSync: (synced) => {
            setGameState(synced);
          },
          onDialPreview: (angle) => {
            setGameState((prev) => {
              if (!prev || prev.phase !== "guessing") return prev;
              return { ...prev, dialAngle: angle };
            });
          },
          onReaction: (reaction, senderName) => {
            sfx.playReactionPop();
            spawnFloatingReaction(reaction, senderName);
          },
          onDisconnect: () => {
            setGameState(null);
            setConnectionError(
              lang === "th"
                ? "โฮสต์ปิดห้องหรือหลุดการเชื่อมต่อ"
                : "Host closed the room or disconnected."
            );
          },
          onError: (msg) => {
            setConnectionError(msg);
            setIsConnecting(false);
          },
        }
      );
    } catch {
      setIsConnecting(false);
    }
  };

  const handleLeaveRoom = () => {
    peerRef.current?.destroy();
    peerRef.current = null;
    setGameState(null);
    setConnectionError(null);
  };

  const handleChangeCustomCards = (cards: SpectrumCard[]) => {
    setCustomCards(cards);
    saveCustomCards(cards);
    if (gameState) {
      if (gameState.connection === "local" || isHost) {
        commitHostState((prev) => ({ ...prev, customCards: cards }));
      } else {
        peerRef.current?.sendAction({ type: "SYNC_CUSTOM_CARDS", cards });
      }
    }
  };

  const handleUpdateSettings = (patch: Partial<RoomSettings>) => {
    commitHostState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleAddLocalPlayer = (name: string, team?: TeamId) => {
    commitHostState((prev) => {
      const teamACount = prev.players.filter((p) => p.team === "A").length;
      const teamBCount = prev.players.filter((p) => p.team === "B").length;
      const chosenTeam: TeamId = team ?? (teamACount <= teamBCount ? "A" : "B");
      return {
        ...prev,
        players: [
          ...prev.players,
          {
            id: createPlayerId(),
            name,
            team: chosenTeam,
            color: PLAYER_COLORS[prev.players.length % PLAYER_COLORS.length],
            score: 0,
            isHost: false,
            connected: true,
          },
        ],
      };
    });
  };

  const handleRenamePlayer = (playerId: string, name: string) => {
    const trimmed = name.trim().slice(0, 20);
    if (!trimmed) return;
    if (playerId === localPlayerId) {
      handlePlayerNameChange(trimmed);
    }
    if (gameState?.connection === "online" && !isHost) {
      peerRef.current?.sendAction({
        type: "UPDATE_PLAYER",
        playerId,
        name: trimmed,
      });
      return;
    }
    commitHostState((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === playerId ? { ...p, name: trimmed } : p
      ),
    }));
  };

  const handleRemoveLocalPlayer = (playerId: string) => {
    commitHostState((prev) => ({
      ...prev,
      players: prev.players.filter((p) => p.id !== playerId),
    }));
  };

  const handleSwitchTeam = (playerId: string, team: TeamId) => {
    if (gameState?.connection === "online" && !isHost) {
      peerRef.current?.sendAction({ type: "UPDATE_PLAYER", playerId, team });
      return;
    }
    commitHostState((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === playerId ? { ...p, team } : p
      ),
    }));
  };

  const handleRenameTeam = (team: TeamId, name: string) => {
    commitHostState((prev) => ({
      ...prev,
      teamNames: { ...prev.teamNames, [team]: name },
    }));
  };

  const handleStartGame = () => {
    commitHostState((prev) => startNewMatch(prev));
  };

  const handleConfirmPass = () => {
    commitHostState((prev) => confirmPassToPsychic(prev));
  };

  const handleRerollCard = () => {
    if (gameState?.connection === "online" && !isHost) {
      peerRef.current?.sendAction({
        type: "REROLL_CARD",
        playerId: localPlayerId,
      });
      return;
    }
    commitHostState((prev) => rerollCurrentCard(prev));
  };

  const handleSubmitClue = (clue: string) => {
    if (gameState?.connection === "online" && !isHost) {
      peerRef.current?.sendAction({
        type: "SUBMIT_CLUE",
        playerId: localPlayerId,
        clue,
      });
      return;
    }
    commitHostState((prev) => submitPsychicClue(prev, clue));
  };

  const handleDialChange = (angle: number) => {
    if (!gameState) return;
    if (gameState.connection === "online") {
      if (isHost) {
        setGameState((prev) => (prev ? { ...prev, dialAngle: angle } : prev));
        peerRef.current?.broadcastDialPreview(angle, localPlayerId);
      } else {
        peerRef.current?.sendAction({
          type: "SYNC_DIAL",
          playerId: localPlayerId,
          angle,
        });
      }
      return;
    }
    setGameState((prev) => (prev ? { ...prev, dialAngle: angle } : prev));
  };

  const handleLockGuess = (playerId: string, angle: number) => {
    if (gameState?.connection === "online" && !isHost) {
      peerRef.current?.sendAction({
        type: "LOCK_GUESS",
        playerId,
        angle,
      });
      return;
    }
    commitHostState((prev) => lockGuess(prev, playerId, angle));
  };

  const handleSubmitSteal = (side: "left" | "right") => {
    if (gameState?.connection === "online" && !isHost) {
      peerRef.current?.sendAction({
        type: "SUBMIT_STEAL",
        playerId: localPlayerId,
        side,
      });
      return;
    }
    commitHostState((prev) => submitOpponentSteal(prev, side));
  };

  const handleSkipSteal = () => {
    if (gameState?.connection === "online" && !isHost) {
      peerRef.current?.sendAction({
        type: "SKIP_STEAL",
        playerId: localPlayerId,
      });
      return;
    }
    commitHostState((prev) => skipOpponentSteal(prev));
  };

  const handleForceReveal = () => {
    if (gameState?.connection === "online" && !isHost) {
      peerRef.current?.sendAction({
        type: "FORCE_REVEAL",
        playerId: localPlayerId,
      });
      return;
    }
    commitHostState((prev) => forceRevealNow(prev));
  };

  const handleNextRound = () => {
    if (gameState?.connection === "online" && !isHost) {
      peerRef.current?.sendAction({
        type: "NEXT_ROUND",
        playerId: localPlayerId,
      });
      return;
    }
    commitHostState((prev) => advanceAfterReveal(prev));
  };

  const handleEndGame = () => {
    if (gameState?.connection === "online" && !isHost) {
      peerRef.current?.sendAction({
        type: "END_GAME",
        playerId: localPlayerId,
      });
      return;
    }
    commitHostState((prev) => endMatchNow(prev));
  };

  const handleBackToLobby = () => {
    commitHostState((prev) => ({
      ...prev,
      phase: "lobby",
      timerEndsAt: null,
    }));
  };

  const handleSendReaction = (reaction: ReactionId) => {
    const senderName =
      gameState?.connection === "online"
        ? playerName.trim() || (isHost ? "Host" : "Guest")
        : "";
    if (gameState?.connection === "online") {
      if (isHost) {
        spawnFloatingReaction(reaction, senderName);
        peerRef.current?.broadcastReaction(reaction, senderName);
      } else {
        peerRef.current?.sendAction({
          type: "SEND_REACTION",
          reaction,
          senderName,
        });
      }
    } else {
      spawnFloatingReaction(reaction, senderName);
    }
  };

  const localPlayerInRoom = gameState?.players.find(
    (p) => p.id === localPlayerId
  );

  return (
    <div className="relative flex min-h-dvh flex-col">
      <TabletopBackdrop
        phase={gameState?.phase ?? null}
        floatingReactions={floatingReactions}
      />

      <HeaderBar
        lang={lang}
        onToggleLang={handleToggleLang}
        muted={muted}
        onToggleMute={handleToggleMute}
        bgmEnabled={bgmEnabled}
        onToggleBgm={handleToggleBgm}
        roomCode={gameState?.roomCode}
        connection={gameState?.connection}
        currentPlayerName={localPlayerInRoom?.name}
        onRenameSelf={
          localPlayerInRoom
            ? (nextName) => handleRenamePlayer(localPlayerId, nextName)
            : undefined
        }
        onOpenHowTo={() => setHowToOpen(true)}
        onOpenDecks={() => setDecksOpen(true)}
        onLeaveRoom={gameState ? handleLeaveRoom : undefined}
      />

      <div className="flex-1">
        {!gameState ? (
          <HomeScreen
            lang={lang}
            playerName={playerName}
            onPlayerNameChange={handlePlayerNameChange}
            onStartLocal={handleStartLocal}
            onCreateOnline={handleCreateOnline}
            onJoinOnline={handleJoinOnline}
            onOpenDecks={() => setDecksOpen(true)}
            isConnecting={isConnecting}
            connectionError={connectionError}
            totalCardsCount={BUILTIN_SPECTRUMS.length + customCards.length}
            initialJoinCode={initialJoinCode}
          />
        ) : gameState.phase === "lobby" ? (
          <LobbyScreen
            state={gameState}
            lang={lang}
            localPlayerId={localPlayerId}
            isHost={isHost}
            onUpdateSettings={handleUpdateSettings}
            onAddLocalPlayer={handleAddLocalPlayer}
            onRemoveLocalPlayer={handleRemoveLocalPlayer}
            onRenamePlayer={handleRenamePlayer}
            onSwitchTeam={handleSwitchTeam}
            onRenameTeam={handleRenameTeam}
            onStartGame={handleStartGame}
            onOpenDecks={() => setDecksOpen(true)}
          />
        ) : (
          <GameScreen
            state={gameState}
            lang={lang}
            localPlayerId={localPlayerId}
            isHost={isHost}
            onConfirmPass={handleConfirmPass}
            onRerollCard={handleRerollCard}
            onSubmitClue={handleSubmitClue}
            onDialChange={handleDialChange}
            onLockGuess={handleLockGuess}
            onSubmitSteal={handleSubmitSteal}
            onSkipSteal={handleSkipSteal}
            onForceReveal={handleForceReveal}
            onNextRound={handleNextRound}
            onEndGame={handleEndGame}
            onPlayAgain={handleStartGame}
            onBackToLobby={handleBackToLobby}
            onSendReaction={handleSendReaction}
          />
        )}
      </div>

      <HowToPlayModal
        open={howToOpen}
        onClose={() => setHowToOpen(false)}
        lang={lang}
      />

      <TopicDeckModal
        open={decksOpen}
        onClose={() => setDecksOpen(false)}
        lang={lang}
        customCards={gameState?.customCards ?? customCards}
        onChangeCustomCards={handleChangeCustomCards}
      />
    </div>
  );
}
