"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeftRight, ChevronLeft, ChevronRight } from "lucide-react";
import { CATEGORY_LABELS, UI_TEXT } from "@/lib/i18n";
import { WashiTape } from "@/components/StationeryDecor";
import type { Language, SpectrumCard as SpectrumCardType } from "@/types/game";

interface SpectrumCardProps {
  card: SpectrumCardType;
  lang: Language;
  compact?: boolean;
}

export function SpectrumCard({
  card,
  lang,
  compact = false,
}: SpectrumCardProps) {
  const cat = CATEGORY_LABELS[card.category] ?? CATEGORY_LABELS.general;
  const t = UI_TEXT[lang];

  const leftPrimary = lang === "th" ? card.leftTh : card.leftEn;
  const rightPrimary = lang === "th" ? card.rightTh : card.rightEn;
  const leftSecondary = lang === "th" ? card.leftEn : card.leftTh;
  const rightSecondary = lang === "th" ? card.rightEn : card.rightTh;

  const diffLabel =
    card.difficulty === 1
      ? t.difficultyEasy
      : card.difficulty === 2
      ? t.difficultyMed
      : t.difficultyHard;

  return (
    <div className="relative mx-auto w-full max-w-[580px] pt-1">
      {/* Subtle fanned physical board-game card deck peeking underneath */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 -bottom-2 top-3 rounded-2xl border border-[#38312B]/14 bg-[#F5EFE2] -rotate-[1.6deg]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2 -bottom-1 top-2 rounded-2xl border border-[#38312B]/14 bg-[#FFFBF2] rotate-[1.1deg]"
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={card.id}
          initial={{ opacity: 0, x: 38, rotate: 3, scale: 0.95 }}
          animate={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, x: -38, rotate: -3, scale: 0.94 }}
          transition={{ type: "spring", stiffness: 340, damping: 25 }}
          className="paper-sheet relative rounded-2xl overflow-visible"
        >
          {/* Pastel washi tape strips holding the active game card */}
          <WashiTape
            color="coral"
            rotate={-6}
            className="absolute -top-2.5 left-6 h-4 w-14 opacity-95"
          />
          <WashiTape
            color="sky"
            rotate={5}
            className="absolute -top-2.5 right-6 h-4 w-14 opacity-95"
          />

          {/* Top strip: vivid category pill + difficulty stars */}
          <div className="flex items-center justify-between border-b border-[#38312B]/10 px-4 py-2 text-xs">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-bold"
              style={{
                backgroundColor: cat.bg,
                color: cat.color,
                borderColor: `${cat.color}30`,
              }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: cat.color }}
              />
              {lang === "th" ? cat.th : cat.en}
            </span>

            <span
              className="inline-flex items-center gap-1.5 text-[#5E554D]"
              title={diffLabel}
            >
              <span className="text-[11px] font-semibold">{diffLabel}</span>
              <span className="flex gap-0.5">
                {[1, 2, 3].map((dot) => (
                  <span
                    key={dot}
                    className={`h-2 w-2 rounded-full transition-colors ${
                      dot <= card.difficulty
                        ? card.difficulty === 3
                          ? "bg-[#FF6B5B]"
                          : card.difficulty === 2
                          ? "bg-[#F5B027]"
                          : "bg-[#2FA376]"
                        : "bg-[#27221E]/15"
                    }`}
                  />
                ))}
              </span>
            </span>
          </div>

          {/* Vivid Dual-Pole Spectrum Display */}
          <div
            className={`grid grid-cols-[1fr_auto_1fr] items-stretch ${
              compact ? "min-h-[82px]" : "min-h-[104px]"
            }`}
          >
            {/* Left Pole (Warm Coral tint) */}
            <div className="flex flex-col justify-center rounded-bl-2xl bg-gradient-to-br from-[#FFEAE5] via-[#FFF4F1] to-[#FFFFFF] px-3.5 py-3 text-left sm:px-5">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#D64536]/80">
                <ChevronLeft className="h-3 w-3" />
                {lang === "th" ? "ฝั่งซ้าย" : "LEFT"}
              </div>
              <div className="mt-0.5 font-hand text-base font-bold leading-snug text-[#27221E] sm:text-xl">
                {leftPrimary}
              </div>
              {leftSecondary && leftSecondary !== leftPrimary && (
                <div className="mt-0.5 text-xs font-medium text-[#7A544E]">
                  {leftSecondary}
                </div>
              )}
            </div>

            {/* Center VS/Spectrum Divider */}
            <div className="flex flex-col items-center justify-center bg-[#FFFFFF] px-1.5">
              <div className="h-full w-[1.5px] bg-[#38312B]/10" />
              <div className="my-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#38312B]/20 bg-[#FFF4D6] text-[#C4820E] shadow-xs">
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </div>
              <div className="h-full w-[1.5px] bg-[#38312B]/10" />
            </div>

            {/* Right Pole (Fresh Sky-Blue tint) */}
            <div className="flex flex-col justify-center rounded-br-2xl bg-gradient-to-bl from-[#E2F2FF] via-[#F2F9FF] to-[#FFFFFF] px-3.5 py-3 text-right sm:px-5">
              <div className="flex items-center justify-end gap-1 text-[10px] font-bold uppercase tracking-wider text-[#2870B5]/80">
                {lang === "th" ? "ฝั่งขวา" : "RIGHT"}
                <ChevronRight className="h-3 w-3" />
              </div>
              <div className="mt-0.5 font-hand text-base font-bold leading-snug text-[#27221E] sm:text-xl">
                {rightPrimary}
              </div>
              {rightSecondary && rightSecondary !== rightPrimary && (
                <div className="mt-0.5 text-xs font-medium text-[#466886]">
                  {rightSecondary}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
