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
  const pct = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;

  return (
    <header className="sticky top-0 z-40 bg-surface border-b border-hairline">
      <div className="h-14 px-3 sm:px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/"
            className="p-2 rounded-lg text-muted hover:text-ink hover:bg-paper shrink-0 transition-colors"
            title="Về ngân hàng đề"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={onToggleMobileGrid}
            className="lg:hidden px-2.5 py-1.5 rounded-lg bg-paper border border-hairline text-xs font-bold text-ink inline-flex items-center gap-1.5 shrink-0 active:scale-95 transition-transform"
          >
            <LayoutGrid className="w-4 h-4 text-navy" />
            <span className="font-mono tabular-nums">{answeredCount}/{totalCount}</span>
          </button>
          <h1 className="font-bold text-sm text-ink truncate hidden sm:block">{examTitle}</h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="hidden lg:flex items-center gap-2 text-xs font-mono text-muted">
            <span>Tiến độ:</span>
            <span className="font-bold text-ink tabular-nums">
              {answeredCount}/{totalCount} ({pct}%)
            </span>
          </div>
          <div
            className={`px-3 py-1.5 rounded-lg border font-mono text-sm font-bold tabular-nums inline-flex items-center gap-1.5 ${
              lowTime
                ? "bg-amber-50 border-amberflag text-amberflag animate-pulse"
                : "bg-paper border-hairline text-ink"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatTime(remainingSec)}</span>
          </div>
          <button
            type="button"
            onClick={onSubmit}
            className="px-3.5 py-1.5 rounded-lg bg-navy text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 hover:opacity-95 active:scale-95 transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Nộp bài</span>
          </button>
        </div>
      </div>

      {/* Slim visual progress hairline */}
      <div className="w-full h-1 bg-paper">
        <div
          className="h-full bg-navy transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </header>
  );
}
