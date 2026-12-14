"use client";

import { useState } from "react";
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

type GridFilter = "all" | "unanswered" | "flagged";

export function QuestionGrid({
  questions,
  attempts,
  currentIndex,
  onSelect,
  mobileOpen,
  onCloseMobile
}: Props) {
  const [filter, setFilter] = useState<GridFilter>("all");

  const answeredCount = questions.filter((q) => Boolean(attempts[q.id]?.chosen_answer)).length;
  const flaggedCount = questions.filter((q) => attempts[q.id] && attempts[q.id].flag_status !== "none").length;
  const unansweredCount = questions.length - answeredCount;

  // Group indices by part while preserving exact order
  const groups: Array<{ part: string; items: Array<{ q: Question; idx: number }> }> = [];
  questions.forEach((q, idx) => {
    const att = attempts[q.id];
    const answered = Boolean(att?.chosen_answer);
    const flagged = Boolean(att && att.flag_status !== "none");

    if (filter === "unanswered" && answered) return;
    if (filter === "flagged" && !flagged) return;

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
      <div className="px-3.5 py-3 border-b border-hairline space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-ink">
              Bản đồ câu hỏi ({answeredCount}/{questions.length})
            </div>
            <div className="flex items-center gap-3 mt-1 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-navy inline-block" /> Đã làm
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-amberflag inline-block" /> Gắn cờ
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-paper border border-hairline inline-block" /> Trống
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-muted hover:text-ink hover:bg-paper"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter pills */}
        <div className="grid grid-cols-3 gap-1 bg-paper p-1 rounded-lg border border-hairline">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`py-1 rounded text-[11px] font-semibold transition-colors ${
              filter === "all" ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
            }`}
          >
            Tất cả
          </button>
          <button
            type="button"
            onClick={() => setFilter("unanswered")}
            className={`py-1 rounded text-[11px] font-semibold transition-colors ${
              filter === "unanswered" ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
            }`}
          >
            Trống ({unansweredCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter("flagged")}
            className={`py-1 rounded text-[11px] font-semibold transition-colors ${
              filter === "flagged" ? "bg-amberflag text-white shadow-sm" : "text-muted hover:text-ink"
            }`}
          >
            Cờ ({flaggedCount})
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {groups.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted">
            Không có câu hỏi nào khớp bộ lọc này.
          </div>
        ) : (
          groups.map((g, gi) => (
            <div key={gi} className="space-y-2">
              <div className="text-[11px] font-bold text-muted uppercase tracking-wide leading-tight">
                {g.part}
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {g.items.map(({ q, idx }) => {
                  const att = attempts[q.id];
                  const answered = Boolean(att?.chosen_answer);
                  const flagged = att && att.flag_status !== "none";
                  const isCurrent = idx === currentIndex;

                  let cls = "bg-paper text-ink border-hairline hover:border-navy/60";
                  if (answered && flagged) {
                    cls = "bg-navy text-white border-amberflag ring-2 ring-amberflag/70";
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
                      className={`relative h-9 rounded-md border font-mono text-xs font-bold tabular-nums flex items-center justify-center transition-all ${cls} ${
                        isCurrent ? "ring-2 ring-offset-1 ring-ink scale-[1.04]" : ""
                      }`}
                    >
                      {idx + 1}
                      {flagged && <Flag className="w-2.5 h-2.5 absolute top-0.5 right-0.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 border-r border-hairline h-[calc(100vh-3.75rem)] sticky top-[3.75rem]">
        {content}
      </aside>
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-80 max-w-[88vw] h-full shadow-2xl border-r border-hairline">{content}</div>
          <div className="flex-1 bg-ink/40" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
}
