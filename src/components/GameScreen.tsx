"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  FastForward,
  Flag,
  Lock,
  Mic,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  Sparkles,
  Trophy,
} from "lucide-react";
import { sfx } from "@/lib/audio";
import { UI_TEXT } from "@/lib/i18n";
import { getActiveDialGuessers, getFfaGuessers } from "@/lib/gameEngine";
import { PassDeviceOverlay } from "@/components/PassDeviceOverlay";
import { ReactionBar } from "@/components/ReactionStickers";
import { ScoreboardBar } from "@/components/ScoreboardBar";
import { SpectrumCard } from "@/components/SpectrumCard";
import { InkStamp, WashiTape } from "@/components/StationeryDecor";
import { type DialMarker, WavelengthDial } from "@/components/WavelengthDial";
import type { GameState, Language, ReactionId } from "@/types/game";

interface GameScreenProps {
  state: GameState;
  lang: Language;
  localPlayerId: string;
  isHost: boolean;
  onConfirmPass: () => void;
  onRerollCard: () => void;
  onSubmitClue: (clue: string) => void;
  onDialChange: (angle: number) => void;
  onLockGuess: (playerId: string, angle: number) => void;
  onSubmitSteal: (side: "left" | "right") => void;
  onSkipSteal: () => void;
  onForceReveal: () => void;
  onNextRound: () => void;
  onEndGame: () => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onSendReaction: (reaction: ReactionId) => void;
}

