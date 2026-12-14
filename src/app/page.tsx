"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import {
  FileUp,
  Play,
  RotateCcw,
  Trash2,
  CheckCircle2,
  Clock,
  Sparkles,
  BookOpen,
  Target,
  BarChart3,
  ArrowRight,
  KeyRound
} from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { db } from "@/lib/db";
import { SAMPLE_VACT_EXAM } from "@/lib/sampleExam";
import type { Exam } from "@/lib/types";

type TypeFilter = "ALL" | Exam["exam_type"];

export default function HomePage() {
  const router = useRouter();
  const [seeding, setSeeding] = useState(false);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");

  const exams = useLiveQuery(() => db.exams.orderBy("created_at").reverse().toArray(), []);
  const sessions = useLiveQuery(() => db.sessions.orderBy("started_at").reverse().toArray(), []);

  useEffect(() => {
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

  const activeSession = useMemo(
    () => (sessions || []).find((s) => s.status === "in_progress") || null,
    [sessions]
  );

  const submittedSessions = useMemo(
    () => (sessions || []).filter((s) => s.status === "submitted"),
    [sessions]
  );

  const avgAccuracy = useMemo(() => {
    let totalCorrect = 0;
    let totalGraded = 0;
    submittedSessions.forEach((s) => {
      Object.values(s.attempts).forEach((a) => {
        if (a.is_correct !== null) {
          totalGraded += 1;
          if (a.is_correct) totalCorrect += 1;
        }
      });
    });
    return totalGraded > 0 ? Math.round((totalCorrect / totalGraded) * 100) : null;
  }, [submittedSessions]);

  const filteredExams = useMemo(() => {
    if (!exams) return [];
    if (typeFilter === "ALL") return exams;
    return exams.filter((e) => e.exam_type === typeFilter);
  }, [exams, typeFilter]);

  const featuredExam = exams?.[0] || null;

  return (
    <div className="min-h-screen flex flex-col bg-paper">
      <AppNav />
      <main className="max-w-6xl w-full mx-auto px-3 sm:px-5 py-6 sm:py-8 space-y-7">
        {/* HERO: #1 NEXT ACTION CARD */}
        <section className="bg-surface border border-hairline rounded-xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-paper border border-hairline text-[11px] font-mono font-bold text-navy uppercase tracking-wider">
                {activeSession ? (
                  <>
                    <Clock className="w-3.5 h-3.5 text-amberflag" />
                    Đang làm dở — Tiếp tục ngay
                  </>
                ) : (
                  <>
                    <Target className="w-3.5 h-3.5 text-navy" />
                    Hành động ưu tiên số 1
                  </>
                )}
              </div>

              {activeSession ? (
                <>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink leading-snug">
                    {activeSession.exam_title}
                  </h1>
                  <p className="text-sm text-muted">
                    Đã chọn{" "}
                    <span className="font-mono font-bold text-ink">
                      {Object.values(activeSession.attempts).filter((a) => a.chosen_answer).length}
                    </span>{" "}
                    câu • Còn lại{" "}
                    <span className="font-mono font-bold text-amberflag">
                      {Math.floor(activeSession.remaining_sec / 60)} phút
                    </span>
                    . Toàn bộ highlight và ghi chú đã lưu an toàn trên máy.
                  </p>
                </>
              ) : featuredExam ? (
                <>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink leading-snug">
                    Sẵn sàng luyện đề: {featuredExam.title}
                  </h1>
                  <p className="text-sm text-muted">
                    {featuredExam.questions.length} câu • {featuredExam.duration_min} phút • Lưu offline trên IndexedDB và đồng bộ JSON trực tiếp lên GitHub khi nộp bài.
                  </p>
                </>
              ) : (
                <>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
                    Bàn luyện đề V-ACT, THPTQG &amp; IELTS
                  </h1>
                  <p className="text-sm text-muted">
                    Tải file PDF đề thi để Gemini tự động tách câu hỏi và đoạn văn dùng chung, hoặc nạp đề mẫu V-ACT để trải nghiệm ngay.
                  </p>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {activeSession ? (
                <Link
                  href={`/exam/${encodeURIComponent(activeSession.exam_id)}?session=${encodeURIComponent(activeSession.id)}`}
                  className="px-5 py-3 rounded-lg bg-amberflag text-white text-sm font-bold inline-flex items-center gap-2 shadow-sm hover:opacity-95 transition-opacity"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Làm tiếp bài đang dở
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : featuredExam ? (
                <button
                  type="button"
                  onClick={() => router.push(`/exam/${encodeURIComponent(featuredExam.id)}`)}
                  className="px-5 py-3 rounded-lg bg-navy text-white text-sm font-bold inline-flex items-center gap-2 shadow-sm hover:opacity-95 transition-opacity"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Bắt đầu làm đề ngay
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : null}

              <Link
                href="/import"
                className="px-4 py-3 rounded-lg bg-paper border border-hairline text-ink text-sm font-semibold inline-flex items-center gap-2 hover:bg-surface transition-colors"
              >
                <FileUp className="w-4 h-4 text-navy" />
                Import đề PDF mới
              </Link>
            </div>
          </div>

          {/* Compact 3-Metric Strip */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4 mt-5 pt-5 border-t border-hairline">
            <div className="bg-paper rounded-lg p-3 border border-hairline/70">
              <div className="text-[11px] font-medium text-muted flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-navy shrink-0" />
                <span className="truncate">Đề trong máy</span>
              </div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-ink mt-1 tabular-nums">
                {exams?.length ?? 0}
              </div>
            </div>
            <div className="bg-paper rounded-lg p-3 border border-hairline/70">
              <div className="text-[11px] font-medium text-muted flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-okgreen shrink-0" />
                <span className="truncate">Lượt đã nộp</span>
              </div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-ink mt-1 tabular-nums">
                {submittedSessions.length}
              </div>
            </div>
            <Link
              href="/dashboard"
              className="bg-paper rounded-lg p-3 border border-hairline/70 hover:border-navy/50 transition-colors block"
            >
              <div className="text-[11px] font-medium text-muted flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5 text-navy shrink-0" />
                <span className="truncate">Độ chính xác TB</span>
              </div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-navy mt-1 tabular-nums">
                {avgAccuracy !== null ? `${avgAccuracy}%` : "—"}
              </div>
            </Link>
          </div>
        </section>

        {/* EXAM BANK WITH CLEAN FILTER PILLS */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-ink">Ngân hàng đề thi</h2>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-surface border border-hairline text-muted">
                {filteredExams.length}
              </span>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 flex-wrap">
              <div className="inline-flex items-center bg-surface border border-hairline rounded-lg p-0.5">
                {(["ALL", "VACT", "THPTQG", "IELTS"] as TypeFilter[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                      typeFilter === t ? "bg-navy text-white" : "text-muted hover:text-ink"
                    }`}
                  >
                    {t === "ALL" ? "Tất cả" : t}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={loadSampleExam}
                disabled={seeding}
                className="px-3 py-1.5 rounded-lg bg-surface border border-hairline text-xs font-semibold text-ink inline-flex items-center gap-1.5 hover:bg-paper"
              >
                <Sparkles className="w-3.5 h-3.5 text-navy" />
                Nạp đề mẫu
              </button>
            </div>
          </div>

          {filteredExams.length === 0 ? (
            <div className="bg-surface border border-hairline rounded-xl p-8 text-center space-y-3">
              <p className="text-muted text-sm">Chưa có đề thi nào trong mục này.</p>
              <Link
                href="/import"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-navy text-white text-sm font-semibold"
              >
                <FileUp className="w-4 h-4" /> Tải PDF đề thi mới
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredExams.map((exam) => {
                const keyCount = exam.questions.filter((q) => q.correct_answer).length;
                const keyPct = exam.questions.length > 0 ? Math.round((keyCount / exam.questions.length) * 100) : 0;
                const examRuns = submittedSessions.filter((s) => s.exam_id === exam.id).length;
                return (
                  <div
                    key={exam.id}
                    className="bg-surface border border-hairline rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-navy/40 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-navy/10 text-navy">
                            {exam.exam_type}
                          </span>
                          {examRuns > 0 && (
                            <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-okgreen">
                              Đã luyện {examRuns} lượt
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-xs text-muted tabular-nums">
                          {exam.questions.length} câu • {exam.duration_min}p
                        </span>
                      </div>

                      <h3 className="font-bold text-base text-ink leading-snug">{exam.title}</h3>

                      {/* Key readiness bar */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted inline-flex items-center gap-1">
                            <KeyRound className="w-3.5 h-3.5" />
                            Đáp án chấm tự động
                          </span>
                          <span className="font-mono font-semibold text-ink tabular-nums">
                            {keyCount}/{exam.questions.length} ({keyPct}%)
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-paper overflow-hidden">
                          <div
                            className={`h-full rounded-full ${keyPct === 100 ? "bg-okgreen" : keyPct > 0 ? "bg-amberflag" : "bg-hairline"}`}
                            style={{ width: `${Math.max(keyPct, 4)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-hairline">
                      <button
                        type="button"
                        onClick={() => router.push(`/exam/${encodeURIComponent(exam.id)}`)}
                        className="flex-1 sm:flex-none px-4 py-2 rounded-lg bg-navy text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-95"
                      >
                        <Play className="w-4 h-4 fill-current" /> Bắt đầu làm bài
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteExam(exam.id)}
                        className="p-2 rounded-lg text-muted hover:text-errred hover:bg-paper transition-colors"
                        title="Xóa đề này"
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

        {/* RECENT SESSIONS */}
        {sessions && sessions.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">Lịch sử lượt làm gần đây</h2>
              <Link href="/dashboard" className="text-xs font-semibold text-navy hover:underline inline-flex items-center gap-1">
                Xem biểu đồ tiến độ <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="bg-surface border border-hairline rounded-xl divide-y divide-hairline overflow-hidden">
              {sessions.slice(0, 8).map((s) => {
                const answered = Object.values(s.attempts).filter((a) => a.chosen_answer).length;
                const graded = Object.values(s.attempts).filter((a) => a.is_correct !== null).length;
                const correct = Object.values(s.attempts).filter((a) => a.is_correct === true).length;
                const pct = graded > 0 ? Math.round((correct / graded) * 100) : null;
                return (
                  <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-paper/40 transition-colors">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            s.status === "in_progress" ? "bg-amberflag" : "bg-okgreen"
                          }`}
                        />
                        <div className="font-semibold text-sm text-ink truncate">{s.exam_title}</div>
                      </div>
                      <div className="font-mono text-xs text-muted flex flex-wrap items-center gap-x-3 gap-y-1 pl-4">
                        <span>{new Date(s.started_at).toLocaleString("vi-VN")}</span>
                        <span>Đã chọn: {answered}</span>
                        {s.status === "submitted" && pct !== null && (
                          <span className="text-okgreen font-bold">
                            Đúng {correct}/{graded} ({pct}%)
                          </span>
                        )}
                        {s.synced_to_github && (
                          <span className="px-1.5 py-0.5 rounded bg-navy/10 text-navy font-semibold text-[10px]">
                            GitHub ✓
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 pl-4 sm:pl-0">
                      {s.status === "in_progress" ? (
                        <Link
                          href={`/exam/${encodeURIComponent(s.exam_id)}?session=${encodeURIComponent(s.id)}`}
                          className="px-3.5 py-2 rounded-lg bg-amberflag text-white text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <Clock className="w-3.5 h-3.5" /> Làm tiếp
                        </Link>
                      ) : (
                        <Link
                          href={`/result/${encodeURIComponent(s.id)}`}
                          className="px-3.5 py-2 rounded-lg bg-paper border border-hairline text-ink text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-surface"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-okgreen" /> Xem kết quả
                        </Link>
                      )}
                      <Link
                        href={`/exam/${encodeURIComponent(s.exam_id)}`}
                        className="px-2.5 py-2 rounded-lg text-xs font-medium text-muted hover:text-ink hover:bg-paper inline-flex items-center gap-1"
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
