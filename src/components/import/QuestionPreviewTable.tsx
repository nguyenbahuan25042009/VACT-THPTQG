"use client";

import { useState } from "react";
import { ImagePlus, Trash2, KeyRound, Check, ChevronDown, ChevronUp, FileText, Image as ImageIcon } from "lucide-react";
import type { AnswerLetter, DifficultyHint, Passage, Question } from "@/lib/types";

interface Props {
  questions: Question[];
  passages: Passage[];
  onChangeQuestions: (qs: Question[]) => void;
  onChangePassages: (ps: Passage[]) => void;
}

type PreviewFilter = "all" | "missing_key" | "has_passage" | "has_image";

export function QuestionPreviewTable({ questions, passages, onChangeQuestions, onChangePassages }: Props) {
  const [bulkKey, setBulkKey] = useState("");
  const [bulkMsg, setBulkMsg] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<PreviewFilter>("all");
  const [expandedSet, setExpandedSet] = useState<Record<number, boolean>>({ 0: true });

  function toggleExpand(idx: number) {
    setExpandedSet((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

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

  const missingKeyCount = questions.filter((q) => !q.correct_answer).length;
  const hasPassageCount = questions.filter((q) => Boolean(q.passage_id)).length;
  const hasImageCount = questions.filter((q) => Boolean(q.image_url)).length;

  const filtered = questions
    .map((q, idx) => ({ q, idx }))
    .filter(({ q }) => {
      if (filter === "missing_key" && q.correct_answer) return false;
      if (filter === "has_passage" && !q.passage_id) return false;
      if (filter === "has_image" && !q.image_url) return false;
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
    <div className="space-y-4">
      {/* Bulk answer key paste */}
      <div className="bg-surface border border-hairline rounded-xl p-4 space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-ink">
            <KeyRound className="w-4 h-4 text-navy" />
            Dán nhanh bảng đáp án chuẩn
          </div>
          <span className="font-mono text-xs text-muted">
            Còn trống: <strong className={missingKeyCount > 0 ? "text-amberflag" : "text-okgreen"}>{missingKeyCount}</strong>
          </span>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={bulkKey}
            onChange={(e) => setBulkKey(e.target.value)}
            placeholder="Dán dạng '1A 2C 3B...' hoặc chuỗi liền 'ACBD...'"
            className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-paper border border-hairline font-mono text-xs"
          />
          <button
            type="button"
            onClick={applyBulkAnswerKey}
            className="px-4 py-2 rounded-lg bg-navy text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <Check className="w-3.5 h-3.5" /> Áp dụng đáp án
          </button>
        </div>
        {bulkMsg && <p className="text-xs font-semibold text-okgreen">{bulkMsg}</p>}
      </div>

      {/* Passages overview */}
      {passages.length > 0 && (
        <details className="bg-surface border border-hairline rounded-xl p-4 shadow-sm">
          <summary className="text-sm font-bold text-ink cursor-pointer inline-flex items-center gap-2">
            <FileText className="w-4 h-4 text-navy" />
            Đoạn văn / Bảng số liệu dùng chung ({passages.length} chùm `passage_id`)
          </summary>
          <div className="mt-3 space-y-3">
            {passages.map((p, pIdx) => (
              <div key={p.passage_id} className="p-3 rounded-lg bg-paper border border-hairline space-y-2">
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
                    className="flex-1 min-w-0 px-2.5 py-1 rounded-md bg-surface border border-hairline text-xs"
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
                  className="w-full px-2.5 py-1.5 rounded-md bg-surface border border-hairline text-xs leading-relaxed"
                />
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Filter pills + Search bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: "all" as PreviewFilter, label: `Tất cả (${questions.length})` },
            { id: "missing_key" as PreviewFilter, label: `Thiếu đáp án (${missingKeyCount})` },
            { id: "has_passage" as PreviewFilter, label: `Chung đoạn (${hasPassageCount})` },
            { id: "has_image" as PreviewFilter, label: `Có ảnh (${hasImageCount})` }
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                filter === pill.id
                  ? "bg-navy text-white border-navy"
                  : "bg-surface text-muted border-hairline hover:text-ink"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo mã câu, chuyên đề, nội dung..."
          className="w-full md:max-w-xs px-3 py-2 rounded-lg bg-surface border border-hairline text-xs sm:text-sm"
        />
      </div>

      {/* Collapsible Question Preview Cards */}
      <div className="space-y-2.5">
        {filtered.map(({ q, idx }) => {
          const isOpen = Boolean(expandedSet[idx]);
          return (
            <div
              key={`${q.id}-${idx}`}
              onPaste={(e) => handlePasteImage(idx, e)}
              className="bg-surface border border-hairline rounded-xl overflow-hidden shadow-sm"
            >
              {/* Compact Summary Row (Always visible) */}
              <div className="px-4 py-3 flex items-center justify-between gap-2 bg-surface hover:bg-paper/40 transition-colors">
                <button
                  type="button"
                  onClick={() => toggleExpand(idx)}
                  className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
                >
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-navy text-white shrink-0">
                    #{idx + 1}
                  </span>
                  <span
                    className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded shrink-0 ${
                      q.correct_answer
                        ? "bg-emerald-50 text-okgreen border border-okgreen/30"
                        : "bg-amber-50 text-amberflag border border-amberflag/40"
                    }`}
                  >
                    {q.correct_answer ? `Đáp án ${q.correct_answer}` : "Chưa có đáp án"}
                  </span>
                  {q.passage_id && (
                    <span className="hidden sm:inline-block font-mono text-[11px] px-1.5 py-0.5 rounded bg-paper border border-hairline text-navy shrink-0">
                      {q.passage_id}
                    </span>
                  )}
                  {q.image_url && <ImageIcon className="w-3.5 h-3.5 text-navy shrink-0" />}
                  <span className="text-xs sm:text-sm text-ink truncate">
                    {q.question_text || "(Câu hỏi chưa có nội dung — bấm để nhập)"}
                  </span>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    value={q.correct_answer || ""}
                    onChange={(e) => updateQ(idx, { correct_answer: e.target.value as AnswerLetter | "" })}
                    className="px-2 py-1 rounded-md bg-paper border border-hairline font-mono text-xs font-bold"
                    title="Chọn nhanh đáp án"
                  >
                    <option value="">—</option>
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => toggleExpand(idx)}
                    className="p-1.5 rounded-md text-muted hover:text-ink hover:bg-paper"
                    title={isOpen ? "Thu gọn" : "Mở chỉnh sửa"}
                  >
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeQuestions(questions.filter((_, i) => i !== idx))}
                    className="p-1.5 rounded-md text-muted hover:text-errred hover:bg-paper"
                    title="Xóa câu này"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Expanded Editor */}
              {isOpen && (
                <div className="p-4 pt-3 border-t border-hairline bg-paper/30 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      value={q.part}
                      onChange={(e) => updateQ(idx, { part: e.target.value })}
                      placeholder="Phần thi"
                      className="px-2.5 py-1.5 rounded-md bg-surface border border-hairline text-xs"
                    />
                    <input
                      type="text"
                      value={q.topic}
                      onChange={(e) => updateQ(idx, { topic: e.target.value })}
                      placeholder="Chuyên đề"
                      className="px-2.5 py-1.5 rounded-md bg-surface border border-hairline text-xs"
                    />
                    <input
                      type="text"
                      value={q.passage_id || ""}
                      onChange={(e) => updateQ(idx, { passage_id: e.target.value.trim() || null })}
                      placeholder="passage_id (nếu chung đoạn)"
                      className="px-2.5 py-1.5 rounded-md bg-surface border border-hairline font-mono text-xs"
                    />
                    <select
                      value={q.difficulty_hint}
                      onChange={(e) => updateQ(idx, { difficulty_hint: e.target.value as DifficultyHint })}
                      className="px-2.5 py-1.5 rounded-md bg-surface border border-hairline text-xs"
                    >
                      <option value="easy">Độ khó: Dễ</option>
                      <option value="medium">Độ khó: Trung bình</option>
                      <option value="hard">Độ khó: Khó</option>
                    </select>
                  </div>

                  <textarea
                    rows={2}
                    value={q.question_text}
                    onChange={(e) => updateQ(idx, { question_text: e.target.value })}
                    placeholder="Nội dung câu hỏi..."
                    className="w-full px-3 py-2 rounded-lg bg-surface border border-hairline text-sm leading-relaxed"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oi) => (
                      <input
                        key={oi}
                        type="text"
                        value={opt}
                        onChange={(e) => updateOption(idx, oi, e.target.value)}
                        className="px-3 py-1.5 rounded-lg bg-surface border border-hairline text-xs"
                      />
                    ))}
                  </div>

                  {/* Image attach / Ctrl+V paste */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <label className="px-3 py-1.5 rounded-lg bg-surface border border-hairline text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer hover:bg-paper">
                      <ImagePlus className="w-3.5 h-3.5 text-navy" />
                      Chọn ảnh (hoặc bấm vào thẻ rồi Ctrl+V)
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
                        <img
                          src={q.image_url}
                          alt={`Hình câu ${idx + 1}`}
                          className="h-14 rounded-md border border-hairline object-contain bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => updateQ(idx, { image_url: undefined })}
                          className="text-xs text-errred font-semibold underline"
                        >
                          Gỡ ảnh
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
