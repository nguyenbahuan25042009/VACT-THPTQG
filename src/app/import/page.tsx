"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Loader2, Save, AlertCircle } from "lucide-react";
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
    <div className="min-h-screen flex flex-col">
      <AppNav />
      <main className="max-w-6xl w-full mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-hairline">
          <div>
            <h1 className="text-2xl font-bold text-ink">Import đề thi từ PDF bằng Gemini</h1>
            <p className="text-sm text-muted mt-1">
              Tự động tách chùm đoạn văn (`passage_id`), 4 đáp án A/B/C/D và cho bạn kiểm tra, dán ảnh hoặc bổ sung đáp án trước khi lưu.
            </p>
          </div>
          {questions.length > 0 && (
            <button
              type="button"
              onClick={handleSaveExam}
              className="px-5 py-2.5 rounded-md bg-navy text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0"
            >
              <Save className="w-4 h-4" /> Lưu {questions.length} câu vào Ngân hàng
            </button>
          )}
        </div>

        {/* Upload Configuration */}
        <div className="bg-surface border border-hairline rounded-lg p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">Loại kỳ thi</label>
              <select
                value={examType}
                onChange={(e) => {
                  const v = e.target.value as Exam["exam_type"];
                  setExamType(v);
                  if (v === "VACT") setDurationMin(150);
                  else if (v === "THPTQG") setDurationMin(90);
                  else if (v === "IELTS") setDurationMin(60);
                }}
                className="w-full px-3 py-2 rounded-md bg-paper border border-hairline text-sm font-medium"
              >
                <option value="VACT">V-ACT ĐHQG-HCM (120 câu / 150 phút)</option>
                <option value="THPTQG">THPTQG (Toán / Lý / Hóa / Anh)</option>
                <option value="IELTS">IELTS Reading / Listening</option>
                <option value="OTHER">Đề tổng hợp khác</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">Thời lượng (phút)</label>
              <input
                type="number"
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-md bg-paper border border-hairline font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">Tên đề thi</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Sẽ tự điền sau khi parse PDF..."
                className="w-full px-3 py-2 rounded-md bg-paper border border-hairline text-sm"
              />
            </div>
          </div>

          <label className="flex flex-col items-center justify-center border-2 border-dashed border-hairline rounded-lg p-8 bg-paper/60 hover:bg-paper cursor-pointer transition-colors">
            {loading ? (
              <div className="flex items-center gap-2.5 text-navy font-semibold text-sm">
                <Loader2 className="w-5 h-5 animate-spin" />
                Đang gửi PDF cho Gemini trích xuất câu hỏi &amp; nhóm passage_id...
              </div>
            ) : (
              <>
                <FileUp className="w-7 h-7 text-navy mb-2" />
                <span className="text-sm font-semibold text-ink">Chọn file PDF đề thi để Gemini đọc tự động</span>
                <span className="text-xs text-muted mt-1">Hỗ trợ đề có hoặc không có bảng đáp án kèm theo</span>
              </>
            )}
            <input type="file" accept="application/pdf" className="hidden" onChange={handlePdfUpload} disabled={loading} />
          </label>

          {modelUsed && (
            <div className="text-xs font-mono text-okgreen">
              ✓ Đã trích xuất bằng model: <strong>{modelUsed}</strong> ({questions.length} câu, {passages.length} đoạn văn dùng chung).
            </div>
          )}

          {error && (
            <div className="p-3 rounded-md bg-red-50 border border-red-200 text-errred text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Preview Table */}
        {questions.length > 0 && (
          <QuestionPreviewTable
            questions={questions}
            passages={passages}
            onChangeQuestions={setQuestions}
            onChangePassages={setPassages}
          />
        )}
      </main>
    </div>
  );
}
