"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookmarkPlus,
  FolderOpen,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { BUILTIN_SPECTRUMS } from "@/data/spectrums";
import { sfx } from "@/lib/audio";
import { CATEGORY_LABELS, UI_TEXT } from "@/lib/i18n";
import { loadSavedDecks, saveSavedDecks } from "@/lib/randomizer";
import type {
  CategoryId,
  CustomDeck,
  Language,
  SpectrumCard,
} from "@/types/game";

interface TopicDeckModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  customCards: SpectrumCard[];
  onChangeCustomCards: (cards: SpectrumCard[]) => void;
}

export function TopicDeckModal({
  open,
  onClose,
  lang,
  customCards,
  onChangeCustomCards,
}: TopicDeckModalProps) {
  const t = UI_TEXT[lang];
  const [tab, setTab] = useState<"custom" | "browse">("custom");
  const [leftTh, setLeftTh] = useState("");
  const [rightTh, setRightTh] = useState("");
  const [leftEn, setLeftEn] = useState("");
  const [rightEn, setRightEn] = useState("");
  const [deckName, setDeckName] = useState("");
  const [savedDecks, setSavedDecks] = useState<CustomDeck[]>([]);
  const [browseCategory, setBrowseCategory] = useState<CategoryId | "all">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (open) {
      setSavedDecks(loadSavedDecks());
    }
  }, [open]);

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    const lt = leftTh.trim();
    const rt = rightTh.trim();
    if (!lt || !rt) return;

    sfx.playPaperSlide(0.12);
    const newCard: SpectrumCard = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      leftTh: lt,
      rightTh: rt,
      leftEn: leftEn.trim() || lt,
      rightEn: rightEn.trim() || rt,
      category: "custom",
      difficulty: 2,
      isCustom: true,
    };

    onChangeCustomCards([newCard, ...customCards]);
    setLeftTh("");
    setRightTh("");
    setLeftEn("");
    setRightEn("");
  };

  const handleDeleteCard = (id: string) => {
    sfx.playClick();
    onChangeCustomCards(customCards.filter((c) => c.id !== id));
  };

  const handleSaveDeck = (e: React.FormEvent) => {
    e.preventDefault();
    const name = deckName.trim();
    if (!name || customCards.length === 0) return;
    sfx.playStamp();
    const newDeck: CustomDeck = {
      id: `deck-${Date.now()}`,
      name,
      cards: customCards,
      createdAt: Date.now(),
    };
    const nextDecks = [newDeck, ...savedDecks];
    setSavedDecks(nextDecks);
    saveSavedDecks(nextDecks);
    setDeckName("");
  };

  const handleLoadDeck = (deck: CustomDeck) => {
    sfx.playPaperSlide();
    onChangeCustomCards(deck.cards);
  };

  const handleDeleteDeck = (id: string) => {
    sfx.playClick();
    const nextDecks = savedDecks.filter((d) => d.id !== id);
    setSavedDecks(nextDecks);
    saveSavedDecks(nextDecks);
  };

  const filteredBuiltin = BUILTIN_SPECTRUMS.filter((c) => {
    if (browseCategory !== "all" && c.category !== browseCategory) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.leftTh.toLowerCase().includes(q) ||
      c.rightTh.toLowerCase().includes(q) ||
      c.leftEn.toLowerCase().includes(q) ||
      c.rightEn.toLowerCase().includes(q)
    );
  });

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D2824]/40 p-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={t.deckTitle}
            className="paper-sheet flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#3B342E]/12 px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#2D2824]">
                  {t.deckTitle}
                </h2>
                <p className="text-xs text-[#685F57]">
                  {BUILTIN_SPECTRUMS.length} built-in + {customCards.length}{" "}
                  custom
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="btn-paper flex h-8 w-8 items-center justify-center rounded-xl"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-[#3B342E]/10 bg-[#F9F4E8] px-5 py-2.5">
              <button
                type="button"
                onClick={() => setTab("custom")}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  tab === "custom"
                    ? "bg-[#2D2824] text-[#FFFEFA]"
                    : "text-[#685F57] hover:bg-[#EAE1CE]/60"
                }`}
              >
                {t.addCustomTopic} ({customCards.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("browse")}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  tab === "browse"
                    ? "bg-[#2D2824] text-[#FFFEFA]"
                    : "text-[#685F57] hover:bg-[#EAE1CE]/60"
                }`}
              >
                {lang === "th" ? "ดูคลังหัวข้อทั้งหมด" : "Browse Built-in Deck"}{" "}
                ({BUILTIN_SPECTRUMS.length})
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {tab === "custom" ? (
                <div className="space-y-6">
                  {/* Add Custom Spectrum Form */}
                  <form
                    onSubmit={handleAddCard}
                    className="rounded-2xl border border-[#3B342E]/16 bg-[#F9F4E8] p-4"
                  >
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        maxLength={40}
                        value={leftTh}
                        onChange={(e) => setLeftTh(e.target.value)}
                        placeholder={t.leftPoleTh}
                        className="rounded-xl border border-[#3B342E]/20 bg-[#FFFEFA] px-3 py-2 text-xs font-medium text-[#2D2824] placeholder:text-[#9A8F84] focus:border-[#4A7FA7] focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        maxLength={40}
                        value={rightTh}
                        onChange={(e) => setRightTh(e.target.value)}
                        placeholder={t.rightPoleTh}
                        className="rounded-xl border border-[#3B342E]/20 bg-[#FFFEFA] px-3 py-2 text-xs font-medium text-[#2D2824] placeholder:text-[#9A8F84] focus:border-[#4A7FA7] focus:outline-none"
                      />
                      <input
                        type="text"
                        maxLength={40}
                        value={leftEn}
                        onChange={(e) => setLeftEn(e.target.value)}
                        placeholder={t.leftPoleEn}
                        className="rounded-xl border border-[#3B342E]/15 bg-[#FFFEFA] px-3 py-1.5 text-xs text-[#2D2824] placeholder:text-[#9A8F84] focus:border-[#4A7FA7] focus:outline-none"
                      />
                      <input
                        type="text"
                        maxLength={40}
                        value={rightEn}
                        onChange={(e) => setRightEn(e.target.value)}
                        placeholder={t.rightPoleEn}
                        className="rounded-xl border border-[#3B342E]/15 bg-[#FFFEFA] px-3 py-1.5 text-xs text-[#2D2824] placeholder:text-[#9A8F84] focus:border-[#4A7FA7] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn-ink mt-3 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t.addTopicBtn}
                    </button>
                  </form>

                  {/* Current Custom Cards List */}
                  <div>
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#685F57]">
                      {lang === "th"
                        ? "หัวข้อที่คุณสร้างไว้ในห้องนี้"
                        : "Active Custom Topics"}
                    </h3>
                    {customCards.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-[#3B342E]/20 py-6 text-center text-xs text-[#9A8F84]">
                        {lang === "th"
                          ? "ยังไม่มีหัวข้อที่สร้างเอง — ลองเพิ่มคู่คำฮาๆ ของแก๊งคุณด้านบนได้เลย!"
                          : "No custom topics yet — add your group's inside jokes above!"}
                      </p>
                    ) : (
                      <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {customCards.map((card) => (
                          <li
                            key={card.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[#3B342E]/14 bg-[#FFFEFA] px-3 py-2 text-xs"
                          >
                            <span className="font-semibold text-[#2D2824]">
                              {lang === "th" ? card.leftTh : card.leftEn}{" "}
                              <span className="mx-1 text-[#9A8F84]">↔</span>{" "}
                              {lang === "th" ? card.rightTh : card.rightEn}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteCard(card.id)}
                              className="rounded-lg p-1 text-[#9A8F84] hover:bg-[#FCEAE6] hover:text-[#C84B3D]"
                              aria-label={t.deleteBtn}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Save as Personal Deck */}
                  {customCards.length > 0 && (
                    <form
                      onSubmit={handleSaveDeck}
                      className="flex flex-col gap-2 border-t border-[#3B342E]/10 pt-4 sm:flex-row"
                    >
                      <input
                        type="text"
                        maxLength={28}
                        value={deckName}
                        onChange={(e) => setDeckName(e.target.value)}
                        placeholder={t.deckNamePlaceholder}
                        className="flex-1 rounded-xl border border-[#3B342E]/20 bg-[#FFFEFA] px-3 py-2 text-xs font-medium text-[#2D2824] focus:border-[#4A7FA7] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!deckName.trim()}
                        className="btn-paper inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-[#3E7D5A] disabled:opacity-45"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        {t.saveDeck}
                      </button>
                    </form>
                  )}

                  {/* Saved Personal Decks */}
                  {savedDecks.length > 0 && (
                    <div className="border-t border-[#3B342E]/10 pt-4">
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#685F57]">
                        {t.savedDecks}
                      </h3>
                      <div className="space-y-2">
                        {savedDecks.map((deck) => (
                          <div
                            key={deck.id}
                            className="flex items-center justify-between rounded-xl border border-[#3B342E]/14 bg-[#F9F4E8] px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <div className="font-bold text-[#2D2824]">
                                {deck.name}
                              </div>
                              <div className="text-[11px] text-[#685F57]">
                                {deck.cards.length} topics
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleLoadDeck(deck)}
                                className="btn-paper inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-[#4A7FA7]"
                              >
                                <FolderOpen className="h-3 w-3" />
                                {t.loadDeck}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDeck(deck.id)}
                                className="rounded-lg p-1.5 text-[#9A8F84] hover:bg-[#FCEAE6] hover:text-[#C84B3D]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Search & Filter */}
                  <div className="flex flex-wrap gap-2">
                    <div className="relative flex-1 min-w-[180px]">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9A8F84]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={
                          lang === "th" ? "ค้นหาหัวข้อ..." : "Search topics..."
                        }
                        className="w-full rounded-xl border border-[#3B342E]/20 bg-[#FFFEFA] py-1.5 pl-8 pr-3 text-xs text-[#2D2824] focus:border-[#4A7FA7] focus:outline-none"
                      />
                    </div>
                    <select
                      value={browseCategory}
                      onChange={(e) =>
                        setBrowseCategory(e.target.value as CategoryId | "all")
                      }
                      className="rounded-xl border border-[#3B342E]/20 bg-[#FFFEFA] px-3 py-1.5 text-xs font-semibold text-[#2D2824]"
                    >
                      <option value="all">{t.selectAll}</option>
                      {(
                        [
                          "general",
                          "food",
                          "popculture",
                          "relationships",
                          "philosophy",
                          "party",
                        ] as CategoryId[]
                      ).map((cat) => (
                        <option key={cat} value={cat}>
                          {lang === "th"
                            ? CATEGORY_LABELS[cat].th
                            : CATEGORY_LABELS[cat].en}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Built-in Topics Grid */}
                  <div className="grid gap-2 sm:grid-cols-2">
                    {filteredBuiltin.map((card) => {
                      const info = CATEGORY_LABELS[card.category];
                      return (
                        <div
                          key={card.id}
                          className="flex flex-col justify-between rounded-xl border border-[#3B342E]/12 bg-[#FFFEFA] px-3 py-2 text-xs"
                        >
                          <div className="font-semibold text-[#2D2824]">
                            {lang === "th" ? card.leftTh : card.leftEn}{" "}
                            <span className="text-[#9A8F84]">↔</span>{" "}
                            {lang === "th" ? card.rightTh : card.rightEn}
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[10px]">
                            <span className="text-[#685F57]">
                              {lang === "th"
                                ? `${card.leftEn} ↔ ${card.rightEn}`
                                : `${card.leftTh} ↔ ${card.rightTh}`}
                            </span>
                            <span
                              className="rounded-full px-1.5 py-0.5 font-semibold"
                              style={{
                                backgroundColor: info.bg,
                                color: info.color,
                              }}
                            >
                              {lang === "th" ? info.th : info.en}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
