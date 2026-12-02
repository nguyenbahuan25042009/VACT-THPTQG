"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { FileUp, Play, RotateCcw, Trash2, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { db } from "@/lib/db";
import { SAMPLE_VACT_EXAM } from "@/lib/sampleExam";

export default function HomePage() {
  const router = useRouter();
  const [seeding, setSeeding] = useState(false);

  const exams = useLiveQuery(() => db.exams.orderBy("created_at").reverse().toArray(), []);
  const sessions = useLiveQuery(() => db.sessions.orderBy("started_at").reverse().limit(10).toArray(), []);

  useEffect(() => {
    // Seed sample exam once if bank is empty so user can test immediately
    db.exams.count().then((cnt) => {
      if (cnt === 0) {
        db.exams.put(SAMPLE_VACT_EXAM).catch(() => {});
      }
    });
  }, []);

  async function loadSampleExam() {
    setSeeding(true);
    await db.exams.put(SAMPLE_VACT_EXAM);
    setSeeding(false);
  }

  async function deleteExam(id: string) {
    if (!confirm("Xóa đề thi này khỏi IndexedDB trên máy?")) return;
    await db.exams.delete(id);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <AppNav />
      <main className="max-w-6xl w-full mx-auto px-4 py-8 space-y-8">
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-hairline">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              Bàn luyện đề V-ACT, THPTQG &amp; IELTS
            </h1>
            <p className="text-sm sm:text-base text-muted max-w-2xl">
              Toàn bộ tiến độ làm bài, highlight và ghi chú lưu trực tiếp trên IndexedDB (không mất khi rớt mạng). Chấm xong bấm lưu để đẩy JSON lên GitHub.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/import"
              className="px-4 py-2.5 rounded-md bg-navy text-white text-sm font-semibold inline-flex items-center gap-2 hover:opacity-95"
            >
              <FileUp className="w-4 h-4" />
              Import đề PDF mới
            </Link>
            <button
              type="button"
              onClick={loadSampleExam}
              disabled={seeding}
              className="px-3.5 py-2.5 rounded-md bg-surface border border-hairline text-ink text-sm font-medium inline-flex items-center gap-1.5 hover:bg-paper"
            >
              <Sparkles className="w-4 h-4 text-navy" />
              Nạp đề mẫu V-ACT
            </button>
          </div>
        </section>

        {/* Exam Bank */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink">Ngân hàng đề đã lưu ({exams?.length ?? 0})</h2>
          </div>

          {!exams || exams.length === 0 ? (
            <div className="bg-surface border border-hairline rounded-lg p-8 text-center space-y-3">
              <p className="text-muted text-sm">Chưa có đề thi nào trong IndexedDB.</p>
              <Link href="/import" className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-navy text-white text-sm font-semibold">
                <FileUp className="w-4 h-4" /> Tải PDF đề thi đầu tiên
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {exams.map((exam) => {
                const answeredKeyCount = exam.questions.filter((q) => q.correct_answer).length;
                return (
                  <div
                    key={exam.id}
                    className="bg-surface border border-hairline rounded-lg p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-paper border border-hairline text-navy">
                          {exam.exam_type}
                        </span>
                        <span className="font-mono text-xs text-muted">
                          {exam.questions.length} câu • {exam.duration_min} phút
                        </span>
                      </div>
                      <h3 className="font-bold text-base text-ink leading-snug">{exam.title}</h3>
                      <p className="text-xs text-muted">
                        {exam.passages.length} đoạn văn/bảng số liệu • Đã có đáp án chuẩn:{" "}
                        <span className="font-mono font-semibold text-ink">
                          {answeredKeyCount}/{exam.questions.length}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-hairline">
                      <button
                        type="button"
                        onClick={() => router.push(`/exam/${encodeURIComponent(exam.id)}`)}
                        className="px-4 py-2 rounded-md bg-navy text-white text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-95"
                      >
                        <Play className="w-4 h-4" /> Bắt đầu làm bài
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteExam(exam.id)}
                        className="p-2 rounded-md text-muted hover:text-errred hover:bg-paper"
                        title="Xóa đề"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Sessions */}
        {sessions && sessions.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink">Lịch sử lượt làm gần đây</h2>
            <div className="bg-surface border border-hairline rounded-lg divide-y divide-hairline overflow-hidden">
              {sessions.map((s) => {
                const answered = Object.values(s.attempts).filter((a) => a.chosen_answer).length;
                const correct = Object.values(s.attempts).filter((a) => a.is_correct === true).length;
                return (
                  <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-semibold text-sm text-ink truncate">{s.exam_title}</div>
                      <div className="font-mono text-xs text-muted flex flex-wrap items-center gap-3">
                        <span>{new Date(s.started_at).toLocaleString("vi-VN")}</span>
                        <span>Đã chọn: {answered}</span>
                        {s.status === "submitted" && <span className="text-okgreen font-semibold">Đúng: {correct}</span>}
                        {s.synced_to_github && <span className="text-navy font-semibold">✓ Đã lưu GitHub</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {s.status === "in_progress" ? (
                        <Link
                          href={`/exam/${encodeURIComponent(s.exam_id)}?session=${encodeURIComponent(s.id)}`}
                          className="px-3.5 py-1.5 rounded-md bg-amberflag text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Clock className="w-3.5 h-3.5" /> Làm tiếp
                        </Link>
                      ) : (
                        <Link
                          href={`/result/${encodeURIComponent(s.id)}`}
                          className="px-3.5 py-1.5 rounded-md bg-paper border border-hairline text-ink text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-surface"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-okgreen" /> Xem kết quả
                        </Link>
                      )}
                      <Link
                        href={`/exam/${encodeURIComponent(s.exam_id)}`}
                        className="px-3 py-1.5 rounded-md text-xs text-muted hover:text-ink inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Làm lại
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
