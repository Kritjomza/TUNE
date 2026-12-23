"use client";

import React, { useState } from "react";
import {
  BookOpen,
  Check,
  Copy,
  HelpCircle,
  LogOut,
  Music,
  Pencil,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { sfx } from "@/lib/audio";
import { UI_TEXT } from "@/lib/i18n";
import type { Language, PlayConnection } from "@/types/game";

interface HeaderBarProps {
  lang: Language;
  onToggleLang: () => void;
  muted: boolean;
  onToggleMute: () => void;
  bgmEnabled: boolean;
  onToggleBgm: () => void;
  roomCode?: string;
  connection?: PlayConnection | null;
  currentPlayerName?: string;
  onRenameSelf?: (name: string) => void;
  onOpenHowTo: () => void;
  onOpenDecks: () => void;
  onLeaveRoom?: () => void;
}

export function HeaderBar({
  lang,
  onToggleLang,
  muted,
  onToggleMute,
  bgmEnabled,
  onToggleBgm,
  roomCode,
  connection,
  currentPlayerName,
  onRenameSelf,
  onOpenHowTo,
  onOpenDecks,
  onLeaveRoom,
}: HeaderBarProps) {
  const t = UI_TEXT[lang];
  const [copied, setCopied] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  const startEditName = () => {
    sfx.playClick();
    setNameDraft(currentPlayerName ?? "");
    setEditingName(true);
  };

  const commitEditName = (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = nameDraft.trim();
    if (clean && onRenameSelf) {
      sfx.playClick();
      onRenameSelf(clean);
    }
    setEditingName(false);
  };

  const handleCopyCode = async () => {
    if (!roomCode) return;
    sfx.playClick();
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#38312B]/12 bg-[#FAF6ED]/88 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-2 sm:px-6">
        {/* Playful Game Logo Lockup */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#38312B]/28 bg-[#FFFFFF] shadow-[0_2.5px_0_rgba(56,49,43,0.14)]">
            <svg
              viewBox="0 0 32 32"
              className="h-6 w-6"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M 5 22 A 11 11 0 0 1 27 22"
                stroke="#27221E"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M 9.5 13.5 A 11 11 0 0 1 22.5 13.5 L 16 22 Z"
                fill="#FFD166"
                opacity="0.85"
              />
              <path
                d="M 13.5 11.4 A 11 11 0 0 1 18.5 11.4 L 16 22 Z"
                fill="#FF645B"
              />
              <line
                x1="16"
                y1="22"
                x2="21.5"
                y2="12"
                stroke="#27221E"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="16" cy="22" r="2.8" fill="#FF6B5B" stroke="#27221E" strokeWidth="1.2" />
            </svg>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className="font-display text-lg font-bold tracking-tight text-[#27221E] sm:text-xl shrink-0">
                {t.appTitleMain}
              </span>
              <span className="font-hand text-sm font-bold text-[#FF6B5B] truncate hidden xs:inline sm:inline sm:text-base">
                {t.appTitleTag}
              </span>
            </div>
            {roomCode && connection === "online" && (
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 rounded-xl border-[1.5px] border-[#3E95E5]/40 bg-[#E1F1FF] px-2.5 py-0.5 text-xs font-bold text-[#1D5E9A] hover:bg-[#D1E9FF] transition-colors"
                title={t.copyCode}
              >
                <span className="hidden sm:inline opacity-80">{t.roomCode}:</span>
                <span className="font-mono tracking-widest">{roomCode}</span>
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[#207A57]" />
                ) : (
                  <Copy className="h-3 w-3 opacity-80" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {currentPlayerName && onRenameSelf && (
            editingName ? (
              <form
                onSubmit={commitEditName}
                className="flex items-center gap-1 rounded-xl border-[1.5px] border-[#3E95E5] bg-[#FFFFFF] px-2 py-1 shadow-xs"
              >
                <input
                  type="text"
                  autoFocus
                  maxLength={20}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setEditingName(false);
                  }}
                  className="w-24 bg-transparent text-xs font-bold text-[#27221E] focus:outline-none sm:w-28"
                  placeholder={t.yourNamePlaceholder}
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#2FA376] p-1 text-white hover:bg-[#207A57]"
                  aria-label={lang === "th" ? "บันทึกชื่อ" : "Save name"}
                >
                  <Check className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingName(false)}
                  className="rounded-lg p-1 text-[#93877C] hover:text-[#27221E]"
                  aria-label={lang === "th" ? "ยกเลิก" : "Cancel"}
                >
                  <X className="h-3 w-3" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={startEditName}
                className="btn-paper hidden h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-[#27221E] sm:inline-flex"
                title={lang === "th" ? "เปลี่ยนชื่อของคุณ" : "Change your name"}
              >
                <span className="max-w-[96px] truncate">{currentPlayerName}</span>
                <Pencil className="h-3 w-3 text-[#5E554D]" />
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => {
              sfx.playClick();
              onOpenDecks();
            }}
            className="btn-paper inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold sm:px-3"
            title={t.manageDecks}
          >
            <BookOpen className="h-4 w-4 text-[#3E95E5]" />
            <span className="hidden md:inline">{t.manageDecks}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sfx.playClick();
              onOpenHowTo();
            }}
            className="btn-paper inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#8C68D3]"
            aria-label={t.howToPlay}
            title={t.howToPlay}
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              sfx.playClick();
              onToggleLang();
            }}
            className="btn-paper inline-flex h-9 items-center justify-center rounded-xl px-2.5 font-display text-xs font-bold tracking-wide text-[#27221E]"
            title="Switch Language (TH / EN)"
          >
            {lang === "th" ? "TH" : "EN"}
          </button>

          <button
            type="button"
            onClick={onToggleBgm}
            className="btn-paper relative inline-flex h-9 w-9 items-center justify-center rounded-xl"
            aria-label={
              lang === "th"
                ? bgmEnabled
                  ? "ปิดเพลงพื้นหลัง (BGM)"
                  : "เปิดเพลงพื้นหลัง (BGM)"
                : bgmEnabled
                ? "Mute Background Music (BGM)"
                : "Play Background Music (BGM)"
            }
            title={
              lang === "th"
                ? bgmEnabled
                  ? "เพลงพื้นหลัง: เปิด (คลิกเพื่อปิด)"
                  : "เพลงพื้นหลัง: ปิด (คลิกเพื่อเปิด)"
                : bgmEnabled
                ? "BGM: On (click to mute)"
                : "BGM: Off (click to play)"
            }
          >
            <Music
              className={`h-4 w-4 transition-colors ${
                bgmEnabled ? "text-[#FF6B5B]" : "text-[#93877C] opacity-60"
              }`}
            />
            {!bgmEnabled && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute h-[1.8px] w-5 -rotate-45 rounded-full bg-[#93877C]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="btn-paper inline-flex h-9 w-9 items-center justify-center rounded-xl"
            aria-label={
              lang === "th"
                ? muted
                  ? "เปิดเสียงเอฟเฟกต์ (SFX)"
                  : "ปิดเสียงเอฟเฟกต์ (SFX)"
                : muted
                ? "Unmute SFX"
                : "Mute SFX"
            }
            title={
              lang === "th"
                ? muted
                  ? "เสียงเอฟเฟกต์: ปิด"
                  : "เสียงเอฟเฟกต์: เปิด"
                : muted
                ? "SFX: Off"
                : "SFX: On"
            }
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-[#93877C]" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#2FA376]" />
            )}
          </button>

          {onLeaveRoom && (
            <button
              type="button"
              onClick={() => {
                sfx.playClick();
                onLeaveRoom();
              }}
              className="btn-paper inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-bold text-[#D64536]"
              title={t.leaveRoom}
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden lg:inline">{t.leaveRoom}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
