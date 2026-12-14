"use client";

import { useState } from "react";
import {
  Flag,
  StickyNote,
  Highlighter,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X
} from "lucide-react";
import { HIGHLIGHT_PALETTE, type AnswerLetter, type AttemptResult, type FlagStatus } from "@/lib/types";

interface Props {
  attempt: AttemptResult;
  questionNumber: number;
  totalQuestions: number;
  activeColor: string;
  onSelectAnswer: (letter: AnswerLetter) => void;
  onSelectColor: (hex: string) => void;
  onChangeFlag: (status: FlagStatus) => void;
  onChangeNote: (note: string) => void;
  onPrev: () => void;
  onNext: () => void;
}

const LETTERS: AnswerLetter[] = ["A", "B", "C", "D"];

const FLAGS: Array<{ value: FlagStatus; label: string }> = [
  { value: "none", label: "Không cờ" },
  { value: "review", label: "Xem lại" },
  { value: "unsure", label: "Phân vân" },
  { value: "hard", label: "Câu khó" }
];

export function AnswerControlPane({
  attempt,
  questionNumber,
  totalQuestions,
  activeColor,
  onSelectAnswer,
  onSelectColor,
  onChangeFlag,
  onChangeNote,
  onPrev,
  onNext
}: Props) {
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const isFlagged = attempt.flag_status !== "none";
  const hasNote = attempt.note.trim().length > 0;

  const toolsBody = (
    <>
      {/* 8-Color Fixed Highlighter Palette */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
          <Highlighter className="w-3.5 h-3.5 text-navy" />
          <span>Bút nhớ dòng (8 màu cố định)</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {HIGHLIGHT_PALETTE.map((c) => {
            const selected = activeColor === c.hex;
            return (
              <button
                key={c.hex}
                type="button"
                onClick={() => onSelectColor(c.hex)}
                title={c.name}
                style={{ backgroundColor: c.hex }}
                className={`h-9 rounded-lg border transition-transform ${
                  selected ? "border-ink ring-2 ring-ink/50 scale-105" : "border-hairline"
                }`}
              />
            );
          })}
        </div>
        <p className="text-[11px] text-muted leading-snug">
          Bôi đen chữ trong đoạn văn để tô màu. Bấm trực tiếp vào vệt màu để gỡ.
        </p>
      </div>

      {/* Flag Controls */}
      <div className="space-y-2.5 pt-4 border-t border-hairline">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
          <Flag className="w-3.5 h-3.5 text-amberflag" />
          <span>Cờ đánh dấu câu</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {FLAGS.map((f) => {
            const active = attempt.flag_status === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => onChangeFlag(f.value)}
                className={`px-2.5 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                  active
                    ? f.value === "none"
                      ? "bg-ink text-white border-ink"
                      : "bg-amberflag text-white border-amberflag"
                    : "bg-paper text-ink border-hairline hover:bg-surface"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Short Per-Question Note */}
      <div className="space-y-2.5 pt-4 border-t border-hairline">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
          <StickyNote className="w-3.5 h-3.5 text-navy" />
          <span>Ghi chú ngắn cho câu #{questionNumber}</span>
        </div>
        <textarea
          rows={3}
          value={attempt.note}
          onChange={(e) => onChangeNote(e.target.value)}
          placeholder="Ghi bẫy đề, công thức nháp hoặc lý do loại trừ..."
          className="w-full px-3 py-2.5 rounded-lg bg-paper border border-hairline text-xs leading-relaxed text-ink focus:outline-none focus:border-navy"
        />
      </div>
    </>
  );

  return (
    <>
      {/* DESKTOP RIGHT PANE */}
      <aside className="hidden lg:block w-80 shrink-0 bg-surface border-l border-hairline p-4 space-y-5 h-[calc(100vh-3.75rem)] sticky top-[3.75rem] overflow-y-auto">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">Chọn đáp án nhanh</span>
            <span className="font-mono text-xs text-muted tabular-nums">
              {attempt.time_spent_sec}s
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {LETTERS.map((letter) => {
              const active = attempt.chosen_answer === letter;
              return (
                <button
                  key={letter}
                  type="button"
                  onClick={() => onSelectAnswer(letter)}
                  className={`h-14 rounded-xl border-2 font-mono text-lg font-bold transition-all active:scale-95 ${
                    active
                      ? "bg-navy text-white border-navy shadow-sm"
                      : "bg-paper text-ink border-hairline hover:border-navy"
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-hairline space-y-5">{toolsBody}</div>
      </aside>

      {/* MOBILE THUMB-ZONE FIXED BOTTOM BAR */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur border-t border-hairline px-2.5 py-2 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-between gap-1.5 max-w-xl mx-auto">
          <button
            type="button"
            onClick={onPrev}
            disabled={questionNumber <= 1}
            className="w-10 h-11 rounded-lg bg-paper border border-hairline flex items-center justify-center text-ink disabled:opacity-35 active:scale-95"
            aria-label="Câu trước"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* 4 Thumb-Friendly A B C D Buttons */}
          <div className="flex-1 grid grid-cols-4 gap-1.5">
            {LETTERS.map((letter) => {
              const active = attempt.chosen_answer === letter;
              return (
                <button
                  key={letter}
                  type="button"
                  onClick={() => onSelectAnswer(letter)}
                  className={`h-11 rounded-lg border-2 font-mono text-base font-bold transition-all active:scale-95 ${
                    active
                      ? "bg-navy text-white border-navy shadow-sm"
                      : "bg-paper text-ink border-hairline"
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>

          {/* Quick Flag Toggle */}
          <button
            type="button"
            onClick={() => onChangeFlag(isFlagged ? "none" : "review")}
            className={`w-10 h-11 rounded-lg border flex items-center justify-center active:scale-95 transition-colors ${
              isFlagged
                ? "bg-amberflag text-white border-amberflag"
                : "bg-paper text-muted border-hairline"
            }`}
            aria-label="Gắn cờ"
          >
            <Flag className="w-4 h-4" />
          </button>

          {/* Open Tools Bottom Sheet (Highlighter + Note + Flag types) */}
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className={`relative w-10 h-11 rounded-lg border flex items-center justify-center active:scale-95 transition-colors ${
              hasNote
                ? "bg-navy/10 text-navy border-navy/40"
                : "bg-paper text-ink border-hairline"
            }`}
            aria-label="Bút tô màu và ghi chú"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {hasNote && (
              <span className="w-2 h-2 rounded-full bg-navy absolute top-1.5 right-1.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={questionNumber >= totalQuestions}
            className="w-10 h-11 rounded-lg bg-navy text-white flex items-center justify-center disabled:opacity-35 active:scale-95"
            aria-label="Câu tiếp"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* MOBILE SLIDE-UP BOTTOM SHEET FOR TOOLS */}
      {mobileSheetOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div className="flex-1 bg-ink/40" onClick={() => setMobileSheetOpen(false)} />
          <div className="bg-surface rounded-t-2xl border-t border-hairline p-4 pb-6 space-y-5 max-h-[82vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-hairline">
              <div className="font-bold text-sm text-ink">
                Công cụ làm bài — Câu #{questionNumber}
              </div>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="p-1.5 rounded-lg bg-paper text-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {toolsBody}
          </div>
        </div>
      )}
    </>
  );
}
