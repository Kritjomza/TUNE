"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { FloatingReaction, GamePhase } from "@/types/game";
import { ReactionBadgeSvg, REACTION_META } from "@/components/ReactionStickers";

interface TabletopBackdropProps {
  phase?: GamePhase | null;
  floatingReactions: FloatingReaction[];
}

const PHASE_GLOW: Record<string, string> = {
  home: "from-[#FFE5D9]/35 via-transparent to-[#DCF1FF]/35",
  lobby: "from-[#E1F1FF]/30 via-transparent to-[#FFF2CC]/30",
  pass_to_psychic: "from-[#EDE4FF]/45 via-transparent to-[#FFE5EC]/35",
  psychic_clue: "from-[#FFF1C7]/45 via-transparent to-[#FFE4D9]/35",
  guessing: "from-[#DDF4FF]/45 via-transparent to-[#DDF7EB]/40",
  opponent_steal: "from-[#FFE2DE]/50 via-transparent to-[#DDEEFF]/50",
  reveal: "from-[#FFE6B8]/45 via-transparent to-[#FFDCD6]/45",
  game_over: "from-[#FFF0C2]/55 via-transparent to-[#DCF6EA]/50",
};

export function TabletopBackdrop({
  phase,
  floatingReactions,
}: TabletopBackdropProps) {
  const glowClass = PHASE_GLOW[phase ?? "home"] ?? PHASE_GLOW.home;

  return (
    <>
      {/* Subtle phase-reactive ambient color wash & floating craft shapes */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br transition-colors duration-700 ${glowClass}`}
      >
        {/* Top-left pastel paper star */}
        <svg
          viewBox="0 0 60 60"
          className="animate-float-slow absolute left-[4%] top-[14%] hidden h-10 w-10 text-[#FF8C7A]/35 md:block"
          fill="currentColor"
        >
          <path d="M30 4 L35.5 22 L54 27 L35.5 32.5 L30 51 L24.5 32.5 L6 27 L24.5 22 Z" />
        </svg>

        {/* Bottom-left soft wavy squiggle */}
        <svg
          viewBox="0 0 120 36"
          className="animate-float-reverse absolute bottom-[10%] left-[3%] hidden h-8 w-24 text-[#3E95E5]/25 lg:block"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        >
          <path d="M8 18 Q 22 4, 36 18 T 64 18 T 92 18 T 112 18" />
        </svg>

        {/* Top-right pastel ring */}
        <svg
          viewBox="0 0 64 64"
          className="animate-float-reverse absolute right-[5%] top-[18%] hidden h-11 w-11 text-[#2FA376]/28 md:block"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeDasharray="10 8"
          strokeLinecap="round"
        >
          <circle cx="32" cy="32" r="22" />
        </svg>

        {/* Bottom-right sunny diamond */}
        <svg
          viewBox="0 0 48 48"
          className="animate-float-slow absolute bottom-[12%] right-[6%] hidden h-9 w-9 text-[#F5B027]/35 lg:block"
          fill="currentColor"
        >
          <rect
            x="12"
            y="12"
            width="24"
            height="24"
            rx="6"
            transform="rotate(24 24 24)"
          />
        </svg>
      </div>

      {/* Live Floating Reaction Stickers Layer */}
      <div
        aria-live="off"
        className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
      >
        <AnimatePresence>
          {floatingReactions.map((item) => {
            const meta = REACTION_META[item.reaction];
            return (
              <motion.div
                key={item.id}
                initial={{
                  opacity: 0,
                  y: 40,
                  scale: 0.4,
                  rotate: -12,
                }}
                animate={{
                  opacity: [0, 1, 1, 0],
                  y: -240,
                  scale: [0.5, 1.15, 1, 0.92],
                  rotate: [-10, 6, -4, 5],
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.9, ease: [0.16, 1, 0.3, 1] }}
                style={{ left: `${item.xPercent}%` }}
                className="absolute bottom-24 -translate-x-1/2"
              >
                <div
                  className="flex items-center gap-1.5 rounded-full border-[1.5px] px-3 py-1.5 shadow-lg"
                  style={{
                    backgroundColor: meta.bg,
                    borderColor: meta.color,
                    color: meta.color,
                  }}
                >
                  <ReactionBadgeSvg id={item.reaction} className="h-5 w-5" />
                  <span className="font-display text-xs font-bold tracking-wide">
                    {meta.tag}
                  </span>
                  {item.senderName && (
                    <span className="max-w-[70px] truncate text-[10px] font-semibold opacity-80">
                      · {item.senderName}
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </>
  );
}
