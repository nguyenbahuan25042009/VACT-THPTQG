"use client";

import Link from "next/link";
import { Clock, LayoutGrid, Send, ArrowLeft } from "lucide-react";

interface Props {
  examTitle: string;
  remainingSec: number;
  answeredCount: number;
  totalCount: number;
  onToggleMobileGrid: () => void;
  onSubmit: () => void;
}

function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function TopTimerBar({
  examTitle,
  remainingSec,
  answeredCount,
  totalCount,
  onToggleMobileGrid,
  onSubmit
}: Props) {
  const lowTime = remainingSec <= 900;
  return (
    <header className="sticky top-0 z-40 h-14 bg-surface border-b border-hairline px-3 sm:px-4 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <Link href="/" className="p-1.5 rounded-md text-muted hover:text-ink hover:bg-paper shrink-0" title="Về ngân hàng đề">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <button
          type="button"
          onClick={onToggleMobileGrid}
          className="lg:hidden px-2.5 py-1.5 rounded-md bg-paper border border-hairline text-xs font-semibold text-ink inline-flex items-center gap-1.5 shrink-0"
        >
          <LayoutGrid className="w-4 h-4 text-navy" />
          <span>1–{totalCount}</span>
        </button>
        <h1 className="font-bold text-sm text-ink truncate hidden sm:block">{examTitle}</h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <span className="font-mono text-xs text-muted hidden xs:inline tabular-nums">
          {answeredCount}/{totalCount}
        </span>
        <div
          className={`px-3 py-1.5 rounded-md border font-mono text-sm font-bold tabular-nums inline-flex items-center gap-1.5 ${
            lowTime
              ? "bg-amber-50 border-amberflag text-amberflag"
              : "bg-paper border-hairline text-ink"
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>{formatTime(remainingSec)}</span>
        </div>
        <button
          type="button"
          onClick={onSubmit}
          className="px-3.5 py-1.5 rounded-md bg-navy text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-95"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Nộp bài</span>
        </button>
      </div>
    </header>
  );
}
