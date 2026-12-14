"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Loader2, Save, AlertCircle, CheckCircle2, Sparkles, Plus } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { QuestionPreviewTable } from "@/components/import/QuestionPreviewTable";
import { db } from "@/lib/db";
import type { Exam, Passage, Question } from "@/lib/types";

export default function ImportPage() {
  const router = useRouter();
  const [examType, setExamType] = useState<Exam["exam_type"]>("VACT");
  const [durationMin, setDurationMin] = useState(150);
  const [title, setTitle] = useState("");
  const [passages, setPassages] = useState<Passage[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [modelUsed, setModelUsed] = useState("");

  const currentStep = questions.length > 0 ? 2 : 1;
  const missingKeyCount = questions.filter((q) => !q.correct_answer).length;

  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError("");
    setModelUsed("");

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("exam_type", examType);

      const res = await fetch("/api/parse-pdf", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      setTitle(data.title || file.name.replace(/\.pdf$/i, ""));
      setPassages(data.passages || []);
      setQuestions(data.questions || []);
      setModelUsed(data.modelUsed || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể trích xuất PDF.");
    } finally {
      setLoading(false);
    }
  }

  function handleAddManualQuestion() {
    const idx = questions.length + 1;
    const blank: Question = {
      id: `q-${idx}`,
      part: examType === "VACT" ? "Phần 1: Sử dụng ngôn ngữ" : "Phần chung",
      passage_id: null,
      question_text: "",
      options: ["A. ", "B. ", "C. ", "D. "],
      correct_answer: "",
      topic: "Tổng hợp",
      difficulty_hint: "medium"
    };
    if (!title.trim()) setTitle(`Đề tự nhập ${examType} (${new Date().toLocaleDateString("vi-VN")})`);
    setQuestions([...questions, blank]);
  }

  async function handleSaveExam() {
    if (!title.trim() || questions.length === 0) {
      setError("Cần có tên đề và ít nhất 1 câu hỏi trước khi lưu.");
      return;
    }
    const exam: Exam = {
      id: `exam-${Date.now()}`,
      title: title.trim(),
      exam_type: examType,
      duration_min: Number(durationMin) || 150,
      created_at: new Date().toISOString(),
      passages,
      questions
    };
    await db.exams.put(exam);
    router.push("/");
  }

  return (
    <div className="min-h-screen flex flex-col bg-paper">
      <AppNav />
      <main className="max-w-6xl w-full mx-auto px-3 sm:px-5 py-6 sm:py-8 pb-24 space-y-6">
        {/* Header + Visual 3-Step Stepper */}
        <section className="bg-surface border border-hairline rounded-xl p-5 space-y-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-ink">Import đề thi từ PDF bằng Gemini</h1>
              <p className="text-xs sm:text-sm text-muted mt-1">
                Tự động tách chùm đoạn văn (`passage_id`), 4 đáp án A/B/C/D và cho bạn kiểm tra, dán ảnh hoặc bổ sung đáp án trước khi lưu.
              </p>
            </div>
            {questions.length > 0 && (
              <button
                type="button"
                onClick={handleSaveExam}
                className="px-5 py-2.5 rounded-lg bg-navy text-white text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 shadow-sm hover:opacity-95"
              >
                <Save className="w-4 h-4" /> Lưu {questions.length} câu vào Ngân hàng
              </button>
            )}
          </div>

          {/* 3-Step Visual Progress Bar */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-hairline">
            {[
              { step: 1, title: "1. Tải PDF đề thi", desc: "Chọn kỳ thi & upload file" },
              { step: 2, title: "2. Kiểm tra & Bổ sung", desc: "Dán đáp án / ảnh minh họa" },
              { step: 3, title: "3. Lưu & Luyện ngay", desc: "Lưu IndexedDB offline" }
            ].map((item) => {
              const done = currentStep > item.step;
              const active = currentStep === item.step;
              return (
                <div
                  key={item.step}
                  className={`p-2.5 sm:p-3 rounded-lg border text-xs transition-colors ${
                    done
                      ? "bg-emerald-50/70 border-okgreen/40 text-okgreen"
                      : active
                      ? "bg-navy/5 border-navy text-navy"
                      : "bg-paper border-hairline text-muted"
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5">
                    {done && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                    <span className="truncate">{item.title}</span>
                  </div>
                  <div className="text-[11px] opacity-80 mt-0.5 hidden sm:block">{item.desc}</div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Step 1: Upload Configuration */}
        <section className="bg-surface border border-hairline rounded-xl p-5 space-y-4 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-muted mb-1">Loại kỳ thi</label>
              <select
                value={examType}
                onChange={(e) => {
                  const v = e.target.value as Exam["exam_type"];
                  setExamType(v);
                  if (v === "VACT") setDurationMin(150);
                  else if (v === "THPTQG") setDurationMin(90);
                  else if (v === "IELTS") setDurationMin(60);
                }}
                className="w-full px-3 py-2.5 rounded-lg bg-paper border border-hairline text-sm font-semibold text-ink"
              >
                <option value="VACT">V-ACT ĐHQG-HCM (120 câu / 150 phút)</option>
                <option value="THPTQG">THPTQG (Toán / Lý / Hóa / Anh)</option>
                <option value="IELTS">IELTS Reading / Listening</option>
                <option value="OTHER">Đề tổng hợp khác</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-muted mb-1">Thời lượng (phút)</label>
              <input
                type="number"
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-lg bg-paper border border-hairline font-mono text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted mb-1">Tên đề thi</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Sẽ tự điền sau khi parse PDF..."
                className="w-full px-3 py-2.5 rounded-lg bg-paper border border-hairline text-sm"
              />
            </div>
          </div>

          <label className="flex flex-col items-center justify-center border-2 border-dashed border-navy/30 rounded-xl p-7 sm:p-9 bg-paper/60 hover:bg-paper cursor-pointer transition-colors">
            {loading ? (
              <div className="flex flex-col items-center gap-2 text-navy font-semibold text-sm text-center">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span>Đang gửi PDF cho Gemini trích xuất câu hỏi &amp; nhóm passage_id...</span>
                <span className="text-xs text-muted font-normal">Đề dài 120 câu có thể mất 20–45 giây</span>
              </div>
            ) : (
              <>
                <span className="w-12 h-12 rounded-xl bg-navy/10 text-navy flex items-center justify-center mb-2.5">
                  <FileUp className="w-6 h-6" />
                </span>
                <span className="text-sm sm:text-base font-bold text-ink text-center">
                  Bấm để chọn file PDF đề thi
                </span>
                <span className="text-xs text-muted mt-1 text-center">
                  Hỗ trợ đề có hoặc không có bảng đáp án kèm theo • Tự động giữ nguyên chùm đoạn văn
                </span>
              </>
            )}
            <input type="file" accept="application/pdf" className="hidden" onChange={handlePdfUpload} disabled={loading} />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {modelUsed ? (
              <div className="text-xs font-mono text-okgreen inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Đã trích xuất bằng <strong>{modelUsed}</strong>: {questions.length} câu, {passages.length} đoạn văn
                {missingKeyCount > 0 ? ` (${missingKeyCount} câu chưa có đáp án)` : " (đủ đáp án)"}.
              </div>
            ) : (
              <div className="text-xs text-muted">Hoặc tự tạo câu hỏi thủ công nếu bạn chỉ muốn nhập vài câu luyện nhanh.</div>
            )}

            <button
              type="button"
              onClick={handleAddManualQuestion}
              className="px-3 py-1.5 rounded-lg bg-paper border border-hairline text-xs font-semibold text-ink inline-flex items-center gap-1 hover:bg-surface"
            >
              <Plus className="w-3.5 h-3.5 text-navy" /> Thêm câu thủ công
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-errred text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </section>

        {/* Step 2: Preview & Edit Cards */}
        {questions.length > 0 && (
          <QuestionPreviewTable
            questions={questions}
            passages={passages}
            onChangeQuestions={setQuestions}
            onChangePassages={setPassages}
          />
        )}
      </main>

      {/* Sticky Bottom Save Bar when questions are loaded */}
      {questions.length > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur border-t border-hairline px-4 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="text-xs sm:text-sm text-ink min-w-0 truncate">
              <span className="font-mono font-bold text-navy">{questions.length} câu</span>
              <span className="text-muted ml-2 hidden sm:inline">
                • Đáp án chuẩn: {questions.length - missingKeyCount}/{questions.length}
              </span>
            </div>
            <button
              type="button"
              onClick={handleSaveExam}
              className="px-5 py-2.5 rounded-lg bg-navy text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0 hover:opacity-95"
            >
              <Save className="w-4 h-4" /> Lưu vào Ngân hàng đề
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
