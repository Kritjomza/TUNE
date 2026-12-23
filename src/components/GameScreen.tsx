"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  Sparkles,
  Trophy,
} from "lucide-react";
import { sfx } from "@/lib/audio";
import { UI_TEXT } from "@/lib/i18n";
import { getFfaGuessers } from "@/lib/gameEngine";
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
  onNextRound: () => void;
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
  onNextRound,
  onPlayAgain,
  onBackToLobby,
  onSendReaction,
}: GameScreenProps) {
  const t = UI_TEXT[lang];
  const [clueDraft, setClueDraft] = useState("");
  const [isPeekingLocal, setIsPeekingLocal] = useState(false);
  const [localAngle, setLocalAngle] = useState(90);
  const [showStamp, setShowStamp] = useState(false);
  const revealedRoundRef = useRef<number>(-1);
  const gameOverCelebratedRef = useRef(false);

  const psychic = state.players.find((p) => p.id === state.psychicId);
  const isOnline = state.connection === "online";
  const me = state.players.find((p) => p.id === localPlayerId);
  const isMePsychic = !isOnline || state.psychicId === localPlayerId;

  const ffaGuessers = useMemo(() => getFfaGuessers(state), [state]);
  const currentLocalFfaGuesser =
    !isOnline && state.settings.gameMode === "ffa"
      ? ffaGuessers[state.localFfaTurnIndex]
      : null;

  const hasMyFfaLocked =
    isOnline &&
    state.settings.gameMode === "ffa" &&
    Boolean(state.ffaGuesses[localPlayerId]?.locked);

  useEffect(() => {
    if (state.phase === "guessing") {
      if (state.settings.gameMode === "ffa") {
        setLocalAngle(90);
      } else {
        setLocalAngle(state.dialAngle);
      }
    } else if (state.phase === "opponent_steal" || state.phase === "reveal") {
      setLocalAngle(state.dialAngle);
    }
  }, [
    state.phase,
    state.roundNumber,
    state.localFfaTurnIndex,
    state.settings.gameMode,
  ]);

  useEffect(() => {
    if (
      isOnline &&
      state.settings.gameMode !== "ffa" &&
      state.phase === "guessing"
    ) {
      setLocalAngle(state.dialAngle);
    }
  }, [isOnline, state.settings.gameMode, state.phase, state.dialAngle]);

  useEffect(() => {
    if (state.phase === "psychic_clue") {
      setClueDraft("");
      setIsPeekingLocal(false);
    }
  }, [state.phase, state.roundNumber]);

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
    if (state.settings.gameMode === "coop") {
      return !isMePsychic;
    }
    return !isMePsychic && me?.team === state.activeTeam;
  }, [
    state.phase,
    isOnline,
    state.settings.gameMode,
    isMePsychic,
    hasMyFfaLocked,
    me?.team,
    state.activeTeam,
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

  const handleTimerExpired = () => {
    if (state.connection === "online" && !isHost) return;
    if (state.phase === "psychic_clue") {
      onSubmitClue(clueDraft.trim() || "...");
    } else if (state.phase === "guessing") {
      if (state.settings.gameMode === "ffa") {
        const remaining = ffaGuessers.find(
          (g) => !state.ffaGuesses[g.id]?.locked
        );
        if (remaining) {
          onLockGuess(remaining.id, localAngle);
        }
      } else {
        onLockGuess(localPlayerId, localAngle);
      }
    }
  };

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
      <main className="mx-auto max-w-4xl px-4 pb-14 pt-4 sm:px-6 space-y-4">
        <ScoreboardBar
          state={state}
          lang={lang}
          onTimerExpired={handleTimerExpired}
        />
        <PassDeviceOverlay
          lang={lang}
          psychicName={psychic?.name ?? "Psychic"}
          teamLabel={
            state.settings.gameMode === "teams"
              ? state.activeTeam === "A"
                ? state.teamNames.A
                : state.teamNames.B
              : undefined
          }
          onConfirm={onConfirmPass}
        />
      </main>
    );
  }

  // ACTIVE GAME TABLETOP COCKPIT
  // Mobile & Portrait iPad: clean stacked flow
  // Landscape iPad & Desktop (lg:): zero-scroll 2-column tabletop console!
  return (
    <main className="mx-auto max-w-6xl px-3.5 pb-12 pt-3.5 sm:px-6 lg:pt-5">
      {/* Mobile / Portrait iPad Scoreboard (hidden on lg where it sits in side console) */}
      <div className="mb-4 lg:hidden">
        <ScoreboardBar
          state={state}
          lang={lang}
          onTimerExpired={handleTimerExpired}
          compact
        />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1.22fr_0.78fr] lg:gap-7">
        {/* LEFT / MAIN STAGE: Physical Card Deck + Centerpiece Dial */}
        <section className="space-y-4 sm:space-y-5">
          {state.currentCard && (
            <SpectrumCard card={state.currentCard} lang={lang} />
          )}

          {/* Mobile/Tablet Clue Ribbon (shown directly above dial on <lg) */}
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
          <div className="pt-1">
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
          </div>
        </section>

        {/* RIGHT / SIDE GAME CONSOLE: Scoreboard (lg), Clue Banner (lg), Phase Actions, Reaction Stickers */}
        <aside className="mx-auto flex w-full max-w-[560px] flex-col gap-4 lg:max-w-none">
          {/* Desktop / Landscape iPad Scoreboard */}
          <div className="hidden lg:block">
            <ScoreboardBar
              state={state}
              lang={lang}
              onTimerExpired={handleTimerExpired}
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
                    <form onSubmit={handleClueSubmit} className="space-y-4">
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

                        <div className="flex flex-col gap-2.5">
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
                        </div>
                      </div>
                    </form>
                  ) : (
                    <div className="py-4 text-center">
                      <span className="inline-block rounded-full bg-[#FFF4D6] px-3 py-1 text-xs font-bold text-[#B5720C]">
                        {psychic?.name} · {t.psychic}
                      </span>
                      <p className="mt-2 font-hand text-sm font-semibold text-[#5E554D]">
                        {t.waitingForPsychic}
                      </p>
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

                      {/* Tactile D-Pad Nudge + Big 3D Coral Lock Button */}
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
                    <div className="py-2">
                      {hasMyFfaLocked ? (
                        <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#DFF6EC] px-4 py-2 text-xs font-bold text-[#207A57]">
                          <Check className="h-4 w-4" />
                          {t.lockedIn} — {t.waitingForGuesses}
                        </div>
                      ) : (
                        <p className="font-hand text-sm font-bold text-[#5E554D]">
                          {state.settings.gameMode === "teams"
                            ? `${
                                state.activeTeam === "A"
                                  ? state.teamNames.A
                                  : state.teamNames.B
                              } ${
                                lang === "th"
                                  ? "กำลังปรึกษาและหมุนเข็ม..."
                                  : "is tuning the dial..."
                              }`
                            : t.waitingForGuesses}
                        </p>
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
                  className="space-y-4 text-center"
                >
                  <div>
                    <div className="font-hand text-lg font-bold text-[#27221E]">
                      {t.stealTitle}{" "}
                      <span className="text-[#FF6B5B]">
                        (
                        {state.activeTeam === "A"
                          ? state.teamNames.B
                          : state.teamNames.A}
                        )
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#5E554D]">
                      {t.stealPrompt}
                    </p>
                  </div>

                  {canSubmitSteal ? (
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
                  ) : (
                    <p className="py-2 text-xs font-bold text-[#5E554D]">
                      {t.waitingForSteal}
                    </p>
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

                  {(!isOnline || isHost) && (
                    <button
                      type="button"
                      onClick={() => {
                        sfx.playPaperSlide();
                        onNextRound();
                      }}
                      className="game-btn btn-ink inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 font-hand text-base font-bold"
                    >
                      {t.nextRound}
                      <ArrowRight className="h-4 w-4" />
                    </button>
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
