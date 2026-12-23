"use client";

import { motion } from "framer-motion";
import React from "react";

export type WashiColor = "coral" | "sage" | "sky" | "butter" | "lavender";

const WASHI_MAP: Record<WashiColor, string> = {
  coral: "rgba(246, 193, 176, 0.78)",
  sage: "rgba(183, 217, 196, 0.78)",
  sky: "rgba(185, 214, 236, 0.78)",
  butter: "rgba(246, 224, 159, 0.8)",
  lavender: "rgba(213, 198, 232, 0.78)",
};

export function WashiTape({
  color = "coral",
  className = "",
  rotate = -2,
}: {
  color?: WashiColor;
  className?: string;
  rotate?: number;
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        backgroundColor: WASHI_MAP[color],
        transform: `rotate(${rotate}deg)`,
        backgroundImage:
          "repeating-linear-gradient(45deg, transparent, transparent 6px, rgba(255,255,255,0.22) 6px, rgba(255,255,255,0.22) 10px)",
      }}
      className={`washi-tape pointer-events-none h-5 w-20 select-none ${className}`}
    />
  );
}

export function InkStamp({
  label,
  sublabel,
  tone = "green",
}: {
  label: string;
  sublabel?: string;
  tone?: "red" | "green" | "amber" | "blue" | "muted";
}) {
  const toneClasses: Record<typeof tone, string> = {
    red: "text-[#C84B3D] border-[#C84B3D] bg-[#FCEAE6]/70",
    green: "text-[#3E7D5A] border-[#3E7D5A] bg-[#E4F3EA]/70",
    amber: "text-[#B57224] border-[#B57224] bg-[#FDF2DC]/75",
    blue: "text-[#3F6F96] border-[#3F6F96] bg-[#E6F1FA]/75",
    muted: "text-[#685F57] border-[#685F57] bg-[#F4EFE4]/80",
  };

  return (
    <motion.div
      initial={{ scale: 2.1, opacity: 0, rotate: -14 }}
      animate={{ scale: 1, opacity: 1, rotate: -4 }}
      transition={{
        type: "spring",
        stiffness: 420,
        damping: 22,
        mass: 0.7,
      }}
      className={`rubber-stamp inline-flex flex-col items-center rounded-xl px-4 py-1.5 font-display font-bold select-none ${toneClasses[tone]}`}
    >
      <span className="text-xl leading-none tracking-wider sm:text-2xl">
        {label}
      </span>
      {sublabel ? (
        <span className="mt-0.5 text-[11px] font-semibold tracking-wide opacity-90">
          {sublabel}
        </span>
      ) : null}
    </motion.div>
  );
}

export function SparkleIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3L14.2 9.8L21 12L14.2 14.2L12 21L9.8 14.2L3 12L9.8 9.8L12 3Z" />
    </svg>
  );
}
