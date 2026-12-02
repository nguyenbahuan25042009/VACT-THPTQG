"use client";

import { useRef } from "react";
import { Highlighter, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import type { HighlightSpan, Passage, Question } from "@/lib/types";

interface Props {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  passage: Passage | null;
  clusterQuestionNumbers: number[];
  highlights: HighlightSpan[];
  activeColor: string;
  onAddHighlight: (span: HighlightSpan) => void;
  onRemoveHighlight: (index: number) => void;
  onClearHighlights: () => void;
  onPrev: () => void;
  onNext: () => void;
}

function renderHighlightedText(
  text: string,
  spans: HighlightSpan[],
  onRemove: (idx: number) => void
) {
  if (!spans || spans.length === 0) return text;
  const sorted = spans
    .map((sp, origIdx) => ({ ...sp, origIdx }))
    .filter((sp) => sp.end > sp.start && sp.start >= 0 && sp.start < text.length)
    .sort((a, b) => a.start - b.start);

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  for (const sp of sorted) {
    const start = Math.max(cursor, sp.start);
    const end = Math.min(text.length, sp.end);
    if (end <= start) continue;
    if (start > cursor) {
      nodes.push(<span key={`t-${cursor}`}>{text.slice(cursor, start)}</span>);
    }
    nodes.push(
      <mark
        key={`h-${sp.origIdx}-${start}`}
        style={{ backgroundColor: sp.color }}
        onClick={() => onRemove(sp.origIdx)}
        title="Bấm để bỏ tô màu đoạn này"
        className="px-0.5 rounded-sm cursor-pointer text-ink"
      >
        {text.slice(start, end)}
      </mark>
    );
    cursor = end;
  }
  if (cursor < text.length) {
    nodes.push(<span key={`t-${cursor}`}>{text.slice(cursor)}</span>);
  }
  return nodes;
}

export function PassagePane({
  question,
  questionNumber,
  totalQuestions,
  passage,
  clusterQuestionNumbers,
  highlights,
  activeColor,
  onAddHighlight,
  onRemoveHighlight,
  onClearHighlights,
  onPrev,
  onNext
}: Props) {
  const passageRef = useRef<HTMLDivElement>(null);

  function handleApplyHighlight() {
    const container = passageRef.current;
    if (!container || !passage) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) return;

    // Compute plain-text character offset inside container
    const preRange = document.createRange();
    preRange.selectNodeContents(container);
    preRange.setEnd(range.startContainer, range.startOffset);
    const start = preRange.toString().length;
    const selectedText = sel.toString();
    const end = start + selectedText.length;

    if (end > start) {
      onAddHighlight({ start, end, color: activeColor });
      sel.removeAllRanges();
    }
  }

  return (
    <section className="flex-1 min-w-0 p-4 sm:p-6 space-y-5 overflow-y-auto">
      {/* Shared Passage / Data Table (NEVER split from cluster questions!) */}
      {passage && (
        <div className="bg-surface border border-hairline rounded-lg p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-hairline">
            <div>
              <div className="text-xs font-mono font-bold text-navy">
                {passage.title || `Đoạn văn dùng chung (${passage.passage_id})`}
              </div>
              {clusterQuestionNumbers.length > 1 && (
                <div className="text-[11px] text-muted mt-0.5">
                  Dùng chung cho chùm câu: {clusterQuestionNumbers.join(", ")}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleApplyHighlight}
                className="px-2.5 py-1 rounded-md border border-hairline text-xs font-semibold text-ink inline-flex items-center gap-1.5 hover:bg-paper"
                style={{ backgroundColor: activeColor }}
              >
                <Highlighter className="w-3.5 h-3.5" />
                Tô đoạn đang bôi đen
              </button>
              {highlights.length > 0 && (
                <button
                  type="button"
                  onClick={onClearHighlights}
                  className="p-1.5 rounded-md text-muted hover:text-errred hover:bg-paper"
                  title="Xóa hết tô màu đoạn này"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div
            ref={passageRef}
            onMouseUp={handleApplyHighlight}
            className="text-[15.5px] sm:text-[16.5px] leading-[1.75] text-ink whitespace-pre-wrap select-text"
          >
            {renderHighlightedText(passage.content, highlights, onRemoveHighlight)}
          </div>

          {passage.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={passage.image_url}
              alt={passage.title || "Hình minh họa đoạn văn"}
              className="max-h-80 rounded border border-hairline object-contain bg-white"
            />
          )}
        </div>
      )}

      {/* Question Card */}
      <div className="bg-surface border border-hairline rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-bold px-2.5 py-0.5 rounded bg-navy text-white tabular-nums">
              Câu {questionNumber} / {totalQuestions}
            </span>
            <span className="text-xs font-medium text-muted">{question.topic}</span>
          </div>
          <span className="font-mono text-[11px] uppercase px-2 py-0.5 rounded bg-paper border border-hairline text-muted">
            {question.difficulty_hint}
          </span>
        </div>

        <div className="text-base sm:text-[17px] leading-[1.7] font-medium text-ink whitespace-pre-wrap">
          {question.question_text}
        </div>

        {question.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={question.image_url}
            alt={`Hình minh họa câu ${questionNumber}`}
            className="max-h-80 rounded border border-hairline object-contain bg-white"
          />
        )}

        {/* Options text read-along */}
        <div className="space-y-2 pt-2">
          {question.options.map((opt, i) => (
            <div key={i} className="text-sm sm:text-[15.5px] leading-relaxed text-ink/90">
              {opt}
            </div>
          ))}
        </div>

        {/* Bottom Prev / Next bar */}
        <div className="flex items-center justify-between pt-4 border-t border-hairline">
          <button
            type="button"
            onClick={onPrev}
            disabled={questionNumber <= 1}
            className="px-3.5 py-2 rounded-md bg-paper border border-hairline text-sm font-semibold text-ink inline-flex items-center gap-1 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /> Câu trước
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={questionNumber >= totalQuestions}
            className="px-3.5 py-2 rounded-md bg-navy text-white text-sm font-semibold inline-flex items-center gap-1 disabled:opacity-40"
          >
            Câu tiếp <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