export function GameScreen({
  state,
  lang,
  localPlayerId,
  isHost,
  onConfirmPass,
  onRerollCard,
  onSubmitClue,
  onDialChange,
  onLockGuess,
  onSubmitSteal,
  onSkipSteal,
  onForceReveal,
  onNextRound,
  onEndGame,
  onPlayAgain,
  onBackToLobby,
  onSendReaction,
}: GameScreenProps) {
  const t = UI_TEXT[lang];
  const [clueDraft, setClueDraft] = useState("");
  const [isPeekingLocal, setIsPeekingLocal] = useState(false);
  const [localAngle, setLocalAngle] = useState(90);
  const [showStamp, setShowStamp] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const revealedRoundRef = useRef<number>(-1);
  const gameOverCelebratedRef = useRef(false);
  const expiredCalledRef = useRef<number | null>(null);

  const psychic = state.players.find((p) => p.id === state.psychicId);
  const isOnline = state.connection === "online";
  const me = state.players.find((p) => p.id === localPlayerId);
  const isMePsychic = !isOnline || state.psychicId === localPlayerId;

  const ffaGuessers = useMemo(() => getFfaGuessers(state), [state]);
  const { guessers: activeDialGuessers, isSoloTeamFallback } = useMemo(
    () => getActiveDialGuessers(state),
    [state]
  );

  const currentLocalFfaGuesser =
    !isOnline && state.settings.gameMode === "ffa"
      ? ffaGuessers[state.localFfaTurnIndex]
      : null;

  const hasMyFfaLocked =
    isOnline &&
    state.settings.gameMode === "ffa" &&
    Boolean(state.ffaGuesses[localPlayerId]?.locked);

  // Reset local dial to center when starting a new guessing round (or next local FFA guesser)
  useEffect(() => {
    if (state.phase === "guessing" && state.settings.gameMode === "ffa") {
      setLocalAngle(90);
    }
  }, [
    state.phase,
    state.roundNumber,
    state.localFfaTurnIndex,
    state.settings.gameMode,
  ]);

  // Sync shared dial angle in non-FFA modes (and on steal/reveal phases)
  useEffect(() => {
    if (
      state.phase === "opponent_steal" ||
      state.phase === "reveal" ||
      (state.phase === "guessing" && state.settings.gameMode !== "ffa")
    ) {
      setLocalAngle(state.dialAngle);
    }
  }, [state.phase, state.settings.gameMode, state.dialAngle]);

  useEffect(() => {
    if (state.phase === "psychic_clue") {
      setClueDraft("");
      setIsPeekingLocal(false);
    }
  }, [state.phase, state.roundNumber]);

  const handleTimerExpired = useCallback(() => {
    if (state.connection === "online" && !isHost) return;
    if (state.phase === "psychic_clue") {
      onSubmitClue(
        clueDraft.trim() ||
          (lang === "th" ? "🗣️ บอกคำใบ้ด้วยเสียง" : "🗣️ Spoken Clue")
      );
    } else if (state.phase === "guessing") {
      if (state.settings.gameMode === "ffa") {
        onForceReveal();
      } else {
        onLockGuess(localPlayerId, localAngle);
      }
    }
  }, [
    state.connection,
    state.phase,
    state.settings.gameMode,
    isHost,
    clueDraft,
    lang,
    localPlayerId,
    localAngle,
    onSubmitClue,
    onForceReveal,
    onLockGuess,
  ]);

  // Single authoritative countdown timer (fixes duplicate ticks & double expiry)
  useEffect(() => {
    if (!state.timerEndsAt) {
      setSecondsLeft(null);
      return;
    }

    const endsAt = state.timerEndsAt;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSecondsLeft((prev) => {
        if (prev !== rem && rem > 0 && rem <= 5) {
          sfx.playTimerTick(rem <= 3);
        }
        return rem;
      });
      if (rem === 0 && expiredCalledRef.current !== endsAt) {
        expiredCalledRef.current = endsAt;
        handleTimerExpired();
      }
    };

    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [state.timerEndsAt, handleTimerExpired]);

  // Dramatic Shutter Reveal choreography + Bullseye confetti cannon
  useEffect(() => {
    if (state.phase === "reveal" && state.revealResult) {
      if (revealedRoundRef.current !== state.roundNumber) {
        revealedRoundRef.current = state.roundNumber;
        setShowStamp(false);
        sfx.playPaperSlide(0.28);

        const pts = state.revealResult.pointsAwarded;
        const timer1 = setTimeout(() => {
          sfx.playReveal(pts);
          sfx.playStamp();
          setShowStamp(true);

          if (pts === 4) {
            confetti({
              particleCount: 95,
              spread: 80,
              origin: { y: 0.56 },
              colors: ["#FF6B5B", "#FFD166", "#2FA376", "#3E95E5", "#8C68D3"],
              scalar: 1.0,
              ticks: 190,
            });
          } else if (pts === 3) {
            confetti({
              particleCount: 35,
              spread: 55,
              origin: { y: 0.62 },
              colors: ["#FFD166", "#3E95E5", "#2FA376"],
              scalar: 0.82,
              ticks: 130,
            });
          }
        }, 420);

        return () => clearTimeout(timer1);
      }
    } else {
      setShowStamp(false);
    }
  }, [state.phase, state.roundNumber, state.revealResult]);

  // Victory fanfare + side confetti cannons on Game Over
  useEffect(() => {
    if (state.phase === "game_over") {
      if (!gameOverCelebratedRef.current) {
        gameOverCelebratedRef.current = true;
        sfx.playVictoryFanfare();
        confetti({
          particleCount: 70,
          angle: 60,
          spread: 60,
          origin: { x: 0.08, y: 0.65 },
          colors: ["#FF6B5B", "#FFD166", "#2FA376", "#3E95E5"],
        });
        confetti({
          particleCount: 70,
          angle: 120,
          spread: 60,
          origin: { x: 0.92, y: 0.65 },
          colors: ["#FF6B5B", "#FFD166", "#2FA376", "#3E95E5"],
        });
      }
    } else {
      gameOverCelebratedRef.current = false;
    }
  }, [state.phase]);

  const canMoveDial = useMemo(() => {
    if (state.phase !== "guessing") return false;
    if (!isOnline) return true;
    if (state.settings.gameMode === "ffa") {
      return !isMePsychic && !hasMyFfaLocked;
    }
    return activeDialGuessers.some((g) => g.id === localPlayerId);
  }, [
    state.phase,
    isOnline,
    state.settings.gameMode,
    isMePsychic,
    hasMyFfaLocked,
    activeDialGuessers,
    localPlayerId,
  ]);

  const canSubmitSteal = useMemo(() => {
    if (state.phase !== "opponent_steal") return false;
    if (!isOnline) return true;
    return me?.team !== state.activeTeam;
  }, [state.phase, isOnline, me?.team, state.activeTeam]);

  const shutterOpen =
    state.phase === "reveal" ||
    state.phase === "game_over" ||
    (state.phase === "psychic_clue" &&
      (isOnline ? isMePsychic : isPeekingLocal));

  const ffaMarkers: DialMarker[] = useMemo(() => {
    if (state.phase !== "reveal" || state.settings.gameMode !== "ffa") {
      return [];
    }
    return ffaGuessers
      .map((g) => {
        const guess = state.ffaGuesses[g.id];
        if (!guess) return null;
        return {
          id: g.id,
          name: g.name,
          color: g.color,
          angle: guess.angle,
          points: state.revealResult?.ffaScores?.[g.id] ?? 0,
        };
      })
      .filter(Boolean) as DialMarker[];
  }, [
    state.phase,
    state.settings.gameMode,
    ffaGuessers,
    state.ffaGuesses,
    state.revealResult,
  ]);

  const handleLocalDialMove = (nextAngle: number) => {
    setLocalAngle(nextAngle);
    if (state.settings.gameMode !== "ffa") {
      onDialChange(nextAngle);
    }
  };

  const handleClueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clueDraft.trim()) return;
    sfx.playLockIn();
    setIsPeekingLocal(false);
    onSubmitClue(clueDraft.trim());
  };

  const handleSpokenClueSubmit = () => {
    sfx.playLockIn();
    setIsPeekingLocal(false);
    onSubmitClue(
      lang === "th" ? "🗣️ บอกคำใบ้ด้วยเสียง" : "🗣️ Spoken Clue"
    );
  };

  const activeTeamName =
    state.activeTeam === "A" ? state.teamNames.A : state.teamNames.B;
  const opposingTeamName =
    state.activeTeam === "A" ? state.teamNames.B : state.teamNames.A;
  const guesserNamesList = activeDialGuessers.map((g) => g.name).join(", ");

  // Phase stepper steps
  const showStealStep =
    state.settings.gameMode === "teams" &&
    state.settings.enableSteal &&
    !isSoloTeamFallback;

  const steps = useMemo(() => {
    const base = [
      {
        id: "psychic_clue",
        label: lang === "th" ? "1. ใบ้คำ" : "1. Clue",
      },
      {
        id: "guessing",
        label: lang === "th" ? "2. หมุนเข็ม" : "2. Dial",
      },
    ];
    if (showStealStep) {
      base.push({
        id: "opponent_steal",
        label: lang === "th" ? "3. แย่งแต้ม" : "3. Steal",
      });
    }
    base.push({
      id: "reveal",
      label: showStealStep
        ? lang === "th"
          ? "4. เฉลย"
          : "4. Reveal"
        : lang === "th"
        ? "3. เฉลย"
        : "3. Reveal",
    });
    return base;
  }, [lang, showStealStep]);

  const currentStepIndex = Math.max(
    0,
    steps.findIndex((s) => s.id === state.phase)
  );

  // Crystal-clear role banner tailored to THIS player's exact role right now
  const roleBanner = useMemo(() => {
    if (state.phase === "psychic_clue") {
      if (isMePsychic) {
        return {
          tone: "amber" as const,
          badge: lang === "th" ? "ตาคุณเป็น ผู้ใบ้" : "YOU ARE THE PSYCHIC",
          text: isOnline
            ? lang === "th"
              ? "ดูโซนสีบนหน้าปัด (มีแค่คุณที่เห็น) แล้วส่งคำใบ้ 1 คำ/วลี!"
              : "Only you see the colored target — give 1 clue to guide the dial!"
            : lang === "th"
            ? `${psychic?.name ?? "ผู้ใบ้"} กดค้างเพื่อแอบดูเป้า แล้วส่งคำใบ้!`
            : `${psychic?.name ?? "Psychic"}: Hold to peek at the target, then give a clue!`,
        };
      }
      return {
        tone: "neutral" as const,
        badge: lang === "th" ? "รอผู้ใบ้" : "WAITING FOR CLUE",
        text:
          lang === "th"
            ? `กำลังรอ ${psychic?.name ?? "ผู้ใบ้"} ดูเป้าและคิดคำใบ้...`
            : `Waiting for ${psychic?.name ?? "Psychic"} to peek and send a clue...`,
      };
    }

    if (state.phase === "guessing") {
      if (canMoveDial) {
        return {
          tone: "emerald" as const,
          badge: lang === "th" ? "ตาคุณ หมุนเข็ม!" : "YOUR TURN TO DIAL!",
          text: isSoloTeamFallback
            ? lang === "th"
              ? `ทีมผู้ใบ้มี 1 คน — ลากเข็มให้ตรงใจ ${psychic?.name ?? "ผู้ใบ้"} แล้วกดล็อกเลย!`
              : `Solo team round — drag the needle to match ${psychic?.name ?? "Psychic"} and lock in!`
            : lang === "th"
            ? "ลากเข็มไปยังจุดที่คิดว่าเป็นคำตอบ แล้วกดปุ่มล็อกคำตอบได้เลย!"
            : "Drag the needle to match the clue, then hit Lock In!",
        };
      }
      if (isOnline && isMePsychic) {
        return {
          tone: "amber" as const,
          badge: lang === "th" ? "คุณคือ ผู้ใบ้" : "YOU ARE THE PSYCHIC",
          text:
            lang === "th"
              ? `นั่งลุ้นดู ${guesserNamesList || "เพื่อน"} หมุนเข็ม (ห้ามแอบบอกใบ้เพิ่มนะ!)`
              : `Watch ${guesserNamesList || "your team"} tune the dial — keep a poker face!`,
        };
      }
      if (hasMyFfaLocked) {
        return {
          tone: "emerald" as const,
          badge: lang === "th" ? "ล็อกคำตอบแล้ว" : "LOCKED IN",
          text:
            lang === "th"
              ? "รอเพื่อนคนอื่นล็อกคำตอบให้ครบ..."
              : "Waiting for other players to lock in...",
        };
      }
      return {
        tone: "neutral" as const,
        badge:
          lang === "th"
            ? `ตาของ ${activeTeamName}`
            : `${activeTeamName}'S TURN`,
        text:
          lang === "th"
            ? `${guesserNamesList || activeTeamName} กำลังหมุนเข็ม... (เดี๋ยวตาทีมคุณทายซ้าย/ขวาแย่งแต้ม!)`
            : `${guesserNamesList || activeTeamName} is tuning the dial... (your steal call is next!)`,
      };
    }

    if (state.phase === "opponent_steal") {
      if (canSubmitSteal) {
        return {
          tone: "coral" as const,
          badge:
            lang === "th"
              ? `ตา ${opposingTeamName} แย่งแต้ม!`
              : `${opposingTeamName} STEAL!`,
          text:
            lang === "th"
              ? "คิดว่าเป้าจริงอยู่ฝั่ง ซ้าย หรือ ขวา ของเข็มนี้? (ทายถูกได้ +1 แต้ม!)"
              : "Is the hidden target LEFT or RIGHT of the needle? (+1 bonus pt!)",
        };
      }
      return {
        tone: "neutral" as const,
        badge: lang === "th" ? "รอฝั่งตรงข้ามแย่งแต้ม" : "OPPONENT STEAL",
        text:
          lang === "th"
            ? `กำลังรอทีม ${opposingTeamName} เลือกว่าเป้าอยู่ซ้ายหรือขวา...`
            : `Waiting for ${opposingTeamName} to call Left or Right...`,
      };
    }

    // reveal
    return {
      tone: "emerald" as const,
      badge: lang === "th" ? "เปิดม่านเฉลย!" : "SHUTTER REVEAL!",
      text:
        lang === "th"
          ? `สรุปคะแนนรอบที่ ${state.roundNumber} — พร้อมแล้วกดไปรอบถัดไปได้เลย`
          : `Round ${state.roundNumber} scored — hit Next Round when ready!`,
    };
  }, [
    state.phase,
    state.roundNumber,
    isMePsychic,
    isOnline,
    lang,
    psychic?.name,
    canMoveDial,
    isSoloTeamFallback,
    guesserNamesList,
    hasMyFfaLocked,
    activeTeamName,
    opposingTeamName,
    canSubmitSteal,
  ]);

  const bannerToneClasses = {
    emerald: "border-[#2FA376]/50 bg-[#DFF6EC] text-[#175B40]",
    amber: "border-[#F5B027]/55 bg-[#FFF4D6] text-[#7D4F00]",
    coral: "border-[#FF6B5B]/55 bg-[#FFE8E4] text-[#A83226]",
    neutral: "border-[#38312B]/16 bg-[#FAF6ED] text-[#4A423B]",
  }[roleBanner.tone];

  const badgeToneClasses = {
    emerald: "bg-[#2FA376] text-white",
    amber: "bg-[#E59710] text-white",
    coral: "bg-[#FF6B5B] text-white",
    neutral: "bg-[#38312B]/12 text-[#27221E]",
  }[roleBanner.tone];

  // GAME OVER CELEBRATION PODIUM
  if (state.phase === "game_over") {
    const sortedPlayers = [...state.players].sort((a, b) => b.score - a.score);
    return (
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="paper-sheet relative rounded-3xl p-6 text-center sm:p-8"
        >
          <WashiTape
            color="butter"
            rotate={-2}
            className="absolute -top-3 left-1/2 -translate-x-1/2 h-5 w-24"
          />

          <motion.div
            animate={{ rotate: [-4, 4, -4] }}
            transition={{ repeat: Infinity, duration: 2.8, ease: "easeInOut" }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFD166] text-[#8F5900] shadow-[0_4px_0_#C4820E]"
          >
            <Trophy className="h-8 w-8" />
          </motion.div>

          <h1 className="mt-4 font-display text-3xl font-bold text-[#27221E] sm:text-4xl">
            {t.gameOverTitle}
          </h1>

          <div className="mt-3">
            <InkStamp label={state.winnerText ?? "GG!"} tone="green" />
          </div>

          {state.settings.gameMode === "teams" && (
            <div className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-3.5">
              <div className="rounded-2xl border-2 border-[#2FA376] bg-[#DFF6EC]/70 p-4">
                <div className="text-xs font-bold text-[#1D6B4C]">
                  {state.teamNames.A}
                </div>
                <div className="mt-1 font-display text-4xl font-bold tabular-nums text-[#27221E]">
                  {state.teamScores.A}
                </div>
              </div>
              <div className="rounded-2xl border-2 border-[#FF6B5B] bg-[#FFE8E4]/75 p-4">
                <div className="text-xs font-bold text-[#C43C2E]">
                  {state.teamNames.B}
                </div>
                <div className="mt-1 font-display text-4xl font-bold tabular-nums text-[#27221E]">
                  {state.teamScores.B}
                </div>
              </div>
            </div>
          )}

          {state.settings.gameMode === "ffa" && (
            <div className="mx-auto mt-6 max-w-md space-y-2 text-left">
              {sortedPlayers.map((p, idx) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between rounded-2xl border-[1.5px] px-4 py-2.5 text-sm ${
                    idx === 0
                      ? "border-[#F5B027] bg-[#FFF4D6]/80"
                      : "border-[#38312B]/14 bg-[#FFFFFF]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-[#93877C]">
                      #{idx + 1}
                    </span>
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <span className="font-bold text-[#27221E]">{p.name}</span>
                  </div>
                  <span className="font-display text-xl font-bold tabular-nums text-[#27221E]">
                    {p.score} {t.pointsUnit}
                  </span>
                </div>
              ))}
            </div>
          )}

          {state.settings.gameMode === "coop" && (
            <div className="mx-auto mt-6 max-w-xs rounded-2xl border-2 border-[#2FA376] bg-[#DFF6EC]/70 p-4">
              <div className="font-display text-4xl font-bold tabular-nums text-[#27221E]">
                {state.coopScore} / {state.settings.targetScore}
              </div>
              <div className="text-xs font-bold text-[#1D6B4C]">
                {t.pointsUnit}
              </div>
            </div>
          )}

          {(!isOnline || isHost) && (
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  sfx.playLockIn();
                  onPlayAgain();
                }}
                className="game-btn btn-emerald inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 font-hand text-base font-bold"
              >
                <RotateCcw className="h-4 w-4" />
                {t.playAgain}
              </button>
              <button
                type="button"
                onClick={() => {
                  sfx.playClick();
                  onBackToLobby();
                }}
                className="btn-paper inline-flex items-center gap-2 rounded-2xl px-5 py-3.5 font-hand text-sm font-bold"
              >
                <Settings className="h-4 w-4" />
                {t.backToLobby}
              </button>
            </div>
          )}

          {state.history.length > 0 && (
            <div className="mt-8 border-t border-[#38312B]/12 pt-5 text-left">
              <h3 className="mb-3 font-hand text-sm font-bold text-[#5E554D]">
                {t.roundHistory}
              </h3>
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {state.history.map((item) => (
                  <div
                    key={item.roundNumber}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#38312B]/12 bg-[#FAF6ED] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-[#93877C]">
                        R{item.roundNumber}
                      </span>{" "}
                      <span className="font-bold text-[#27221E]">
                        {lang === "th"
                          ? `${item.card.leftTh} ↔ ${item.card.rightTh}`
                          : `${item.card.leftEn} ↔ ${item.card.rightEn}`}
                      </span>
                      <div className="mt-0.5 text-[#5E554D]">
                        {item.psychicName}: “{item.clue}”
                      </div>
                    </div>
                    <span
                      className={`rounded-xl px-2.5 py-1 font-display font-bold tabular-nums ${
                        item.pointsAwarded === 4
                          ? "bg-[#FFE8E4] text-[#D64536]"
                          : item.pointsAwarded >= 2
                          ? "bg-[#DFF6EC] text-[#207A57]"
                          : "bg-[#EAE1CE] text-[#5E554D]"
                      }`}
                    >
                      +{item.pointsAwarded}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </main>
    );
  }

  // PASS TO PSYCHIC PRIVACY CURTAIN (Local Mode)
  if (state.phase === "pass_to_psychic") {
    return (
      <main className="mx-auto max-w-4xl space-y-4 px-4 pb-14 pt-4 sm:px-6">
        <ScoreboardBar
          state={state}
          lang={lang}
          secondsLeft={secondsLeft}
        />
        <PassDeviceOverlay
          lang={lang}
          psychicName={psychic?.name ?? "Psychic"}
          teamLabel={
            state.settings.gameMode === "teams" ? activeTeamName : undefined
          }
          onConfirm={onConfirmPass}
        />
      </main>
    );
  }

  // ACTIVE GAME TABLETOP COCKPIT
  return (
    <main className="mx-auto max-w-6xl px-3.5 pb-12 pt-3 sm:px-6 lg:pt-4">
      {/* Compact Visual Round Stepper */}
      <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        {steps.map((step, idx) => {
          const isActive = idx === currentStepIndex;
          const isDone = idx < currentStepIndex;
          return (
            <React.Fragment key={step.id}>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition-all sm:text-xs ${
                  isActive
                    ? "bg-[#27221E] text-[#FAF6ED] shadow-xs"
                    : isDone
                    ? "bg-[#DFF6EC] text-[#207A57]"
                    : "bg-[#F5EFE2] text-[#93877C]"
                }`}
              >
                {isDone && <Check className="h-3 w-3" />}
                {step.label}
              </span>
              {idx < steps.length - 1 && (
                <span className="text-xs font-bold text-[#CFC4B2]">→</span>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Crystal-Clear Role & Action Callout Banner */}
      <div
        className={`mb-4 flex flex-wrap items-center justify-center gap-2 rounded-2xl border-[1.5px] px-4 py-2.5 text-center shadow-xs ${bannerToneClasses}`}
      >
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${badgeToneClasses}`}
        >
          {roleBanner.badge}
        </span>
        <span className="font-hand text-sm font-bold sm:text-base">
          {roleBanner.text}
        </span>
      </div>

      {/* Mobile / Portrait iPad Scoreboard */}
      <div className="mb-4 lg:hidden">
        <ScoreboardBar
          state={state}
          lang={lang}
          secondsLeft={secondsLeft}
          compact
        />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1.22fr_0.78fr] lg:gap-7">
        {/* LEFT / MAIN STAGE: Spectrum Card + Centerpiece Dial */}
        <section className="space-y-3.5 sm:space-y-4">
          {state.currentCard && (
            <SpectrumCard card={state.currentCard} lang={lang} />
          )}

          {/* Mobile/Tablet Clue Ribbon */}
          {state.clue && state.phase !== "psychic_clue" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="paper-sheet-warm mx-auto flex max-w-[560px] flex-col items-center rounded-2xl border-[#F5B027]/40 bg-[#FFF9E8] px-4 py-2.5 text-center lg:hidden"
            >
              <span className="text-[11px] font-bold text-[#B5720C]">
                {t.clueLabel} ({psychic?.name})
              </span>
              <span className="mt-0.5 font-hand text-xl font-bold text-[#27221E] sm:text-2xl">
                “{state.clue}”
              </span>
            </motion.div>
          )}

          {/* Centerpiece Tactile Dial */}
          <div className="pt-0.5">
            <WavelengthDial
              angle={localAngle}
              targetAngle={state.targetAngle}
              shutterOpen={shutterOpen}
              interactive={canMoveDial}
              onAngleChange={handleLocalDialMove}
              leftLabel={
                state.currentCard
                  ? lang === "th"
                    ? state.currentCard.leftTh
                    : state.currentCard.leftEn
                  : undefined
              }
              rightLabel={
                state.currentCard
                  ? lang === "th"
                    ? state.currentCard.rightTh
                    : state.currentCard.rightEn
                  : undefined
              }
              markers={ffaMarkers}
              highlightBullseye={
                state.phase === "reveal" &&
                state.revealResult?.pointsAwarded === 4
              }
            />

            {/* Clear Point Zone Legend when shutter is open */}
            {shutterOpen && (
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold text-[#5E554D]">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE8E4] px-2.5 py-0.5 text-[#C43C2E]">
                  <span className="h-2 w-2 rounded-full bg-[#FF645B]" />
                  {lang === "th" ? "กลางเป๊ะ 4 แต้ม" : "Bullseye 4 pts"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0DB] px-2.5 py-0.5 text-[#B5650C]">
                  <span className="h-2 w-2 rounded-full bg-[#FF9F43]" />
                  {lang === "th" ? "ใกล้เคียง 3 แต้ม" : "Close 3 pts"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF8DB] px-2.5 py-0.5 text-[#9B7208]">
                  <span className="h-2 w-2 rounded-full bg-[#FFD166]" />
                  {lang === "th" ? "ขอบนอก 2 แต้ม" : "Outer 2 pts"}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT / SIDE GAME CONSOLE */}
        <aside className="mx-auto flex w-full max-w-[560px] flex-col gap-4 lg:max-w-none">
          {/* Desktop Scoreboard */}
          <div className="hidden lg:block">
            <ScoreboardBar
              state={state}
              lang={lang}
              secondsLeft={secondsLeft}
            />
          </div>

          {/* Desktop Clue Ribbon */}
          {state.clue && state.phase !== "psychic_clue" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="hidden flex-col items-center rounded-2xl border-[1.5px] border-[#F5B027]/45 bg-[#FFF9E8] px-5 py-3 text-center shadow-xs lg:flex"
            >
              <span className="text-[11px] font-bold text-[#B5720C]">
                {t.clueLabel} ({psychic?.name})
              </span>
              <span className="mt-0.5 font-hand text-2xl font-bold text-[#27221E]">
                “{state.clue}”
              </span>
            </motion.div>
          )}

          {/* Phase Control Deck */}
          <div className="paper-sheet relative rounded-3xl p-4 sm:p-5">
            <AnimatePresence mode="wait">
              {/* PHASE: PSYCHIC CLUE */}
              {state.phase === "psychic_clue" && (
                <motion.div
                  key="phase-clue"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                >
                  {isMePsychic ? (
                    <form onSubmit={handleClueSubmit} className="space-y-3.5">
                      {!isOnline && (
                        <button
                          type="button"
                          onPointerDown={() => {
                            sfx.playPaperSlide(0.14);
                            setIsPeekingLocal(true);
                          }}
                          onPointerUp={() => {
                            sfx.playPaperSlide(0.12);
                            setIsPeekingLocal(false);
                          }}
                          onPointerLeave={() => {
                            if (isPeekingLocal) {
                              sfx.playPaperSlide(0.12);
                              setIsPeekingLocal(false);
                            }
                          }}
                          onPointerCancel={() => setIsPeekingLocal(false)}
                          className={`game-btn flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 font-hand text-sm font-bold select-none ${
                            isPeekingLocal ? "btn-coral" : "btn-amber"
                          }`}
                        >
                          {isPeekingLocal ? (
                            <>
                              <Eye className="h-4 w-4" />
                              {t.peekingHint}
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-4 w-4" />
                              {t.holdToPeek}
                            </>
                          )}
                        </button>
                      )}

                      <div>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <label
                            htmlFor="clue-input"
                            className="text-xs font-bold text-[#27221E]"
                          >
                            {t.clueInputLabel}
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              sfx.playPaperSlide();
                              onRerollCard();
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-[#E1F1FF] px-2.5 py-1 text-[11px] font-bold text-[#2870B5] hover:bg-[#D1E9FF]"
                          >
                            <RefreshCw className="h-3 w-3" />
                            {t.rerollCard}
                          </button>
                        </div>

                        <div className="flex flex-col gap-2">
                          <input
                            id="clue-input"
                            type="text"
                            maxLength={48}
                            value={clueDraft}
                            onChange={(e) => setClueDraft(e.target.value)}
                            placeholder={t.clueInputPlaceholder}
                            className="w-full rounded-2xl border-[1.5px] border-[#38312B]/22 bg-[#FFFFFF] px-4 py-3 text-sm font-bold text-[#27221E] placeholder:font-normal placeholder:text-[#93877C] focus:border-[#3E95E5] focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={!clueDraft.trim()}
                            className="game-btn btn-emerald inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 font-hand text-base font-bold"
                          >
                            <Send className="h-4 w-4" />
                            {t.lockClue}
                          </button>

                          {/* Quick voice-chat / in-person option: no typing required */}
                          <button
                            type="button"
                            onClick={handleSpokenClueSubmit}
                            className="btn-paper inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold text-[#5E554D] hover:text-[#27221E]"
                          >
                            <Mic className="h-3.5 w-3.5 text-[#3E95E5]" />
                            {lang === "th"
                              ? "บอกคำใบ้ด้วยเสียงแล้ว (ให้เพื่อนหมุนเข็มเลย)"
                              : "Gave clue out loud (Start dialing now)"}
                          </button>
                        </div>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-3 py-3 text-center">
                      <span className="inline-block rounded-full bg-[#FFF4D6] px-3 py-1 text-xs font-bold text-[#B5720C]">
                        {psychic?.name} · {t.psychic}
                      </span>
                      <p className="font-hand text-sm font-semibold text-[#5E554D]">
                        {t.waitingForPsychic}
                      </p>
                      {isHost && (
                        <button
                          type="button"
                          onClick={handleSpokenClueSubmit}
                          className="btn-paper inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#5E554D]"
                        >
                          <FastForward className="h-3.5 w-3.5" />
                          {lang === "th"
                            ? "ข้ามไปให้ทีมหมุนเข็มเลย (โฮสต์)"
                            : "Skip to Dialing (Host)"}
                        </button>
                      )}
                    </div>
                  )}
                </motion.div>
              )}

              {/* PHASE: GUESSING */}
              {state.phase === "guessing" && (
                <motion.div
                  key="phase-guess"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-3.5 text-center"
                >
                  {currentLocalFfaGuesser && (
                    <div className="inline-flex items-center gap-2 rounded-full border border-[#8C68D3]/35 bg-[#F0E9FF] px-4 py-1 text-xs font-bold text-[#6643AA]">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: currentLocalFfaGuesser.color }}
                      />
                      {t.yourTurnLocalFfa} {currentLocalFfaGuesser.name} (
                      {state.localFfaTurnIndex + 1}/{ffaGuessers.length})
                    </div>
                  )}

                  {canMoveDial ? (
                    <>
                      <p className="text-xs font-semibold text-[#5E554D]">
                        {t.guessInstruction}
                      </p>

                      {/* Tactile Nudge + Big 3D Coral Lock Button */}
                      <div className="flex items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleLocalDialMove(Math.max(0, localAngle - 3))
                          }
                          className="btn-paper flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[#D64536]"
                          aria-label="Nudge left"
                        >
                          <ArrowLeft className="h-5 w-5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            sfx.playLockIn();
                            const targetPid =
                              currentLocalFfaGuesser?.id ?? localPlayerId;
                            onLockGuess(targetPid, localAngle);
                          }}
                          className="game-btn btn-coral inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl font-hand text-base font-bold"
                        >
                          <Lock className="h-4 w-4" />
                          {t.lockGuess}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleLocalDialMove(Math.min(180, localAngle + 3))
                          }
                          className="btn-paper flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[#2870B5]"
                          aria-label="Nudge right"
                        >
                          <ArrowRight className="h-5 w-5" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-3 py-2">
                      {hasMyFfaLocked ? (
                        <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#DFF6EC] px-4 py-2 text-xs font-bold text-[#207A57]">
                          <Check className="h-4 w-4" />
                          {t.lockedIn} — {t.waitingForGuesses}
                        </div>
                      ) : (
                        <p className="font-hand text-sm font-bold text-[#5E554D]">
                          {isOnline && isMePsychic
                            ? lang === "th"
                              ? `ผู้ทาย (${guesserNamesList || "เพื่อน"}) กำลังหมุนเข็ม...`
                              : `${guesserNamesList || "Guessers"} are tuning the dial...`
                            : state.settings.gameMode === "teams"
                            ? `${activeTeamName} ${
                                lang === "th"
                                  ? "กำลังปรึกษาและหมุนเข็ม..."
                                  : "is tuning the dial..."
                              }`
                            : t.waitingForGuesses}
                        </p>
                      )}

                      {/* Host immediate finish/skip control so nobody waits for timer */}
                      {isHost && (
                        <button
                          type="button"
                          onClick={() => {
                            sfx.playLockIn();
                            if (state.settings.gameMode === "ffa") {
                              onForceReveal();
                            } else {
                              onLockGuess(localPlayerId, localAngle);
                            }
                          }}
                          className="btn-paper inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#5E554D] hover:text-[#27221E]"
                        >
                          <FastForward className="h-3.5 w-3.5 text-[#FF6B5B]" />
                          {lang === "th"
                            ? "จบเวลาหมุนเข็มเลย (โฮสต์)"
                            : "Finish Dialing Now (Host)"}
                        </button>
                      )}
                    </div>
                  )}

                  {isOnline && state.settings.gameMode === "ffa" && (
                    <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                      {ffaGuessers.map((g) => {
                        const locked = Boolean(state.ffaGuesses[g.id]?.locked);
                        return (
                          <span
                            key={g.id}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              locked
                                ? "bg-[#DFF6EC] text-[#207A57]"
                                : "bg-[#F5EFE2] text-[#93877C]"
                            }`}
                          >
                            {locked && <Check className="h-3 w-3" />}
                            {g.name}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}

              {/* PHASE: OPPONENT STEAL */}
              {state.phase === "opponent_steal" && (
                <motion.div
                  key="phase-steal"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-3.5 text-center"
                >
                  <div>
                    <div className="font-hand text-lg font-bold text-[#27221E]">
                      {t.stealTitle}{" "}
                      <span className="text-[#FF6B5B]">
                        ({opposingTeamName})
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#5E554D]">
                      {t.stealPrompt}
                    </p>
                  </div>

                  {canSubmitSteal ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            sfx.playClick();
                            onSubmitSteal("left");
                          }}
                          className="game-btn btn-coral flex items-center justify-center gap-1.5 rounded-2xl py-3.5 font-hand text-base font-bold"
                        >
                          {t.stealLeft}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sfx.playClick();
                            onSubmitSteal("right");
                          }}
                          className="game-btn btn-sky flex items-center justify-center gap-1.5 rounded-2xl py-3.5 font-hand text-base font-bold"
                        >
                          {t.stealRight}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          sfx.playClick();
                          onSkipSteal();
                        }}
                        className="btn-paper inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold text-[#5E554D]"
                      >
                        <FastForward className="h-3.5 w-3.5" />
                        {lang === "th"
                          ? "ข้ามการแย่งแต้ม / เปิดเฉลยเลย"
                          : "Skip Steal & Reveal Now"}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5 py-2">
                      <p className="text-xs font-bold text-[#5E554D]">
                        {t.waitingForSteal}
                      </p>
                      {isHost && (
                        <button
                          type="button"
                          onClick={() => {
                            sfx.playClick();
                            onSkipSteal();
                          }}
                          className="btn-paper inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#5E554D]"
                        >
                          <FastForward className="h-3.5 w-3.5" />
                          {lang === "th"
                            ? "ข้ามการแย่งแต้ม / เปิดเฉลยเลย (โฮสต์)"
                            : "Skip Steal & Reveal (Host)"}
                        </button>
                      )}
                    </div>
                  )}
                </motion.div>
              )}

              {/* PHASE: REVEAL */}
              {state.phase === "reveal" && state.revealResult && (
                <motion.div
                  key="phase-reveal"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-4 text-center"
                >
                  <div className="flex min-h-[70px] flex-col items-center justify-center">
                    {showStamp && (
                      <InkStamp
                        label={
                          state.settings.gameMode === "ffa"
                            ? `BEST +${state.revealResult.pointsAwarded}`
                            : `+${state.revealResult.pointsAwarded} ${t.pointsUnit}`
                        }
                        sublabel={
                          state.revealResult.pointsAwarded === 4
                            ? t.bullseye
                            : state.revealResult.pointsAwarded === 3
                            ? t.greatShot
                            : state.revealResult.pointsAwarded === 2
                            ? t.closeEnough
                            : t.missed
                        }
                        tone={
                          state.revealResult.pointsAwarded === 4
                            ? "red"
                            : state.revealResult.pointsAwarded >= 2
                            ? "green"
                            : "muted"
                        }
                      />
                    )}
                  </div>

                  {state.settings.gameMode === "teams" &&
                    state.settings.enableSteal &&
                    state.stealGuess && (
                      <div
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold ${
                          state.revealResult.stealCorrect
                            ? "border-[#3E95E5]/40 bg-[#E1F1FF] text-[#1D5E9A]"
                            : "border-[#38312B]/14 bg-[#F5EFE2] text-[#5E554D]"
                        }`}
                      >
                        {state.revealResult.stealTeam === "A"
                          ? state.teamNames.A
                          : state.teamNames.B}
                        :{" "}
                        {state.revealResult.stealCorrect
                          ? t.stealSuccess
                          : t.stealFail}
                      </div>
                    )}

                  {state.revealResult.catchUpTriggered && (
                    <div className="flex items-center justify-center gap-1.5 rounded-2xl border-[1.5px] border-[#F5B027] bg-[#FFF4D6] px-4 py-2 text-xs font-bold text-[#8F5900]">
                      <Sparkles className="h-4 w-4 shrink-0" />
                      {t.catchUpBanner}
                    </div>
                  )}

                  {state.settings.gameMode === "ffa" &&
                    state.revealResult.ffaScores && (
                      <div className="grid gap-1.5 text-left sm:grid-cols-2">
                        {state.players.map((p) => {
                          const earned =
                            state.revealResult?.ffaScores?.[p.id] ?? 0;
                          const isPsy = p.id === state.psychicId;
                          return (
                            <div
                              key={p.id}
                              className="flex items-center justify-between rounded-xl border border-[#38312B]/12 bg-[#FAF6ED] px-3 py-1.5 text-xs"
                            >
                              <span className="flex items-center gap-1.5 font-bold text-[#27221E]">
                                <span
                                  className="h-2.5 w-2.5 rounded-full"
                                  style={{ backgroundColor: p.color }}
                                />
                                {p.name}
                                {isPsy && (
                                  <span className="text-[10px] font-medium text-[#5E554D]">
                                    ({t.psychic})
                                  </span>
                                )}
                              </span>
                              <span className="font-display font-bold tabular-nums text-[#207A57]">
                                +{earned}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                  {/* Next Round (available to Host, Psychic, or Local) + End Match option */}
                  {!isOnline || isHost || isMePsychic ? (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          sfx.playPaperSlide();
                          onNextRound();
                        }}
                        className="game-btn btn-ink inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 font-hand text-base font-bold"
                      >
                        {state.settings.gameMode === "teams"
                          ? lang === "th"
                            ? "ไปรอบถัดไป (สลับฝั่ง)"
                            : "Next Round (Switch Team)"
                          : t.nextRound}
                        <ArrowRight className="h-4 w-4" />
                      </button>

                      {(!isOnline || isHost) && (
                        <button
                          type="button"
                          onClick={() => {
                            sfx.playClick();
                            onEndGame();
                          }}
                          className="btn-paper inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold text-[#5E554D] hover:text-[#D64536]"
                        >
                          <Flag className="h-3.5 w-3.5" />
                          {lang === "th"
                            ? "จบเกม & สรุปคะแนนเลย"
                            : "End Match & Show Scores"}
                        </button>
                      )}
                    </div>
                  ) : (
                    <p className="py-1 text-xs font-bold text-[#5E554D]">
                      {lang === "th"
                        ? "รอโฮสต์หรือผู้ใบ้กดไปรอบถัดไป..."
                        : "Waiting for host or psychic to start the next round..."}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Interactive Tabletop Reaction Stickers Tray */}
          <div className="paper-sheet-warm rounded-2xl px-3 py-2.5">
            <ReactionBar lang={lang} onReact={onSendReaction} />
          </div>
        </aside>
      </div>
    </main>
  );
}
