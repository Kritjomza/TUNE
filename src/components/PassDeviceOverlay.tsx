"use client";

import React from "react";
import { motion } from "framer-motion";
import { EyeOff, Hand } from "lucide-react";
import { sfx } from "@/lib/audio";
import { UI_TEXT } from "@/lib/i18n";
import { WashiTape } from "@/components/StationeryDecor";
import type { Language } from "@/types/game";

interface PassDeviceOverlayProps {
  lang: Language;
  psychicName: string;
  teamLabel?: string;
  onConfirm: () => void;
}

export function PassDeviceOverlay({
  lang,
  psychicName,
  teamLabel,
  onConfirm,
}: PassDeviceOverlayProps) {
  const t = UI_TEXT[lang];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94, y: -12 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      className="paper-sheet relative mx-auto my-6 max-w-md rounded-3xl p-7 text-center sm:my-10 sm:p-8"
    >
      <WashiTape
        color="lavender"
        rotate={-3}
        className="absolute -top-3 left-1/2 -translate-x-1/2 h-5 w-24"
      />

      <motion.div
        animate={{ y: [0, -5, 0] }}
        transition={{ repeat: Infinity, duration: 2.6, ease: "easeInOut" }}
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#8C68D3] text-[#FFFFFF] shadow-[0_4px_0_#6643AA]"
      >
        <EyeOff className="h-8 w-8" />
      </motion.div>

      <h2 className="mt-5 font-display text-2xl font-bold text-[#27221E]">
        {t.passDeviceTitle}
      </h2>

      <div className="mt-3.5 inline-flex flex-col items-center rounded-2xl border-[1.5px] border-[#FF6B5B]/35 bg-[#FFE8E4]/60 px-7 py-3">
        <span className="font-hand text-2xl font-bold text-[#D64536]">
          {psychicName}
        </span>
        {teamLabel && (
          <span className="mt-0.5 text-xs font-bold text-[#5E554D]">
            {teamLabel}
          </span>
        )}
      </div>

      <p className="mt-4 text-sm font-medium text-[#5E554D]">
        {t.passDeviceDesc}
      </p>

      <button
        type="button"
        onClick={() => {
          sfx.playPaperSlide();
          onConfirm();
        }}
        className="game-btn btn-coral mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-4 font-hand text-base font-bold"
      >
        <Hand className="h-5 w-5" />
        {t.imReady}
      </button>
    </motion.div>
  );
}
