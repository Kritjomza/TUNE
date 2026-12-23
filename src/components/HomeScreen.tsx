"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  Loader2,
  Shuffle,
  Smartphone,
  Sparkles,
  Wifi,
} from "lucide-react";
import { sfx } from "@/lib/audio";
import { UI_TEXT } from "@/lib/i18n";
import { calculateDialPoints } from "@/lib/scoring";
import { WavelengthDial } from "@/components/WavelengthDial";
import { WashiTape } from "@/components/StationeryDecor";
import type { Language } from "@/types/game";

const DEMO_SAMPLES = [
  {
    leftTh: "ร้อน",
    rightTh: "เย็น",
    leftEn: "Hot",
    rightEn: "Cold",
    clueTh: "ชาไทยหวานน้อยใส่น้ำแข็ง",
    clueEn: "Iced Matcha Latte",
    target: 124,
  },
  {
    leftTh: "Red Flag",
    rightTh: "Green Flag",
    leftEn: "Red Flag",
    rightEn: "Green Flag",
    clueTh: "จำได้ว่าเราไม่กินผักชี",
    clueEn: "Remembers your coffee order",
    target: 152,
  },
  {
    leftTh: "อาหารหรู",
    rightTh: "ข้างทาง",
    leftEn: "Fine Dining",
    rightEn: "Street Food",
    clueTh: "ชาบูบุฟเฟต์ในห้าง",
    clueEn: "Mall Ramen Shop",
    target: 96,
  },
];

interface HomeScreenProps {
  lang: Language;
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  onStartLocal: () => void;
  onCreateOnline: () => void;
  onJoinOnline: (code: string) => void;
  onOpenDecks: () => void;
  isConnecting: boolean;
  connectionError: string | null;
  totalCardsCount: number;
  initialJoinCode?: string;
}

