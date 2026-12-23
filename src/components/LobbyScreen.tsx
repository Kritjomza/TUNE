"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  Check,
  Clock,
  Copy,
  Play,
  Plus,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { sfx } from "@/lib/audio";
import { CATEGORY_LABELS, UI_TEXT } from "@/lib/i18n";
import { getActiveCardPool } from "@/lib/randomizer";
import { WashiTape } from "@/components/StationeryDecor";
import type {
  CategoryId,
  GameMode,
  GameState,
  Language,
  RoomSettings,
  TeamId,
} from "@/types/game";

const BUILTIN_CATEGORIES: CategoryId[] = [
  "general",
  "food",
  "popculture",
  "relationships",
  "philosophy",
  "party",
];

interface LobbyScreenProps {
  state: GameState;
  lang: Language;
  localPlayerId: string;
  isHost: boolean;
  onUpdateSettings: (patch: Partial<RoomSettings>) => void;
  onAddLocalPlayer: (name: string) => void;
  onRemoveLocalPlayer: (playerId: string) => void;
  onSwitchTeam: (playerId: string, team: TeamId) => void;
  onRenameTeam: (team: TeamId, name: string) => void;
  onStartGame: () => void;
  onOpenDecks: () => void;
}

export function LobbyScreen({
  state,
  lang,
  localPlayerId,
  isHost,
  onUpdateSettings,
  onAddLocalPlayer,
  onRemoveLocalPlayer,
  onSwitchTeam,
  onRenameTeam,
  onStartGame,
  onOpenDecks,
}: LobbyScreenProps) {
  const t = UI_TEXT[lang];
  const [newPlayerName, setNewPlayerName] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  const canEditSettings = state.connection === "local" || isHost;
  const activePoolCount = getActiveCardPool(
    state.settings,
    state.customCards
  ).length;
  const connectedCount = state.players.filter((p) => p.connected).length;
  const canStart =
    canEditSettings &&
    (state.connection === "local"
      ? state.players.length >= 2
      : connectedCount >= 2);

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlayerName.trim();
    if (!trimmed) return;
    sfx.playClick();
    onAddLocalPlayer(trimmed);
    setNewPlayerName("");
  };

  const toggleCategory = (cat: CategoryId) => {
    if (!canEditSettings) return;
    sfx.playClick();
    const exists = state.settings.enabledCategories.includes(cat);
    const next = exists
      ? state.settings.enabledCategories.filter((c) => c !== cat)
      : [...state.settings.enabledCategories, cat];
    if (next.length === 0) return;
    onUpdateSettings({ enabledCategories: next, customOnly: false });
  };

  const handleCopyInvite = async () => {
    sfx.playClick();
    try {
      const url = `${window.location.origin}${window.location.pathname}?join=${state.roomCode}`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-5 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#27221E] sm:text-3xl">
            {t.lobbyTitle}
          </h1>
          <p className="mt-0.5 text-xs font-medium text-[#5E554D] sm:text-sm">
            {t.totalCardsCount}:{" "}
            <strong className="rounded-full bg-[#FFF4D6] px-2 py-0.5 tabular-nums text-[#B5720C]">
              {activePoolCount}
            </strong>
          </p>
        </div>

        {state.connection === "online" && (
          <div className="paper-sheet flex items-center gap-3 rounded-2xl border-[#3E95E5]/35 bg-[#F2F9FF] px-4 py-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#2870B5]">
                {t.roomCode}
              </div>
              <div className="font-mono text-xl font-bold tracking-[0.22em] text-[#27221E]">
                {state.roomCode}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="game-btn btn-sky inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  {t.copied}
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  {lang === "th" ? "แชร์ลิงก์ห้อง" : "Copy Link"}
                </>
              )}
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-[1.25fr_0.85fr]">
        {/* Left Column: Game Rules & Topic Configuration */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="paper-sheet relative space-y-6 rounded-3xl p-5 sm:p-6"
        >
          <WashiTape
            color="sky"
            rotate={-2}
            className="absolute -top-2.5 left-8 h-4 w-20"
          />

          {/* 1. Game Mode */}
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#27221E]">
              <Sliders className="h-4 w-4 text-[#3E95E5]" />
              {t.gameMode}
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {(
                [
                  {
                    id: "teams" as GameMode,
                    label: t.modeTeams,
                    desc: t.modeTeamsDesc,
                    activeClass:
                      "bg-[#FFE8E4] border-[#FF6B5B] shadow-[0_3px_0_rgba(255,107,91,0.35)]",
                  },
                  {
                    id: "ffa" as GameMode,
                    label: t.modeFfa,
                    desc: t.modeFfaDesc,
                    activeClass:
                      "bg-[#F0E9FF] border-[#8C68D3] shadow-[0_3px_0_rgba(140,104,211,0.35)]",
                  },
                  {
                    id: "coop" as GameMode,
                    label: t.modeCoop,
                    desc: t.modeCoopDesc,
                    activeClass:
                      "bg-[#DFF6EC] border-[#2FA376] shadow-[0_3px_0_rgba(47,163,118,0.35)]",
                  },
                ] as const
              ).map((m) => {
                const selected = state.settings.gameMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={!canEditSettings}
                    onClick={() => {
                      sfx.playClick();
                      onUpdateSettings({ gameMode: m.id });
                    }}
                    className={`rounded-2xl border-2 p-3 text-left transition-all ${
                      selected
                        ? m.activeClass
                        : "border-[#38312B]/14 bg-[#FFFFFF] hover:border-[#38312B]/32"
                    } disabled:cursor-default`}
                  >
                    <div className="font-hand text-sm font-bold text-[#27221E]">
                      {m.label}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#5E554D]">
                      {m.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Target Score / Round Limit & Timers */}
          <div className="grid gap-5 border-t border-[#38312B]/10 pt-5 sm:grid-cols-2">
            {/* Win condition */}
            <div>
              <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[#27221E]">
                <Trophy className="h-4 w-4 text-[#F5B027]" />
                {t.winCondition}
              </div>

              <div className="mb-2.5 inline-flex rounded-xl border border-[#38312B]/16 bg-[#F5EFE2] p-0.5 text-xs">
                <button
                  type="button"
                  disabled={!canEditSettings}
                  onClick={() => {
                    sfx.playClick();
                    onUpdateSettings({ useRoundLimit: false });
                  }}
                  className={`rounded-lg px-3 py-1 font-bold transition-colors ${
                    !state.settings.useRoundLimit
                      ? "bg-[#FFFFFF] text-[#27221E] shadow-xs"
                      : "text-[#5E554D]"
                  }`}
                >
                  {t.targetScore}
                </button>
                <button
                  type="button"
                  disabled={!canEditSettings}
                  onClick={() => {
                    sfx.playClick();
                    onUpdateSettings({ useRoundLimit: true });
                  }}
                  className={`rounded-lg px-3 py-1 font-bold transition-colors ${
                    state.settings.useRoundLimit
                      ? "bg-[#FFFFFF] text-[#27221E] shadow-xs"
                      : "text-[#5E554D]"
                  }`}
                >
                  {t.roundLimit}
                </button>
              </div>

              {!state.settings.useRoundLimit ? (
                <div className="flex flex-wrap gap-1.5">
                  {[10, 15, 20].map((val) => (
                    <button
                      key={val}
                      type="button"
                      disabled={!canEditSettings}
                      onClick={() => {
                        sfx.playClick();
                        onUpdateSettings({ targetScore: val });
                      }}
                      className={`rounded-xl border-[1.5px] px-3.5 py-1.5 text-xs font-bold tabular-nums transition-all ${
                        state.settings.targetScore === val
                          ? "border-[#C4820E] bg-[#FFF4D6] text-[#8F5900] shadow-[0_2px_0_rgba(196,130,14,0.3)]"
                          : "border-[#38312B]/18 bg-[#FFFFFF] text-[#27221E] hover:bg-[#F5EFE2]"
                      }`}
                    >
                      {val} {t.pointsUnit}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {[6, 10, 14, 20].map((val) => (
                    <button
                      key={val}
                      type="button"
                      disabled={!canEditSettings}
                      onClick={() => {
                        sfx.playClick();
                        onUpdateSettings({ maxRounds: val });
                      }}
                      className={`rounded-xl border-[1.5px] px-3 py-1.5 text-xs font-bold tabular-nums transition-all ${
                        state.settings.maxRounds === val
                          ? "border-[#C4820E] bg-[#FFF4D6] text-[#8F5900] shadow-[0_2px_0_rgba(196,130,14,0.3)]"
                          : "border-[#38312B]/18 bg-[#FFFFFF] text-[#27221E] hover:bg-[#F5EFE2]"
                      }`}
                    >
                      {val} {t.roundsUnit}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Timers */}
            <div>
              <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[#27221E]">
                <Clock className="h-4 w-4 text-[#FF6B5B]" />
                {t.timers}
              </div>

              <div className="space-y-2.5">
                <div>
                  <div className="mb-1 text-xs font-semibold text-[#5E554D]">
                    {t.clueTimer}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[0, 30, 60, 90].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        disabled={!canEditSettings}
                        onClick={() => {
                          sfx.playClick();
                          onUpdateSettings({ clueTimerSec: sec });
                        }}
                        className={`rounded-lg border-[1.5px] px-2.5 py-1 text-xs font-bold tabular-nums transition-all ${
                          state.settings.clueTimerSec === sec
                            ? "border-[#2870B5] bg-[#E1F1FF] text-[#1D5E9A]"
                            : "border-[#38312B]/18 bg-[#FFFFFF] text-[#27221E] hover:bg-[#F5EFE2]"
                        }`}
                      >
                        {sec === 0 ? t.timerOff : `${sec}${t.secUnit}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1 text-xs font-semibold text-[#5E554D]">
                    {t.guessTimer}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[0, 30, 60, 90].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        disabled={!canEditSettings}
                        onClick={() => {
                          sfx.playClick();
                          onUpdateSettings({ guessTimerSec: sec });
                        }}
                        className={`rounded-lg border-[1.5px] px-2.5 py-1 text-xs font-bold tabular-nums transition-all ${
                          state.settings.guessTimerSec === sec
                            ? "border-[#2870B5] bg-[#E1F1FF] text-[#1D5E9A]"
                            : "border-[#38312B]/18 bg-[#FFFFFF] text-[#27221E] hover:bg-[#F5EFE2]"
                        }`}
                      >
                        {sec === 0 ? t.timerOff : `${sec}${t.secUnit}`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Team-specific Extra Rules */}
          {state.settings.gameMode === "teams" && (
            <div className="border-t border-[#38312B]/10 pt-5">
              <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[#27221E]">
                <ShieldCheck className="h-4 w-4 text-[#2FA376]" />
                {t.rulesOptions}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#38312B]/12 bg-[#FAF6ED] px-3 py-2 text-xs font-semibold text-[#27221E]">
                  <input
                    type="checkbox"
                    disabled={!canEditSettings}
                    checked={state.settings.enableSteal}
                    onChange={(e) => {
                      sfx.playClick();
                      onUpdateSettings({ enableSteal: e.target.checked });
                    }}
                    className="h-4 w-4 accent-[#FF6B5B]"
                  />
                  {t.enableSteal}
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#38312B]/12 bg-[#FAF6ED] px-3 py-2 text-xs font-semibold text-[#27221E]">
                  <input
                    type="checkbox"
                    disabled={!canEditSettings}
                    checked={state.settings.catchUpRule}
                    onChange={(e) => {
                      sfx.playClick();
                      onUpdateSettings({ catchUpRule: e.target.checked });
                    }}
                    className="h-4 w-4 accent-[#2FA376]"
                  />
                  {t.catchUpRule}
                </label>
              </div>
            </div>
          )}

          {/* 4. Smart Randomizer & Topic Categories */}
          <div className="border-t border-[#38312B]/10 pt-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-[#27221E]">
                  <Sparkles className="h-4 w-4 text-[#F5B027]" />
                  {t.categories}
                </div>
                <p className="mt-0.5 text-xs text-[#5E554D]">
                  {t.smartRandomizerDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  sfx.playClick();
                  onOpenDecks();
                }}
                className="btn-paper inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#2870B5]"
              >
                <BookOpen className="h-3.5 w-3.5" />
                {t.manageDecks} ({state.customCards.length})
              </button>
            </div>

            <label className="mt-3 flex cursor-pointer items-center justify-between rounded-2xl border border-[#2FA376]/30 bg-[#DFF6EC]/50 px-3.5 py-2.5">
              <span className="text-xs font-bold text-[#1D6B4C]">
                {t.smartRandomizer}
              </span>
              <input
                type="checkbox"
                disabled={!canEditSettings}
                checked={state.settings.smartRandomizer}
                onChange={(e) => {
                  sfx.playClick();
                  onUpdateSettings({ smartRandomizer: e.target.checked });
                }}
                className="h-4 w-4 accent-[#2FA376]"
              />
            </label>

            <div className="mt-3 flex flex-wrap gap-2">
              {BUILTIN_CATEGORIES.map((catId) => {
                const info = CATEGORY_LABELS[catId];
                const active =
                  !state.settings.customOnly &&
                  state.settings.enabledCategories.includes(catId);
                return (
                  <button
                    key={catId}
                    type="button"
                    disabled={!canEditSettings}
                    onClick={() => toggleCategory(catId)}
                    style={{
                      backgroundColor: active ? info.bg : "#FFFFFF",
                      borderColor: active ? info.color : "rgba(56,49,43,0.18)",
                      color: active ? info.color : "#5E554D",
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] px-3 py-1.5 text-xs font-bold transition-all hover:scale-[1.02]"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: active ? info.color : "#CFC4B2",
                      }}
                    />
                    {lang === "th" ? info.th : info.en}
                  </button>
                );
              })}
            </div>

            {state.customCards.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-4 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#27221E]">
                  <input
                    type="checkbox"
                    disabled={!canEditSettings}
                    checked={state.settings.includeCustomDeck}
                    onChange={(e) => {
                      sfx.playClick();
                      onUpdateSettings({
                        includeCustomDeck: e.target.checked,
                        customOnly: e.target.checked
                          ? state.settings.customOnly
                          : false,
                      });
                    }}
                    className="h-3.5 w-3.5 accent-[#27221E]"
                  />
                  {t.customCardsIncluded} ({state.customCards.length})
                </label>

                <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#27221E]">
                  <input
                    type="checkbox"
                    disabled={!canEditSettings}
                    checked={state.settings.customOnly}
                    onChange={(e) => {
                      sfx.playClick();
                      onUpdateSettings({
                        customOnly: e.target.checked,
                        includeCustomDeck: true,
                      });
                    }}
                    className="h-3.5 w-3.5 accent-[#27221E]"
                  />
                  {t.customOnlyMode}
                </label>
              </div>
            )}
          </div>
        </motion.section>

        {/* Right Column: Player & Team Roster + Big 3D Start Button */}
        <motion.aside
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="flex flex-col gap-5"
        >
          <div className="paper-sheet relative rounded-3xl p-5 sm:p-6">
            <WashiTape
              color="coral"
              rotate={3}
              className="absolute -top-2.5 right-8 h-4 w-20"
            />

            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#27221E]">
                <Users className="h-4 w-4 text-[#FF6B5B]" />
                {t.playersRoster} ({state.players.length})
              </div>
            </div>

            {state.settings.gameMode === "teams" && canEditSettings && (
              <div className="mb-3 grid grid-cols-2 gap-2">
                <input
                  type="text"
                  maxLength={18}
                  value={state.teamNames.A}
                  onChange={(e) => onRenameTeam("A", e.target.value)}
                  className="rounded-xl border-[1.5px] border-[#2FA376]/50 bg-[#DFF6EC]/70 px-3 py-1.5 text-xs font-bold text-[#1D6B4C] focus:outline-none"
                />
                <input
                  type="text"
                  maxLength={18}
                  value={state.teamNames.B}
                  onChange={(e) => onRenameTeam("B", e.target.value)}
                  className="rounded-xl border-[1.5px] border-[#FF6B5B]/50 bg-[#FFE8E4]/70 px-3 py-1.5 text-xs font-bold text-[#C43C2E] focus:outline-none"
                />
              </div>
            )}

            <ul className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
              {state.players.map((player) => {
                const canSwitchThisPlayer =
                  state.connection === "local" ||
                  isHost ||
                  player.id === localPlayerId;
                return (
                  <li
                    key={player.id}
                    className={`flex items-center justify-between gap-2 rounded-2xl border border-[#38312B]/14 bg-[#FFFFFF] px-3.5 py-2.5 ${
                      !player.connected ? "opacity-45" : ""
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-[#FFFFFF] shadow-xs"
                        style={{ backgroundColor: player.color }}
                      />
                      <span className="truncate text-sm font-bold text-[#27221E]">
                        {player.name}
                      </span>
                      {player.isHost && state.connection === "online" && (
                        <span className="rounded-md bg-[#FFF4D6] px-1.5 py-0.5 text-[10px] font-bold text-[#B5720C]">
                          HOST
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {state.settings.gameMode === "teams" && (
                        <button
                          type="button"
                          disabled={!canSwitchThisPlayer}
                          onClick={() => {
                            sfx.playClick();
                            onSwitchTeam(
                              player.id,
                              player.team === "A" ? "B" : "A"
                            );
                          }}
                          className={`max-w-[115px] truncate rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                            player.team === "A"
                              ? "border-[#2FA376]/35 bg-[#DFF6EC] text-[#1D6B4C]"
                              : "border-[#FF6B5B]/35 bg-[#FFE8E4] text-[#C43C2E]"
                          }`}
                        >
                          {player.team === "A"
                            ? state.teamNames.A
                            : state.teamNames.B}
                        </button>
                      )}

                      {state.connection === "local" &&
                        state.players.length > 2 && (
                          <button
                            type="button"
                            onClick={() => {
                              sfx.playClick();
                              onRemoveLocalPlayer(player.id);
                            }}
                            className="rounded-lg p-1 text-[#93877C] hover:bg-[#FFE8E4] hover:text-[#D64536]"
                            aria-label="Remove player"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                    </div>
                  </li>
                );
              })}
            </ul>

            {state.connection === "local" && (
              <form onSubmit={handleAddPlayer} className="mt-3 flex gap-2">
                <input
                  type="text"
                  maxLength={18}
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  placeholder={t.yourNamePlaceholder}
                  className="flex-1 rounded-xl border border-[#38312B]/20 bg-[#FAF6ED] px-3 py-2 text-xs font-semibold text-[#27221E] placeholder:font-normal placeholder:text-[#93877C] focus:border-[#3E95E5] focus:bg-[#FFFFFF] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!newPlayerName.trim()}
                  className="btn-paper inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t.addPlayer}
                </button>
              </form>
            )}
          </div>

          {/* Tactile 3D Start Game Console */}
          <div className="paper-sheet-warm rounded-3xl p-5">
            {canEditSettings ? (
              <>
                <button
                  type="button"
                  disabled={!canStart}
                  onClick={() => {
                    sfx.playLockIn();
                    onStartGame();
                  }}
                  className="game-btn btn-emerald flex w-full items-center justify-center gap-2 rounded-2xl py-4 font-hand text-lg font-bold"
                >
                  <Play className="h-5 w-5 fill-current" />
                  {t.startGame}
                </button>
                {!canStart && (
                  <p className="mt-2.5 text-center text-xs font-bold text-[#D64536]">
                    {t.needMorePlayers}
                  </p>
                )}
              </>
            ) : (
              <p className="py-2 text-center font-hand text-sm font-bold text-[#5E554D]">
                {t.waitingForHost}
              </p>
            )}
          </div>
        </motion.aside>
      </div>
    </main>
  );
}
