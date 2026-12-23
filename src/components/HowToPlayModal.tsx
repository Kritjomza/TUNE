"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Compass, Eye, Sparkles, Target, X } from "lucide-react";
import { UI_TEXT } from "@/lib/i18n";
import type { Language } from "@/types/game";

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
}

export function HowToPlayModal({ open, onClose, lang }: HowToPlayModalProps) {
  const t = UI_TEXT[lang];

  const steps =
    lang === "th"
      ? [
          {
            icon: Eye,
            color: "bg-[#FCEAE6] text-[#C84B3D]",
            title: "1. ผู้ใบ้แอบดูเป้าหมาย (Psychic)",
            body: "ผู้ใบ้เห็นตำแหน่งเป้าหมายสีสันบนหน้าปัดเพียงคนเดียว (ในโหมด Local ให้กดค้างเพื่อแอบดูแล้วปิดม่าน) จากนั้นพิมพ์คำใบ้ 1 คำหรือวลีสั้นๆ เพื่อบอกตำแหน่งบนเส้นสเปกตรัม",
          },
          {
            icon: Compass,
            color: "bg-[#E6F1FA] text-[#4A7FA7]",
            title: "2. ทีมช่วยกันหมุนเข็ม (Dial In)",
            body: "เพื่อนๆ พูดคุยถกเถียงแล้วลากเข็ม (หรือกดปุ่มลูกศร ◄ ►) ไปยังจุดที่คิดว่าตรงกับใจผู้ใบ้ที่สุด จากนั้นกดล็อกคำตอบ",
          },
          {
            icon: Target,
            color: "bg-[#FDF2DC] text-[#B58724]",
            title: "3. แย่งแต้ม & เปิดม่านเฉลย (Steal & Reveal)",
            body: "ในโหมด 2 ทีม ทีมฝั่งตรงข้ามจะได้ทายว่าเป้าจริงอยู่ ซ้าย หรือ ขวา ของเข็มเพื่อแย่ง +1 แต้ม (ยกเว้นทีมหลักยิงโดนจุดกลาง 4 แต้มเต็ม!) แล้วเปิดม่านกระดาษรับคะแนน 4 / 3 / 2 แต้ม",
          },
          {
            icon: Sparkles,
            color: "bg-[#E4F3EA] text-[#3E7D5A]",
            title: "4. กติกาเสริม Catch-up",
            body: "หากทีมที่คะแนนตามหลังยิงโดนจุดกลาง (4 แต้มเต็ม) และคะแนนยังตามอยู่ จะได้รับสิทธิ์เล่นต่อทันทีอีก 1 รอบ!",
          },
        ]
      : [
          {
            icon: Eye,
            color: "bg-[#FCEAE6] text-[#C84B3D]",
            title: "1. Psychic Peeks & Gives One Clue",
            body: "Only the Psychic sees the hidden target wedge on the dial (in Local mode, Hold to Peek). Type a single word or short phrase pointing to where that spot sits on the spectrum.",
          },
          {
            icon: Compass,
            color: "bg-[#E6F1FA] text-[#4A7FA7]",
            title: "2. Guessers Tune the Dial",
            body: "Debate what the clue means, drag the needle (or nudge with ◄ ► keys) to tune in to the Psychic's mind, and lock in.",
          },
          {
            icon: Target,
            color: "bg-[#FDF2DC] text-[#B58724]",
            title: "3. Left/Right Steal & Shutter Reveal",
            body: "In 2-Team mode, the opposing team calls Left or Right for a +1 bonus (blocked on a 4-pt Bullseye). Then the paper shutter slides open to award 4, 3, or 2 points!",
          },
          {
            icon: Sparkles,
            color: "bg-[#E4F3EA] text-[#3E7D5A]",
            title: "4. Catch-up Bonus Rule",
            body: "If a trailing team lands a 4-point Bullseye and is still behind, they earn an immediate bonus turn!",
          },
        ];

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
            aria-label={t.howToPlay}
            className="paper-sheet w-full max-w-lg rounded-3xl p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-[#2D2824]">
                {t.howToPlay}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="btn-paper flex h-8 w-8 items-center justify-center rounded-xl"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="flex gap-3.5">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${step.color}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-hand text-sm font-bold text-[#2D2824]">
                        {step.title}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#685F57]">
                        {step.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
