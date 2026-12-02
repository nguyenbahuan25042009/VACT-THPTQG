"use client";

import { Flag, StickyNote, Highlighter } from "lucide-react";
import { HIGHLIGHT_PALETTE, type AnswerLetter, type AttemptResult, type FlagStatus } from "@/lib/types";

interface Props {
  attempt: AttemptResult;
  activeColor: string;
  onSelectAnswer: (letter: AnswerLetter) => void;
  onSelectColor: (hex: string) => void;
  onChangeFlag: (status: FlagStatus) => void;
  onChangeNote: (note: string) => void;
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
  activeColor,
  onSelectAnswer,
  onSelectColor,
  onChangeFlag,
  onChangeNote
}: Props) {
  return (
    <aside className="w-full lg:w-80 shrink-0 bg-surface border-t lg:border-t-0 lg:border-l border-hairline p-4 space-y-5 lg:h-[calc(100vh-3.5rem)] lg:sticky lg:top-14 lg:overflow-y-auto">
      {/* Large Tactile A / B / C / D Buttons */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-muted">Chọn đáp án</span>
          <span className="font-mono text-xs text-muted tabular-nums">
            Đã dừng: {attempt.time_spent_sec}s
          </span>
        </div>
        <div className="grid grid-cols-4 lg:grid-cols-2 gap-2.5">
          {LETTERS.map((letter) => {
            const active = attempt.chosen_answer === letter;
            return (
              <button
                key={letter}
                type="button"
                onClick={() => onSelectAnswer(letter)}
                className={`h-14 rounded-lg border-2 font-mono text-lg font-bold transition-colors ${
                  active
                    ? "bg-navy text-white border-navy"
                    : "bg-paper text-ink border-hairline hover:border-navy"
                }`}
              >
                {letter}
              </button>
            );
          })}
        </div>
      </div>

      {/* 8-Color Fixed Highlighter Palette */}
      <div className="space-y-2 pt-3 border-t border-hairline">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
          <Highlighter className="w-3.5 h-3.5" />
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
                className={`h-8 rounded-md border transition-transform ${
                  selected ? "border-ink ring-2 ring-ink/40 scale-105" : "border-hairline"
                }`}
              />
            );
          })}
        </div>
        <p className="text-[11px] text-muted">
          Bôi đen chữ trong đoạn văn giữa để tô màu. Bấm vào phần đã tô để xóa.
        </p>
      </div>

      {/* Flag Controls */}
      <div className="space-y-2 pt-3 border-t border-hairline">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
          <Flag className="w-3.5 h-3.5" />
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
                className={`px-2.5 py-2 rounded-md border text-xs font-semibold transition-colors ${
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
      <div className="space-y-2 pt-3 border-t border-hairline">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
          <StickyNote className="w-3.5 h-3.5" />
          <span>Ghi chú ngắn cho câu này</span>
        </div>
        <textarea
          rows={3}
          value={attempt.note}
          onChange={(e) => onChangeNote(e.target.value)}
          placeholder="Ghi bẫy đề, công thức nháp hoặc lý do loại trừ..."
          className="w-full px-3 py-2 rounded-md bg-paper border border-hairline text-xs leading-relaxed text-ink focus:outline-none focus:border-navy"
        />
      </div>
    </aside>
  );
}
