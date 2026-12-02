"use client";

import { useState } from "react";
import { ImagePlus, Trash2, KeyRound, Check } from "lucide-react";
import type { AnswerLetter, DifficultyHint, Passage, Question } from "@/lib/types";

interface Props {
  questions: Question[];
  passages: Passage[];
  onChangeQuestions: (qs: Question[]) => void;
  onChangePassages: (ps: Passage[]) => void;
}

export function QuestionPreviewTable({ questions, passages, onChangeQuestions, onChangePassages }: Props) {
  const [bulkKey, setBulkKey] = useState("");
  const [bulkMsg, setBulkMsg] = useState("");
  const [search, setSearch] = useState("");

  function updateQ(idx: number, patch: Partial<Question>) {
    const next = [...questions];
    next[idx] = { ...next[idx], ...patch };
    onChangeQuestions(next);
  }

  function updateOption(idx: number, optIdx: number, val: string) {
    const next = [...questions];
    const opts = [...next[idx].options] as [string, string, string, string];
    opts[optIdx] = val;
    next[idx] = { ...next[idx], options: opts };
    onChangeQuestions(next);
  }

  function handleImageFile(idx: number, file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateQ(idx, { image_url: reader.result });
      }
    };
    reader.readAsDataURL(file);
  }

  function handlePasteImage(idx: number, e: React.ClipboardEvent) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          handleImageFile(idx, file);
        }
      }
    }
  }

  function applyBulkAnswerKey() {
    // Supports "1A 2B 3C..." or raw "ABCDABCD..."
    const trimmed = bulkKey.trim().toUpperCase();
    if (!trimmed) return;
    const next = [...questions];
    let applied = 0;

    const pairMatches = Array.from(trimmed.matchAll(/(\d+)\s*[.:\-)]?\s*([ABCD])/g));
    if (pairMatches.length >= 2) {
      for (const m of pairMatches) {
        const num = parseInt(m[1], 10);
        const letter = m[2] as AnswerLetter;
        if (num >= 1 && num <= next.length) {
          next[num - 1] = { ...next[num - 1], correct_answer: letter };
          applied++;
        }
      }
    } else {
      const letters = trimmed.replace(/[^ABCD]/g, "");
      for (let i = 0; i < Math.min(letters.length, next.length); i++) {
        next[i] = { ...next[i], correct_answer: letters[i] as AnswerLetter };
        applied++;
      }
    }

    onChangeQuestions(next);
    setBulkMsg(`Đã điền đáp án cho ${applied}/${next.length} câu.`);
  }

  const filtered = questions
    .map((q, idx) => ({ q, idx }))
    .filter(({ q }) => {
      if (!search.trim()) return true;
      const s = search.toLowerCase();
      return (
        q.id.toLowerCase().includes(s) ||
        q.question_text.toLowerCase().includes(s) ||
        q.topic.toLowerCase().includes(s) ||
        (q.passage_id || "").toLowerCase().includes(s)
      );
    });

  return (
    <div className="space-y-5">
      {/* Bulk answer key paste */}
      <div className="bg-surface border border-hairline rounded-lg p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-ink">
          <KeyRound className="w-4 h-4 text-navy" />
          Dán nhanh bảng đáp án chuẩn (nếu PDF đề không kèm đáp án)
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={bulkKey}
            onChange={(e) => setBulkKey(e.target.value)}
            placeholder="Dán dạng '1A 2C 3B...' hoặc chuỗi liền 'ACBD...'"
            className="flex-1 min-w-0 px-3 py-2 rounded-md bg-paper border border-hairline font-mono text-xs"
          />
          <button
            type="button"
            onClick={applyBulkAnswerKey}
            className="px-4 py-2 rounded-md bg-navy text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <Check className="w-3.5 h-3.5" /> Áp dụng đáp án
          </button>
        </div>
        {bulkMsg && <p className="text-xs font-semibold text-okgreen">{bulkMsg}</p>}
      </div>

      {/* Passages overview */}
      {passages.length > 0 && (
        <details className="bg-surface border border-hairline rounded-lg p-4">
          <summary className="text-sm font-bold text-ink cursor-pointer">
            Đoạn văn / Bảng số liệu dùng chung ({passages.length} chùm `passage_id`)
          </summary>
          <div className="mt-3 space-y-3">
            {passages.map((p, pIdx) => (
              <div key={p.passage_id} className="p-3 rounded-md bg-paper border border-hairline space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-navy">{p.passage_id}</span>
                  <input
                    type="text"
                    value={p.title || ""}
                    onChange={(e) => {
                      const next = [...passages];
                      next[pIdx] = { ...p, title: e.target.value };
                      onChangePassages(next);
                    }}
                    placeholder="Tiêu đề đoạn văn..."
                    className="flex-1 min-w-0 px-2.5 py-1 rounded bg-surface border border-hairline text-xs"
                  />
                </div>
                <textarea
                  rows={3}
                  value={p.content}
                  onChange={(e) => {
                    const next = [...passages];
                    next[pIdx] = { ...p, content: e.target.value };
                    onChangePassages(next);
                  }}
                  className="w-full px-2.5 py-1.5 rounded bg-surface border border-hairline text-xs leading-relaxed"
                />
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Search bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Lọc nhanh theo mã câu, chuyên đề, passage_id..."
          className="w-full sm:max-w-sm px-3 py-2 rounded-md bg-surface border border-hairline text-sm"
        />
        <span className="font-mono text-xs text-muted">
          Hiển thị {filtered.length}/{questions.length} câu hỏi
        </span>
      </div>

      {/* Question preview cards */}
      <div className="space-y-3">
        {filtered.map(({ q, idx }) => (
          <div
            key={`${q.id}-${idx}`}
            onPaste={(e) => handlePasteImage(idx, e)}
            className="bg-surface border border-hairline rounded-lg p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-hairline">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-navy text-white">
                  #{idx + 1} ({q.id})
                </span>
                <input
                  type="text"
                  value={q.part}
                  onChange={(e) => updateQ(idx, { part: e.target.value })}
                  placeholder="Phần thi"
                  className="px-2 py-1 rounded bg-paper border border-hairline text-xs w-44"
                />
                <input
                  type="text"
                  value={q.passage_id || ""}
                  onChange={(e) => updateQ(idx, { passage_id: e.target.value.trim() || null })}
                  placeholder="passage_id (nếu chung đoạn)"
                  className="px-2 py-1 rounded bg-paper border border-hairline font-mono text-xs w-40"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={q.correct_answer || ""}
                  onChange={(e) => updateQ(idx, { correct_answer: e.target.value as AnswerLetter | "" })}
                  className="px-2 py-1 rounded bg-paper border border-hairline font-mono text-xs font-bold"
                >
                  <option value="">Đáp án: Trống</option>
                  <option value="A">Đáp án: A</option>
                  <option value="B">Đáp án: B</option>
                  <option value="C">Đáp án: C</option>
                  <option value="D">Đáp án: D</option>
                </select>
                <select
                  value={q.difficulty_hint}
                  onChange={(e) => updateQ(idx, { difficulty_hint: e.target.value as DifficultyHint })}
                  className="px-2 py-1 rounded bg-paper border border-hairline text-xs"
                >
                  <option value="easy">Dễ</option>
                  <option value="medium">Trung bình</option>
                  <option value="hard">Khó</option>
                </select>
                <input
                  type="text"
                  value={q.topic}
                  onChange={(e) => updateQ(idx, { topic: e.target.value })}
                  placeholder="Chuyên đề"
                  className="px-2 py-1 rounded bg-paper border border-hairline text-xs w-40"
                />
                <button
                  type="button"
                  onClick={() => onChangeQuestions(questions.filter((_, i) => i !== idx))}
                  className="p-1 text-muted hover:text-errred"
                  title="Xóa câu này"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <textarea
              rows={2}
              value={q.question_text}
              onChange={(e) => updateQ(idx, { question_text: e.target.value })}
              className="w-full px-3 py-2 rounded-md bg-paper border border-hairline text-sm leading-relaxed"
            />

            {/* Image attach / Ctrl+V paste */}
            <div className="flex flex-wrap items-center gap-3">
              <label className="px-2.5 py-1.5 rounded-md bg-paper border border-hairline text-xs font-medium text-ink inline-flex items-center gap-1.5 cursor-pointer hover:bg-surface">
                <ImagePlus className="w-3.5 h-3.5 text-navy" />
                Chọn ảnh (hoặc bấm vào câu rồi Ctrl+V dán ảnh)
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageFile(idx, e.target.files?.[0] || null)}
                />
              </label>
              {q.image_url && (
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={q.image_url} alt={`Hình câu ${idx + 1}`} className="h-14 rounded border border-hairline object-contain bg-white" />
                  <button
                    type="button"
                    onClick={() => updateQ(idx, { image_url: undefined })}
                    className="text-xs text-errred underline"
                  >
                    Gỡ ảnh
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {q.options.map((opt, oi) => (
                <input
                  key={oi}
                  type="text"
                  value={opt}
                  onChange={(e) => updateOption(idx, oi, e.target.value)}
                  className="px-3 py-1.5 rounded-md bg-paper border border-hairline text-xs"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