export function HomeScreen({
  lang,
  playerName,
  onPlayerNameChange,
  onStartLocal,
  onCreateOnline,
  onJoinOnline,
  onOpenDecks,
  isConnecting,
  connectionError,
  totalCardsCount,
  initialJoinCode = "",
}: HomeScreenProps) {
  const t = UI_TEXT[lang];
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [sampleIdx, setSampleIdx] = useState(0);
  const [previewAngle, setPreviewAngle] = useState(118);
  const [previewOpen, setPreviewOpen] = useState(true);

  const sample = DEMO_SAMPLES[sampleIdx];
  const demoPts = calculateDialPoints(sample.target, previewAngle);

  useEffect(() => {
    if (initialJoinCode) {
      setJoinCode(initialJoinCode.toUpperCase());
    }
  }, [initialJoinCode]);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (!clean || isConnecting) return;
    sfx.playClick();
    onJoinOnline(clean);
  };

  const handleNextDemo = () => {
    sfx.playPaperSlide(0.14);
    setSampleIdx((i) => (i + 1) % DEMO_SAMPLES.length);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6 lg:pt-10">
      <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
        {/* Left: Playful Tabletop Title & Mode Entry */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1 className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-4xl font-bold tracking-tight text-[#27221E] sm:text-5xl lg:text-6xl">
              {t.appTitleMain}
            </span>
            <span className="font-hand text-2xl font-bold text-[#FF6B5B] sm:text-3xl lg:text-4xl">
              {t.appTitleTag}
            </span>
          </h1>
          <p className="mt-2 font-hand text-lg font-bold text-[#5E554D] sm:text-xl">
            {t.appSubtitle}
          </p>
          <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-[#5E554D] sm:text-base">
            {t.heroDesc}
          </p>

          {/* Nickname Pill Input */}
          <div className="mt-6 max-w-md">
            <label
              htmlFor="nickname-input"
              className="block text-xs font-bold tracking-wide text-[#5E554D]"
            >
              {t.yourName}
            </label>
            <input
              id="nickname-input"
              type="text"
              maxLength={20}
              value={playerName}
              onChange={(e) => onPlayerNameChange(e.target.value)}
              placeholder={t.yourNamePlaceholder}
              className="mt-1.5 w-full rounded-2xl border-[1.5px] border-[#38312B]/22 bg-[#FFFFFF] px-4 py-3 text-sm font-semibold text-[#27221E] placeholder:font-normal placeholder:text-[#93877C] shadow-[0_2px_0_rgba(56,49,43,0.08)] transition-colors focus:border-[#3E95E5] focus:outline-none"
            />
          </div>

          {/* Vibrant Tactile Game Mode Cards */}
          <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
            {/* Local Pass & Play — Emerald Tabletop Card */}
            <button
              type="button"
              onClick={() => {
                sfx.playClick();
                onStartLocal();
              }}
              className="paper-sheet paper-card-hover group relative flex flex-col items-start rounded-3xl border-[#2FA376]/35 bg-gradient-to-b from-[#FFFFFF] to-[#F1FBF6] p-5 text-left"
            >
              <WashiTape
                color="sage"
                rotate={-3}
                className="absolute -top-2.5 left-5 h-4 w-16"
              />
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2FA376] text-[#FFFFFF] shadow-[0_3px_0_#207A57]">
                <Smartphone className="h-5 w-5" />
              </div>
              <div className="mt-3.5 flex w-full items-center justify-between">
                <span className="font-hand text-lg font-bold text-[#27221E]">
                  {t.playLocal}
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#DFF6EC] text-[#207A57] transition-transform group-hover:translate-x-1">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#5E554D]">
                {t.playLocalDesc}
              </p>
            </button>

            {/* Create Online Room — Coral Tabletop Card */}
            <button
              type="button"
              disabled={isConnecting}
              onClick={() => {
                sfx.playClick();
                onCreateOnline();
              }}
              className="paper-sheet paper-card-hover group relative flex flex-col items-start rounded-3xl border-[#FF6B5B]/35 bg-gradient-to-b from-[#FFFFFF] to-[#FFF4F2] p-5 text-left disabled:opacity-60"
            >
              <WashiTape
                color="coral"
                rotate={3}
                className="absolute -top-2.5 right-5 h-4 w-16"
              />
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FF6B5B] text-[#FFFFFF] shadow-[0_3px_0_#D64536]">
                {isConnecting ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Wifi className="h-5 w-5" />
                )}
              </div>
              <div className="mt-3.5 flex w-full items-center justify-between">
                <span className="font-hand text-lg font-bold text-[#27221E]">
                  {t.createOnline}
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFE8E4] text-[#D64536] transition-transform group-hover:translate-x-1">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#5E554D]">
                {t.createOnlineDesc}
              </p>
            </button>
          </div>

          {/* Join Existing Online Room Strip */}
          <form
            onSubmit={handleJoinSubmit}
            className="paper-sheet-warm mt-4 flex flex-col gap-2.5 rounded-2xl p-3 sm:flex-row sm:items-center"
          >
            <input
              type="text"
              maxLength={6}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder={t.joinOnlinePlaceholder}
              className="flex-1 rounded-xl border-[1.5px] border-[#38312B]/18 bg-[#FFFFFF] px-4 py-2.5 font-mono text-sm font-bold uppercase tracking-widest text-[#27221E] placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-[#93877C] focus:border-[#3E95E5] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!joinCode.trim() || isConnecting}
              className="game-btn btn-sky inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-hand text-sm font-bold"
            >
              {isConnecting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.connecting}
                </>
              ) : (
                <>
                  {t.joinOnline}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {connectionError && (
            <p className="mt-2.5 rounded-xl border border-[#FF6B5B]/45 bg-[#FFE8E4] px-3.5 py-2 text-xs font-bold text-[#D64536]">
              {connectionError}
            </p>
          )}

          {/* Deck Library Link & P2P Note */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5E554D]">
            <button
              type="button"
              onClick={() => {
                sfx.playClick();
                onOpenDecks();
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#E1F1FF] px-3 py-1 font-bold text-[#2870B5] hover:bg-[#D1E9FF] transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5" />
              {t.manageDecks} ({totalCardsCount})
            </button>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Sparkles className="h-3.5 w-3.5 text-[#F5B027]" />
              {t.onlineNote}
            </span>
          </div>
        </motion.div>

        {/* Right: Playable Arcade Mini-Dial Toybox Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <div className="paper-sheet relative rounded-3xl p-4 sm:p-6">
            <WashiTape
              color="butter"
              rotate={-2}
              className="absolute -top-3 left-1/2 -translate-x-1/2 h-5 w-24"
            />

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-hand text-sm font-bold text-[#27221E]">
                  {lang === "th"
                    ? "ลองลากเข็มหน้าปัดเล่นดูสิ!"
                    : "Try dragging the needle!"}
                </span>
                {previewOpen && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-display text-[11px] font-bold tabular-nums transition-colors ${
                      demoPts === 4
                        ? "bg-[#FFE8E4] text-[#D64536]"
                        : demoPts >= 2
                        ? "bg-[#DFF6EC] text-[#207A57]"
                        : "bg-[#F5EFE2] text-[#5E554D]"
                    }`}
                  >
                    {demoPts === 4
                      ? "BULLSEYE +4!"
                      : demoPts > 0
                      ? `+${demoPts} PTS`
                      : "0 PTS"}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleNextDemo}
                  className="btn-paper inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-bold text-[#8C68D3]"
                  title={lang === "th" ? "เปลี่ยนตัวอย่าง" : "Next sample"}
                >
                  <Shuffle className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.playPaperSlide();
                    setPreviewOpen((v) => !v);
                  }}
                  className="btn-paper inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold"
                >
                  {previewOpen ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5 text-[#D64536]" />
                      {lang === "th" ? "ปิดม่าน" : "Close"}
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5 text-[#2FA376]" />
                      {lang === "th" ? "เปิดม่าน" : "Open"}
                    </>
                  )}
                </button>
              </div>
            </div>

            <WavelengthDial
              angle={previewAngle}
              targetAngle={sample.target}
              shutterOpen={previewOpen}
              interactive
              onAngleChange={setPreviewAngle}
              leftLabel={lang === "th" ? sample.leftTh : sample.leftEn}
              rightLabel={lang === "th" ? sample.rightTh : sample.rightEn}
              highlightBullseye={previewOpen && demoPts === 4}
            />

            {/* Interactive Sample Clue Strip */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#F5B027]/35 bg-[#FFF9E8] px-4 py-2.5 text-sm">
              <span className="text-xs font-bold text-[#B5720C]">
                {lang === "th" ? "ตัวอย่างคำใบ้:" : "Sample Clue:"}
              </span>
              <span className="font-hand font-bold text-[#27221E]">
                “{lang === "th" ? sample.clueTh : sample.clueEn}”
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
