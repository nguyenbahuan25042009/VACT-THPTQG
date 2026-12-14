"use client";

import { useRef, useState } from "react";
import {
  Highlighter,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Check,
  Flag
} from "lucide-react";
import {
  HIGHLIGHT_PALETTE,
  type AnswerLetter,
  type FlagStatus,
  type HighlightSpan,
  type Passage,
  type Question
} from "@/lib/types";

interface Props {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  passage: Passage | null;
  clusterQuestionNumbers: number[];
  highlights: HighlightSpan[];
  activeColor: string;
  chosenAnswer: AnswerLetter | "";
  flagStatus: FlagStatus;
  onSelectAnswer: (letter: AnswerLetter) => void;
  onSelectColor: (hex: string) => void;
  onJumpToNumber: (num: number) => void;
  onAddHighlight: (span: HighlightSpan) => void;
  onRemoveHighlight: (index: number) => void;
  onClearHighlights: () => void;
  onPrev: () => void;
  onNext: () => void;
}

const LETTERS: AnswerLetter[] = ["A", "B", "C", "D"];

function stripOptionPrefix(opt: string, letter: AnswerLetter): string {
  const regex = new RegExp(`^\\s*${letter}\\s*[.):\\-]\\s*`, "i");
  return opt.replace(regex, "").trim() || opt;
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
        title="Bấm vào phần tô để bỏ highlight"
        className="px-0.5 rounded-sm cursor-pointer text-ink hover:opacity-80"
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
  chosenAnswer,
  flagStatus,
  onSelectAnswer,
  onSelectColor,
  onJumpToNumber,
  onAddHighlight,
  onRemoveHighlight,
  onClearHighlights,
  onPrev,
  onNext
}: Props) {
  const passageRef = useRef<HTMLDivElement>(null);
  const [passageCollapsed, setPassageCollapsed] = useState(false);

  function handleApplyHighlight() {
    const container = passageRef.current;
    if (!container || !passage) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) return;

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
    <section className="flex-1 min-w-0 p-3 sm:p-6 pb-28 lg:pb-8 space-y-4 sm:space-y-5 overflow-y-auto">
      {/* Shared Passage / Data Table (NEVER split from cluster questions!) */}
      {passage && (
        <div className="bg-surface border border-hairline rounded-xl overflow-hidden shadow-sm">
          {/* Header with cluster switcher + collapse */}
          <div className="px-4 py-3 bg-paper/70 border-b border-hairline flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-mono font-bold text-navy truncate">
                {passage.title || `Đoạn văn dùng chung (${passage.passage_id})`}
              </div>
              {clusterQuestionNumbers.length > 1 && (
                <div className="flex items-center flex-wrap gap-1 mt-1">
                  <span className="text-[11px] text-muted mr-1">Chùm câu:</span>
                  {clusterQuestionNumbers.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => onJumpToNumber(num)}
                      className={`px-1.5 py-0.5 rounded font-mono text-[11px] font-bold transition-colors ${
                        num === questionNumber
                          ? "bg-navy text-white"
                          : "bg-surface border border-hairline text-ink hover:border-navy"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setPassageCollapsed((v) => !v)}
              className="px-2.5 py-1 rounded-md bg-surface border border-hairline text-xs font-semibold text-ink inline-flex items-center gap-1 hover:bg-paper"
            >
              {passageCollapsed ? (
                <>
                  Mở đoạn văn <ChevronDown className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  Thu gọn <ChevronUp className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>

          {!passageCollapsed && (
            <>
              {/* Quick 1-tap inline highlighter toolbar */}
              <div className="px-4 py-2 bg-surface border-b border-hairline flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-semibold text-muted inline-flex items-center gap-1 mr-0.5">
                    <Highlighter className="w-3.5 h-3.5 text-navy" />
                    Màu bút:
                  </span>
                  {HIGHLIGHT_PALETTE.map((c) => {
                    const selected = activeColor === c.hex;
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => onSelectColor(c.hex)}
                        title={c.name}
                        style={{ backgroundColor: c.hex }}
                        className={`w-6 h-6 rounded-md border transition-transform ${
                          selected ? "border-ink ring-2 ring-ink/50 scale-110" : "border-hairline"
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleApplyHighlight}
                    className="px-2.5 py-1 rounded-md border border-ink/20 text-xs font-bold text-ink inline-flex items-center gap-1 shadow-sm active:scale-95 transition-transform"
                    style={{ backgroundColor: activeColor }}
                  >
                    <Highlighter className="w-3.5 h-3.5" />
                    Tô đoạn đang chọn
                  </button>
                  {highlights.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearHighlights}
                      className="px-2 py-1 rounded-md text-xs text-muted hover:text-errred hover:bg-paper inline-flex items-center gap-1"
                      title="Xóa hết tô màu đoạn này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="font-mono text-[11px]">{highlights.length}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-3">
                <div
                  ref={passageRef}
                  onMouseUp={handleApplyHighlight}
                  className="text-[15.5px] sm:text-[16.5px] leading-[1.8] text-ink whitespace-pre-wrap select-text"
                >
                  {renderHighlightedText(passage.content, highlights, onRemoveHighlight)}
                </div>

                {passage.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={passage.image_url}
                    alt={passage.title || "Hình minh họa đoạn văn"}
                    className="max-h-80 rounded-lg border border-hairline object-contain bg-white"
                  />
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Question Card with Directly Tappable A/B/C/D Option Cards */}
      <div className="bg-surface border border-hairline rounded-xl p-4 sm:p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs sm:text-sm font-bold px-2.5 py-1 rounded-md bg-navy text-white tabular-nums">
              Câu {questionNumber} / {totalQuestions}
            </span>
            <span className="text-xs font-semibold text-ink/80 bg-paper px-2.5 py-1 rounded-md border border-hairline">
              {question.topic}
            </span>
            {flagStatus !== "none" && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 border border-amberflag text-amberflag inline-flex items-center gap-1">
                <Flag className="w-3 h-3" />
                {flagStatus === "review" ? "Xem lại" : flagStatus === "unsure" ? "Phân vân" : "Câu khó"}
              </span>
            )}
          </div>
          <span className="font-mono text-[11px] uppercase px-2 py-0.5 rounded bg-paper border border-hairline text-muted">
            {question.difficulty_hint === "easy"
              ? "Dễ"
              : question.difficulty_hint === "hard"
              ? "Khó"
              : "Trung bình"}
          </span>
        </div>

        <div className="text-[15.5px] sm:text-[17px] leading-[1.7] font-semibold text-ink whitespace-pre-wrap">
          {question.question_text}
        </div>

        {question.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={question.image_url}
            alt={`Hình minh họa câu ${questionNumber}`}
            className="max-h-80 rounded-lg border border-hairline object-contain bg-white"
          />
        )}

        {/* Directly Tappable Option Cards */}
        <div className="space-y-2.5 pt-1">
          {question.options.map((opt, i) => {
            const letter = LETTERS[i];
            const selected = chosenAnswer === letter;
            const cleanText = stripOptionPrefix(opt, letter);
            return (
              <button
                key={letter}
                type="button"
                onClick={() => onSelectAnswer(letter)}
                className={`w-full text-left p-3.5 sm:p-4 rounded-xl border-2 flex items-start gap-3 transition-all active:scale-[0.99] ${
                  selected
                    ? "bg-navy/5 border-navy shadow-sm"
                    : "bg-paper/50 border-hairline hover:border-navy/50 hover:bg-surface"
                }`}
              >
                <span
                  className={`w-8 h-8 rounded-lg font-mono text-sm font-bold flex items-center justify-center shrink-0 transition-colors ${
                    selected
                      ? "bg-navy text-white"
                      : "bg-surface border border-hairline text-ink"
                  }`}
                >
                  {letter}
                </span>
                <span className="flex-1 text-sm sm:text-[15.5px] leading-relaxed text-ink pt-0.5">
                  {cleanText}
                </span>
                {selected && (
                  <span className="w-6 h-6 rounded-full bg-navy text-white flex items-center justify-center shrink-0 mt-1">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Desktop Prev / Next bar */}
        <div className="hidden lg:flex items-center justify-between pt-4 border-t border-hairline">
          <button
            type="button"
            onClick={onPrev}
            disabled={questionNumber <= 1}
            className="px-4 py-2.5 rounded-lg bg-paper border border-hairline text-sm font-semibold text-ink inline-flex items-center gap-1.5 hover:bg-surface disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /> Câu trước
          </button>
          <span className="font-mono text-[11px] text-muted">
            Phím tắt: A–D chọn đáp án • ←/→ chuyển câu • F gắn cờ
          </span>
          <button
            type="button"
            onClick={onNext}
            disabled={questionNumber >= totalQuestions}
            className="px-4 py-2.5 rounded-lg bg-navy text-white text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-40"
          >
            Câu tiếp <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
