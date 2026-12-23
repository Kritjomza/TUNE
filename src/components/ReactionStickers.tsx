"use client";

import React from "react";
import { motion } from "framer-motion";
import { sfx } from "@/lib/audio";
import type { Language, ReactionId } from "@/types/game";

export const REACTION_META: Record<
  ReactionId,
  { tag: string; labelTh: string; labelEn: string; color: string; bg: string }
> = {
  target: {
    tag: "NICE!",
    labelTh: "แม่นมาก!",
    labelEn: "Spot on!",
    color: "#D64536",
    bg: "#FFE8E4",
  },
  fire: {
    tag: "HOT!",
    labelTh: "คำใบ้ไฟลุก",
    labelEn: "Fire clue",
    color: "#C4700E",
    bg: "#FFF3D4",
  },
  mindblown: {
    tag: "WHOA!",
    labelTh: "อึ้งเลย!",
    labelEn: "Mind blown",
    color: "#6E47B8",
    bg: "#F0E9FF",
  },
  thinking: {
    tag: "HMM?",
    labelTh: "เอ๊ะ ยังไงนะ",
    labelEn: "Hmm...",
    color: "#2870B5",
    bg: "#E1F1FF",
  },
  clap: {
    tag: "GG!",
    labelTh: "ตบมือให้!",
    labelEn: "Clap!",
    color: "#207A57",
    bg: "#DFF6EC",
  },
};

export function ReactionBadgeSvg({
  id,
  className = "h-4 w-4",
}: {
  id: ReactionId;
  className?: string;
}) {
  switch (id) {
    case "target":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="2" />
          <circle cx="12" cy="12" r="2" fill="currentColor" />
        </svg>
      );
    case "fire":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3C12 3 17.5 7.5 17.5 13C17.5 16.5 15 19.5 12 19.5C9 19.5 6.5 16.5 6.5 13C6.5 10.5 8 8.5 9.2 7.2C9.2 9.2 10.3 10.2 10.3 10.2C10.3 10.2 10 6.5 12 3Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "mindblown":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3L14.2 8.8L20.5 9.5L15.6 13.6L17.2 19.8L12 16.5L6.8 19.8L8.4 13.6L3.5 9.5L9.8 8.8L12 3Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "thinking":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M9.5 9C9.5 7.4 10.7 6.2 12.2 6.2C13.7 6.2 14.8 7.2 14.8 8.6C14.8 10 13.4 10.7 12.5 11.4C12.1 11.7 12 12.2 12 13"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="12" cy="17" r="1.4" fill="currentColor" />
          <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.8" strokeDasharray="3 3" />
        </svg>
      );
    case "clap":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M5 13.5L9.5 18L19 8.5"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M5 6L7 8M12 3V5.5M19 5L17.5 6.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}

const REACTION_LIST: ReactionId[] = [
  "target",
  "fire",
  "mindblown",
  "thinking",
  "clap",
];

export function ReactionBar({
  lang,
  onReact,
}: {
  lang: Language;
  onReact: (id: ReactionId) => void;
}) {
  return (
    <div className="flex items-center justify-center gap-1.5 sm:gap-2">
      {REACTION_LIST.map((id) => {
        const meta = REACTION_META[id];
        return (
          <motion.button
            key={id}
            type="button"
            whileHover={{ scale: 1.08, y: -2 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              sfx.playReactionPop();
              onReact(id);
            }}
            title={lang === "th" ? meta.labelTh : meta.labelEn}
            style={{
              backgroundColor: meta.bg,
              color: meta.color,
              borderColor: `${meta.color}40`,
            }}
            className="inline-flex h-9 items-center gap-1 rounded-full border-[1.5px] px-2.5 text-[11px] font-bold shadow-xs transition-shadow hover:shadow-sm"
          >
            <ReactionBadgeSvg id={id} className="h-4 w-4" />
            <span className="hidden sm:inline font-display">{meta.tag}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
