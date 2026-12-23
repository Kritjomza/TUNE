"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Clock, Crown, Layers, Sparkles } from "lucide-react";
import { sfx } from "@/lib/audio";
import { UI_TEXT } from "@/lib/i18n";
import type { GameState, Language } from "@/types/game";

interface ScoreboardBarProps {
  state: GameState;
  lang: Language;
  onTimerExpired?: () => void;
  compact?: boolean;
}

export function ScoreboardBar({
  state,
  lang,
  onTimerExpired,
  compact = false,
}: ScoreboardBarProps) {
  const t = UI_TEXT[lang];
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const expiredCalledRef = useRef<number | null>(null);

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
        onTimerExpired?.();
      }
    };

    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [state.timerEndsAt, onTimerExpired]);

  const goalLabel = state.settings.useRoundLimit
    ? `${t.round} ${state.roundNumber}/${state.settings.maxRounds}`
    : `${t.round} ${state.roundNumber} · ${t.targetScore} ${state.settings.targetScore}`;

  const target = Math.max(1, state.settings.targetScore);

  return (
    <div
      className={`paper-sheet w-full rounded-2xl ${
        compact ? "p-3" : "px-4 py-3"
      }`}
    >
      {/* Top Row: Round Pill + Synced Countdown Timer */}
      <div className="mb-2.5 flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#38312B]/14 bg-[#F5EFE2] px-3 py-1 text-[#27221E]">
          <Sparkles className="h-3.5 w-3.5 text-[#F5B027]" />
          {goalLabel}
        </span>

        {secondsLeft !== null && (
          <motion.span
            animate={
              secondsLeft <= 10
                ? { scale: [1, 1.08, 1] }
                : { scale: 1 }
            }
            transition={
              secondsLeft <= 10
                ? { repeat: Infinity, duration: 0.7 }
                : undefined
            }
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono font-bold tabular-nums ${
              secondsLeft <= 10
                ? "border-[#FF6B5B] bg-[#FFE8E4] text-[#D64536]"
                : "border-[#3E95E5]/35 bg-[#E1F1FF] text-[#2870B5]"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {secondsLeft}
            {t.secUnit}
          </motion.span>
        )}
      </div>

      {/* Mode: 2 Teams */}
      {state.settings.gameMode === "teams" && (
        <div className="grid grid-cols-2 gap-2.5">
          {/* Team A (Matcha Emerald) */}
          <div
            className={`relative overflow-hidden rounded-2xl border-2 px-3 py-2 transition-all ${
              state.activeTeam === "A"
                ? "border-[#2FA376] bg-[#DFF6EC]/75 shadow-sm"
                : "border-[#38312B]/12 bg-[#FFFFFF]"
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {state.activeTeam === "A" && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#2FA376] animate-pulse" />
                  )}
                  <span className="truncate text-xs font-bold text-[#1D6B4C]">
                    {state.teamNames.A}
                  </span>
                </div>
              </div>
              <motion.span
                key={`score-a-${state.teamScores.A}`}
                initial={{ scale: 1.45, color: "#2FA376" }}
                animate={{ scale: 1, color: "#27221E" }}
                transition={{ type: "spring", stiffness: 360, damping: 18 }}
                className="font-display text-2xl font-bold leading-none tabular-nums"
              >
                {state.teamScores.A}
              </motion.span>
            </div>
            {!state.settings.useRoundLimit && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#2FA376]/18">
                <motion.div
                  className="h-full rounded-full bg-[#2FA376]"
                  initial={false}
                  animate={{
                    width: `${Math.min(100, (state.teamScores.A / target) * 100)}%`,
                  }}
                  transition={{ type: "spring", stiffness: 200, damping: 24 }}
                />
              </div>
            )}
          </div>

          {/* Team B (Coral) */}
          <div
            className={`relative overflow-hidden rounded-2xl border-2 px-3 py-2 transition-all ${
              state.activeTeam === "B"
                ? "border-[#FF6B5B] bg-[#FFE8E4]/85 shadow-sm"
                : "border-[#38312B]/12 bg-[#FFFFFF]"
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {state.activeTeam === "B" && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#FF6B5B] animate-pulse" />
                  )}
                  <span className="truncate text-xs font-bold text-[#C43C2E]">
                    {state.teamNames.B}
                  </span>
                </div>
              </div>
              <motion.span
                key={`score-b-${state.teamScores.B}`}
                initial={{ scale: 1.45, color: "#FF6B5B" }}
                animate={{ scale: 1, color: "#27221E" }}
                transition={{ type: "spring", stiffness: 360, damping: 18 }}
                className="font-display text-2xl font-bold leading-none tabular-nums"
              >
                {state.teamScores.B}
              </motion.span>
            </div>
            {!state.settings.useRoundLimit && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#FF6B5B]/18">
                <motion.div
                  className="h-full rounded-full bg-[#FF6B5B]"
                  initial={false}
                  animate={{
                    width: `${Math.min(100, (state.teamScores.B / target) * 100)}%`,
                  }}
                  transition={{ type: "spring", stiffness: 200, damping: 24 }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode: Co-op */}
      {state.settings.gameMode === "coop" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <div className="inline-flex items-center gap-1.5 text-[#207A57] tabular-nums">
              <motion.span
                key={`coop-${state.coopScore}`}
                initial={{ scale: 1.35 }}
                animate={{ scale: 1 }}
                className="font-display text-xl font-bold text-[#27221E]"
              >
                {state.coopScore}
              </motion.span>
              <span>
                / {state.settings.targetScore} {t.pointsUnit}
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF4D6] px-2.5 py-0.5 text-[#B5720C] tabular-nums">
              <Layers className="h-3.5 w-3.5" />
              {t.cardsLeft}: {state.coopCardsLeft}
            </div>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#2FA376]/18">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#2FA376] to-[#54C79A]"
              initial={false}
              animate={{
                width: `${Math.min(100, (state.coopScore / target) * 100)}%`,
              }}
              transition={{ type: "spring", stiffness: 180, damping: 22 }}
            />
          </div>
        </div>
      )}

      {/* Mode: FFA Leaderboard */}
      {state.settings.gameMode === "ffa" && (
        <div className="flex flex-wrap items-center gap-1.5">
          {[...state.players]
            .sort((a, b) => b.score - a.score)
            .map((p, idx) => (
              <motion.span
                layout
                key={p.id}
                className={`inline-flex items-center gap-1.5 rounded-xl border-[1.5px] px-2.5 py-1 text-xs font-bold tabular-nums ${
                  p.id === state.psychicId
                    ? "border-[#F5B027] bg-[#FFF4D6]"
                    : "border-[#38312B]/14 bg-[#FFFFFF]"
                }`}
              >
                {idx === 0 && p.score > 0 && (
                  <Crown className="h-3 w-3 text-[#E69F24]" />
                )}
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: p.color }}
                />
                <span className="max-w-[74px] truncate text-[#27221E]">
                  {p.name}
                </span>
                <motion.strong
                  key={`ffa-${p.id}-${p.score}`}
                  initial={{ scale: 1.4 }}
                  animate={{ scale: 1 }}
                  className="font-display text-sm text-[#27221E]"
                >
                  {p.score}
                </motion.strong>
              </motion.span>
            ))}
        </div>
      )}
    </div>
  );
}
