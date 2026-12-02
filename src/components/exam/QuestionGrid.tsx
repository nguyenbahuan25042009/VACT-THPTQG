"use client";

import { Flag, X } from "lucide-react";
import type { AttemptResult, Question } from "@/lib/types";

interface Props {
  questions: Question[];
  attempts: Record<string, AttemptResult>;
  currentIndex: number;
  onSelect: (index: number) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function QuestionGrid({
  questions,
  attempts,
  currentIndex,
  onSelect,
  mobileOpen,
  onCloseMobile
}: Props) {
  // Group indices by part while preserving exact order
  const groups: Array<{ part: string; items: Array<{ q: Question; idx: number }> }> = [];
  questions.forEach((q, idx) => {
    const partName = q.part || "Danh sách câu hỏi";
    const last = groups[groups.length - 1];
    if (last && last.part === partName) {
      last.items.push({ q, idx });
    } else {
      groups.push({ part: partName, items: [{ q, idx }] });
    }
  });

  const content = (
    <div className="h-full flex flex-col bg-surface">
      <div className="px-3.5 py-3 border-b border-hairline flex items-center justify-between">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-muted">Lưới câu hỏi</div>
          <div className="flex items-center gap-3 mt-1 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-navy inline-block" /> Đã làm
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-amberflag inline-block" /> Gắn cờ
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-paper border border-hairline inline-block" /> Chưa làm
            </span>
          </div>
        </div>
        <button type="button" onClick={onCloseMobile} className="lg:hidden p-1 text-muted hover:text-ink">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {groups.map((g, gi) => (
          <div key={gi} className="space-y-2">
            <div className="text-[11px] font-semibold text-muted leading-tight">{g.part}</div>
            <div className="grid grid-cols-5 gap-1.5">
              {g.items.map(({ q, idx }) => {
                const att = attempts[q.id];
                const answered = Boolean(att?.chosen_answer);
                const flagged = att && att.flag_status !== "none";
                const isCurrent = idx === currentIndex;

                let cls = "bg-paper text-ink border-hairline hover:border-navy/50";
                if (answered && flagged) {
                  cls = "bg-navy text-white border-amberflag ring-2 ring-amberflag/60";
                } else if (flagged) {
                  cls = "bg-amber-50 text-amberflag border-amberflag font-bold";
                } else if (answered) {
                  cls = "bg-navy text-white border-navy";
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      onSelect(idx);
                      onCloseMobile();
                    }}
                    className={`relative h-9 rounded-md border font-mono text-xs font-semibold tabular-nums flex items-center justify-center transition-colors ${cls} ${
                      isCurrent ? "ring-2 ring-offset-1 ring-ink" : ""
                    }`}
                  >
                    {idx + 1}
                    {flagged && <Flag className="w-2.5 h-2.5 absolute top-0.5 right-0.5" />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 border-r border-hairline h-[calc(100vh-3.5rem)] sticky top-14">
        {content}
      </aside>
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-72 max-w-[85vw] h-full shadow-xl border-r border-hairline">{content}</div>
          <div className="flex-1 bg-ink/40" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
}
