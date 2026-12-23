"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeftRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Pencil,
  Play,
  Plus,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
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
  Player,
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
  onAddLocalPlayer: (name: string, team?: TeamId) => void;
  onRemoveLocalPlayer: (playerId: string) => void;
  onRenamePlayer: (playerId: string, name: string) => void;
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
  onRenamePlayer,
  onSwitchTeam,
  onRenameTeam,
  onStartGame,
  onOpenDecks,
}: LobbyScreenProps) {
  const t = UI_TEXT[lang];
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newPlayerTeam, setNewPlayerTeam] = useState<TeamId>("A");
  const [copiedLink, setCopiedLink] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Inline player rename state
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");

  const canEditSettings = state.connection === "local" || isHost;
  const activePoolCount = getActiveCardPool(
    state.settings,
    state.customCards
  ).length;
  const activePlayers =
    state.connection === "local"
      ? state.players
      : state.players.filter((p) => p.connected);
  const canStart = canEditSettings && activePlayers.length >= 2;

  const teamAPlayers = state.players.filter((p) => p.team === "A");
  const teamBPlayers = state.players.filter((p) => p.team === "B");
  const teamAConnected = activePlayers.filter((p) => p.team === "A").length;
  const teamBConnected = activePlayers.filter((p) => p.team === "B").length;

  const me = state.players.find((p) => p.id === localPlayerId);

  const showTeamSizeWarning =
    state.settings.gameMode === "teams" &&
    state.connection === "online" &&
    (teamAConnected < 2 || teamBConnected < 2);

  const startEditingPlayer = (player: Player) => {
    sfx.playClick();
    setEditingPlayerId(player.id);
    setNameDraft(player.name);
  };

  const commitEditingPlayer = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (editingPlayerId && nameDraft.trim()) {
      sfx.playClick();
      onRenamePlayer(editingPlayerId, nameDraft.trim());
    }
    setEditingPlayerId(null);
  };

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlayerName.trim();
    if (!trimmed) return;
    sfx.playClick();
    onAddLocalPlayer(
      trimmed,
      state.settings.gameMode === "teams" ? newPlayerTeam : undefined
    );
    setNewPlayerName("");
    // Auto-alternate next suggested team for convenience
    setNewPlayerTeam((prev) => (prev === "A" ? "B" : "A"));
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

  const renderPlayerRow = (player: Player, showTeamSwap: boolean) => {
    const isSelf = player.id === localPlayerId;
    const canRename = state.connection === "local" || isSelf;
    const canSwap =
      showTeamSwap && (state.connection === "local" || isHost || isSelf);
    const isEditing = editingPlayerId === player.id;

    return (
      <li
        key={player.id}
        className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 transition-colors ${
          isSelf
            ? "border-[#3E95E5]/45 bg-[#F2F9FF]"
            : "border-[#38312B]/12 bg-[#FFFFFF]"
        } ${!player.connected ? "opacity-45" : ""}`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className="h-3 w-3 shrink-0 rounded-full border-2 border-[#FFFFFF] shadow-xs"
            style={{ backgroundColor: player.color }}
          />
          {isEditing ? (
            <form
              onSubmit={commitEditingPlayer}
              className="flex min-w-0 flex-1 items-center gap-1"
            >
              <input
                type="text"
                autoFocus
                maxLength={20}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setEditingPlayerId(null);
                }}
                className="min-w-0 flex-1 rounded-lg border border-[#3E95E5] bg-[#FFFFFF] px-2 py-0.5 text-xs font-bold text-[#27221E] focus:outline-none"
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
                onClick={() => setEditingPlayerId(null)}
                className="rounded-lg p-1 text-[#93877C] hover:text-[#27221E]"
                aria-label={lang === "th" ? "ยกเลิก" : "Cancel"}
              >
                <X className="h-3 w-3" />
              </button>
            </form>
          ) : (
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-sm font-bold text-[#27221E]">
                {player.name}
              </span>
              {isSelf && state.connection === "online" && (
                <span className="shrink-0 rounded-md bg-[#E1F1FF] px-1.5 py-0.5 text-[10px] font-bold text-[#1D5E9A]">
                  {lang === "th" ? "คุณ" : "YOU"}
                </span>
              )}
              {player.isHost && state.connection === "online" && (
                <span className="shrink-0 rounded-md bg-[#FFF4D6] px-1.5 py-0.5 text-[10px] font-bold text-[#B5720C]">
                  HOST
                </span>
              )}
            </div>
          )}
        </div>

        {!isEditing && (
          <div className="flex shrink-0 items-center gap-1">
            {canRename && (
              <button
                type="button"
                onClick={() => startEditingPlayer(player)}
                className="rounded-lg p-1.5 text-[#5E554D] hover:bg-[#F5EFE2] hover:text-[#27221E]"
                title={lang === "th" ? "เปลี่ยนชื่อ" : "Rename"}
                aria-label={lang === "th" ? "เปลี่ยนชื่อ" : "Rename"}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}

            {canSwap && (
              <button
                type="button"
                onClick={() => {
                  sfx.playClick();
                  onSwitchTeam(player.id, player.team === "A" ? "B" : "A");
                }}
                className="rounded-lg border border-[#38312B]/15 bg-[#FAF6ED] px-2 py-1 text-[11px] font-bold text-[#5E554D] hover:bg-[#EAE1CE] hover:text-[#27221E]"
                title={lang === "th" ? "ย้ายไปอีกทีม" : "Move to other team"}
              >
                <ArrowLeftRight className="h-3 w-3" />
              </button>
            )}

            {state.connection === "local" && state.players.length > 2 && (
              <button
                type="button"
                onClick={() => {
                  sfx.playClick();
                  onRemoveLocalPlayer(player.id);
                }}
                className="rounded-lg p-1.5 text-[#93877C] hover:bg-[#FFE8E4] hover:text-[#D64536]"
                aria-label="Remove player"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </li>
    );
  };

  const advancedSummary =
    lang === "th"
      ? [
          state.settings.clueTimerSec === 0 &&
          state.settings.guessTimerSec === 0
            ? "ไม่จับเวลา"
            : `จับเวลา ${state.settings.clueTimerSec}วิ / ${state.settings.guessTimerSec}วิ`,
          state.settings.gameMode === "teams"
            ? state.settings.enableSteal
              ? "แย่งแต้มเปิด"
              : "แย่งแต้มปิด"
            : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : [
          state.settings.clueTimerSec === 0 &&
          state.settings.guessTimerSec === 0
            ? "No timer"
            : `Timer ${state.settings.clueTimerSec}s / ${state.settings.guessTimerSec}s`,
          state.settings.gameMode === "teams"
            ? state.settings.enableSteal
              ? "Steal On"
              : "Steal Off"
            : null,
        ]
          .filter(Boolean)
          .join(" · ");

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-5 sm:px-6">
      {/* Top Room Header */}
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

      {/* Main 2-Column Layout: Players & Teams FIRST on mobile so joining teams & starting is effortless */}
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        {/* COLUMN 1 (Right on desktop, Top on mobile): Players, Clear Team Selection & Start */}
        <motion.aside
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-5 lg:order-2"
        >
          <div className="paper-sheet relative rounded-3xl p-5 sm:p-6">
            <WashiTape
              color="coral"
              rotate={3}
              className="absolute -top-2.5 right-8 h-4 w-20"
            />

            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#27221E]">
                <Users className="h-4 w-4 text-[#FF6B5B]" />
                {t.playersRoster} ({activePlayers.length})
              </div>
              <span className="text-[11px] font-medium text-[#5E554D]">
                {lang === "th"
                  ? "กด ✏️ เพื่อเปลี่ยนชื่อได้ตลอด"
                  : "Click ✏️ to rename anytime"}
              </span>
            </div>

            {/* TWO CLEAR SIDE-BY-SIDE TEAM CARDS when in 2-Team mode */}
            {state.settings.gameMode === "teams" ? (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  {/* TEAM A CARD */}
                  <div className="flex flex-col rounded-2xl border-2 border-[#2FA376]/45 bg-[#F1FBF6] p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      {canEditSettings ? (
                        <input
                          type="text"
                          maxLength={18}
                          value={state.teamNames.A}
                          onChange={(e) => onRenameTeam("A", e.target.value)}
                          className="min-w-0 flex-1 rounded-lg border border-[#2FA376]/35 bg-[#FFFFFF] px-2.5 py-1 text-xs font-bold text-[#1D6B4C] focus:border-[#2FA376] focus:outline-none"
                          aria-label="Team A name"
                        />
                      ) : (
                        <span className="truncate font-hand text-sm font-bold text-[#1D6B4C]">
                          {state.teamNames.A}
                        </span>
                      )}
                      <span className="shrink-0 rounded-full bg-[#DFF6EC] px-2 py-0.5 text-[11px] font-bold text-[#1D6B4C] tabular-nums">
                        {teamAPlayers.length} {lang === "th" ? "คน" : ""}
                      </span>
                    </div>

                    <ul className="min-h-[76px] flex-1 space-y-1.5">
                      {teamAPlayers.length > 0 ? (
                        teamAPlayers.map((p) => renderPlayerRow(p, true))
                      ) : (
                        <li className="flex h-full min-h-[68px] items-center justify-center rounded-xl border border-dashed border-[#2FA376]/35 text-xs font-medium text-[#207A57]/70">
                          {lang === "th" ? "ยังไม่มีผู้เล่น" : "No players yet"}
                        </li>
                      )}
                    </ul>

                    {state.connection === "online" && me && me.team !== "A" && (
                      <button
                        type="button"
                        onClick={() => {
                          sfx.playClick();
                          onSwitchTeam(localPlayerId, "A");
                        }}
                        className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#2FA376] py-2 text-xs font-bold text-white shadow-[0_2px_0_#207A57] transition-transform hover:brightness-105 active:translate-y-0.5"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        {lang === "th" ? "ย้ายมาอยู่ทีมนี้" : "Join This Team"}
                      </button>
                    )}
                    {state.connection === "online" && me && me.team === "A" && (
                      <div className="mt-2.5 rounded-xl bg-[#DFF6EC] py-1.5 text-center text-[11px] font-bold text-[#1D6B4C]">
                        ✓ {lang === "th" ? "คุณอยู่ทีมนี้" : "You're on this team"}
                      </div>
                    )}
                  </div>

                  {/* TEAM B CARD */}
                  <div className="flex flex-col rounded-2xl border-2 border-[#FF6B5B]/45 bg-[#FFF4F2] p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      {canEditSettings ? (
                        <input
                          type="text"
                          maxLength={18}
                          value={state.teamNames.B}
                          onChange={(e) => onRenameTeam("B", e.target.value)}
                          className="min-w-0 flex-1 rounded-lg border border-[#FF6B5B]/35 bg-[#FFFFFF] px-2.5 py-1 text-xs font-bold text-[#C43C2E] focus:border-[#FF6B5B] focus:outline-none"
                          aria-label="Team B name"
                        />
                      ) : (
                        <span className="truncate font-hand text-sm font-bold text-[#C43C2E]">
                          {state.teamNames.B}
                        </span>
                      )}
                      <span className="shrink-0 rounded-full bg-[#FFE8E4] px-2 py-0.5 text-[11px] font-bold text-[#C43C2E] tabular-nums">
                        {teamBPlayers.length} {lang === "th" ? "คน" : ""}
                      </span>
                    </div>

                    <ul className="min-h-[76px] flex-1 space-y-1.5">
                      {teamBPlayers.length > 0 ? (
                        teamBPlayers.map((p) => renderPlayerRow(p, true))
                      ) : (
                        <li className="flex h-full min-h-[68px] items-center justify-center rounded-xl border border-dashed border-[#FF6B5B]/35 text-xs font-medium text-[#C43C2E]/70">
                          {lang === "th" ? "ยังไม่มีผู้เล่น" : "No players yet"}
                        </li>
                      )}
                    </ul>

                    {state.connection === "online" && me && me.team !== "B" && (
                      <button
                        type="button"
                        onClick={() => {
                          sfx.playClick();
                          onSwitchTeam(localPlayerId, "B");
                        }}
                        className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#FF6B5B] py-2 text-xs font-bold text-white shadow-[0_2px_0_#D64536] transition-transform hover:brightness-105 active:translate-y-0.5"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        {lang === "th" ? "ย้ายมาอยู่ทีมนี้" : "Join This Team"}
                      </button>
                    )}
                    {state.connection === "online" && me && me.team === "B" && (
                      <div className="mt-2.5 rounded-xl bg-[#FFE8E4] py-1.5 text-center text-[11px] font-bold text-[#C43C2E]">
                        ✓ {lang === "th" ? "คุณอยู่ทีมนี้" : "You're on this team"}
                      </div>
                    )}
                  </div>
                </div>

                {/* Friendly guidance when playing 2-Team online with <2 per team */}
                {showTeamSizeWarning && (
                  <div className="rounded-2xl border border-[#F5B027]/50 bg-[#FFF9E8] p-3 text-xs text-[#7D4F00]">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D9820B]" />
                      <div className="space-y-2">
                        <p className="font-semibold leading-relaxed">
                          {lang === "th"
                            ? "โหมด 2 ทีมตามกติกาจริง ควรมีทีมละอย่างน้อย 2 คน (1 คนใบ้ + 1 คนทายในทีมเดียวกัน) — ถ้าเล่นกัน 2–3 คน แนะนำโหมดร่วมมือหรือแข่งเดี่ยวครับ (หรือจะเริ่มเลยก็ได้ ระบบจะให้อีกฝั่งช่วยหมุนเข็มแทนให้)"
                            : "Classic 2-Team Wavelength needs 2+ players per team (1 Psychic + 1+ Guesser). With 2–3 players, Co-op or FFA plays best! (If you start anyway, the other player will turn the dial for solo teams.)"}
                        </p>
                        {canEditSettings && (
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                sfx.playClick();
                                onUpdateSettings({ gameMode: "coop" });
                              }}
                              className="rounded-lg border border-[#2FA376]/45 bg-[#DFF6EC] px-2.5 py-1 text-[11px] font-bold text-[#1D6B4C] hover:brightness-95"
                            >
                              {lang === "th"
                                ? "เปลี่ยนเป็น ร่วมมือกัน (Co-op)"
                                : "Switch to Co-op"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                sfx.playClick();
                                onUpdateSettings({ gameMode: "ffa" });
                              }}
                              className="rounded-lg border border-[#8C68D3]/45 bg-[#F0E9FF] px-2.5 py-1 text-[11px] font-bold text-[#6643AA] hover:brightness-95"
                            >
                              {lang === "th"
                                ? "เปลี่ยนเป็น แข่งเดี่ยว (FFA)"
                                : "Switch to FFA"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* SINGLE ROSTER for FFA & Co-op */
              <ul className="max-h-[280px] space-y-2 overflow-y-auto pr-1">
                {state.players.map((player) => renderPlayerRow(player, false))}
              </ul>
            )}

            {/* Add Local Player Form */}
            {state.connection === "local" && (
              <form
                onSubmit={handleAddPlayer}
                className="mt-3.5 flex flex-wrap gap-2"
              >
                <input
                  type="text"
                  maxLength={18}
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  placeholder={
                    lang === "th" ? "เพิ่มชื่อเพื่อน..." : "Add friend's name..."
                  }
                  className="min-w-[140px] flex-1 rounded-xl border border-[#38312B]/20 bg-[#FAF6ED] px-3 py-2 text-xs font-semibold text-[#27221E] placeholder:font-normal placeholder:text-[#93877C] focus:border-[#3E95E5] focus:bg-[#FFFFFF] focus:outline-none"
                />
                {state.settings.gameMode === "teams" && (
                  <button
                    type="button"
                    onClick={() => {
                      sfx.playClick();
                      setNewPlayerTeam((prev) => (prev === "A" ? "B" : "A"));
                    }}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors ${
                      newPlayerTeam === "A"
                        ? "border-[#2FA376]/45 bg-[#DFF6EC] text-[#1D6B4C]"
                        : "border-[#FF6B5B]/45 bg-[#FFE8E4] text-[#C43C2E]"
                    }`}
                  >
                    {newPlayerTeam === "A"
                      ? state.teamNames.A
                      : state.teamNames.B}
                  </button>
                )}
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

          {/* Big 3D Start Button */}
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

        {/* COLUMN 2 (Left on desktop): Clean, Scannable Game Settings */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04 }}
          className="paper-sheet relative space-y-5 rounded-3xl p-5 sm:p-6 lg:order-1"
        >
          <WashiTape
            color="sky"
            rotate={-2}
            className="absolute -top-2.5 left-8 h-4 w-20"
          />

          {/* 1. Game Mode */}
          <div>
            <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[#27221E]">
              <Sliders className="h-4 w-4 text-[#3E95E5]" />
              {t.gameMode}
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {(
                [
                  {
                    id: "teams" as GameMode,
                    label: t.modeTeams,
                    badge: lang === "th" ? "แนะนำ 4+ คน" : "Best 4+ players",
                    desc: t.modeTeamsDesc,
                    activeClass:
                      "bg-[#FFE8E4] border-[#FF6B5B] shadow-[0_3px_0_rgba(255,107,91,0.35)]",
                  },
                  {
                    id: "coop" as GameMode,
                    label: t.modeCoop,
                    badge: lang === "th" ? "2+ คน" : "2+ players",
                    desc: t.modeCoopDesc,
                    activeClass:
                      "bg-[#DFF6EC] border-[#2FA376] shadow-[0_3px_0_rgba(47,163,118,0.35)]",
                  },
                  {
                    id: "ffa" as GameMode,
                    label: t.modeFfa,
                    badge: lang === "th" ? "2+ คน" : "2+ players",
                    desc: t.modeFfaDesc,
                    activeClass:
                      "bg-[#F0E9FF] border-[#8C68D3] shadow-[0_3px_0_rgba(140,104,211,0.35)]",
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
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-hand text-sm font-bold text-[#27221E]">
                        {m.label}
                      </span>
                      <span className="rounded-full bg-[#FFFFFF]/80 px-1.5 py-0.5 text-[10px] font-bold text-[#5E554D]">
                        {m.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#5E554D]">
                      {m.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Target Score / Round Limit */}
          <div className="border-t border-[#38312B]/10 pt-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#27221E]">
                <Trophy className="h-4 w-4 text-[#F5B027]" />
                {t.winCondition}
              </div>

              <div className="inline-flex rounded-xl border border-[#38312B]/16 bg-[#F5EFE2] p-0.5 text-xs">
                <button
                  type="button"
                  disabled={!canEditSettings}
                  onClick={() => {
                    sfx.playClick();
                    onUpdateSettings({ useRoundLimit: false });
                  }}
                  className={`rounded-lg px-2.5 py-1 font-bold transition-colors ${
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
                  className={`rounded-lg px-2.5 py-1 font-bold transition-colors ${
                    state.settings.useRoundLimit
                      ? "bg-[#FFFFFF] text-[#27221E] shadow-xs"
                      : "text-[#5E554D]"
                  }`}
                >
                  {t.roundLimit}
                </button>
              </div>
            </div>

            {!state.settings.useRoundLimit ? (
              <div className="flex flex-wrap gap-2">
                {[10, 15, 20].map((val) => (
                  <button
                    key={val}
                    type="button"
                    disabled={!canEditSettings}
                    onClick={() => {
                      sfx.playClick();
                      onUpdateSettings({ targetScore: val });
                    }}
                    className={`rounded-xl border-[1.5px] px-4 py-1.5 text-xs font-bold tabular-nums transition-all ${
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
              <div className="flex flex-wrap gap-2">
                {[6, 10, 14, 20].map((val) => (
                  <button
                    key={val}
                    type="button"
                    disabled={!canEditSettings}
                    onClick={() => {
                      sfx.playClick();
                      onUpdateSettings({ maxRounds: val });
                    }}
                    className={`rounded-xl border-[1.5px] px-3.5 py-1.5 text-xs font-bold tabular-nums transition-all ${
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

          {/* 3. Topic Categories */}
          <div className="border-t border-[#38312B]/10 pt-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#27221E]">
                <Sparkles className="h-4 w-4 text-[#F5B027]" />
                {t.categories}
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

            <div className="flex flex-wrap gap-2">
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

          {/* 4. Collapsible Advanced Options (Timers, Extra Rules, Smart Randomizer) */}
          <div className="border-t border-[#38312B]/10 pt-3">
            <button
              type="button"
              onClick={() => {
                sfx.playClick();
                setShowAdvanced((v) => !v);
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-[#38312B]/12 bg-[#FAF6ED] px-3.5 py-2.5 text-left transition-colors hover:bg-[#F5EFE2]"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#27221E]">
                  {lang === "th"
                    ? "ตั้งค่าเพิ่มเติม (จับเวลา / กติกาเสริม)"
                    : "More Options (Timers / Extra Rules)"}
                </span>
                <span className="rounded-full bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-semibold text-[#5E554D]">
                  {advancedSummary}
                </span>
              </div>
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-[#5E554D]" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-[#5E554D]" />
              )}
            </button>

            {showAdvanced && (
              <div className="mt-3 space-y-4 rounded-2xl border border-[#38312B]/10 bg-[#FAF6ED]/60 p-4">
                {/* Timers */}
                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#27221E]">
                    <Clock className="h-3.5 w-3.5 text-[#FF6B5B]" />
                    {t.timers}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <div className="mb-1 text-[11px] font-semibold text-[#5E554D]">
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
                      <div className="mb-1 text-[11px] font-semibold text-[#5E554D]">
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

                {/* Team-specific rules */}
                {state.settings.gameMode === "teams" && (
                  <div className="border-t border-[#38312B]/10 pt-3">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#27221E]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#2FA376]" />
                      {t.rulesOptions}
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#27221E]">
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

                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#27221E]">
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

                {/* Smart randomizer */}
                <label className="flex cursor-pointer items-center justify-between border-t border-[#38312B]/10 pt-3">
                  <div>
                    <div className="text-xs font-bold text-[#1D6B4C]">
                      {t.smartRandomizer}
                    </div>
                    <div className="text-[11px] text-[#5E554D]">
                      {t.smartRandomizerDesc}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!canEditSettings}
                    checked={state.settings.smartRandomizer}
                    onChange={(e) => {
                      sfx.playClick();
                      onUpdateSettings({ smartRandomizer: e.target.checked });
                    }}
                    className="h-4 w-4 shrink-0 accent-[#2FA376]"
                  />
                </label>
              </div>
            )}
          </div>
        </motion.section>
      </div>
    </main>
  );
}
