"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  XCircle,
  Github,
  Sparkles,
  Loader2,
  KeyRound,
  ExternalLink,
  Flag,
  BarChart3
} from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { db } from "@/lib/db";
import { commitResultToGithub } from "@/lib/github";
import { updateTopicTheta } from "@/lib/rating";
import type { AnswerLetter, AttemptResult, Exam, ExamSession } from "@/lib/types";

type ReviewFilter = "all" | "wrong" | "flagged" | "ungraded";

export default function ResultPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const [session, setSession] = useState<ExamSession | null>(null);
  const [exam, setExam] = useState<Exam | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagError, setDiagError] = useState("");
  const [bulkKey, setBulkKey] = useState("");
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("all");

  useEffect(() => {
    async function load() {
      const s = await db.sessions.get(decodeURIComponent(sessionId));
      if (!s) return;
      setSession(s);
      const ex = await db.exams.get(s.exam_id);
      if (ex) setExam(ex);
    }
    load();
  }, [sessionId]);

  if (!session || !exam) {
    return (
      <div className="min-h-screen flex flex-col bg-paper">
        <AppNav />
        <div className="p-8 text-center text-sm text-muted font-mono">Đang tải kết quả bài làm...</div>
      </div>
    );
  }

  const attemptList: AttemptResult[] = exam.questions.map((q) => {
    return (
      session.attempts[q.id] || {
        date: (session.submitted_at || session.started_at).slice(0, 10),
        question_id: q.id,
        chosen_answer: "",
        is_correct: null,
        time_spent_sec: 0,
        flag_status: "none",
        note: "",
        highlights: []
      }
    );
  });

  const correct = attemptList.filter((a) => a.is_correct === true).length;
  const wrong = attemptList.filter((a) => a.is_correct === false).length;
  const ungraded = attemptList.filter((a) => a.is_correct === null).length;
  const flaggedCount = attemptList.filter((a) => a.flag_status !== "none").length;
  const answered = attemptList.filter((a) => Boolean(a.chosen_answer)).length;
  const gradedTotal = correct + wrong;
  const accuracyPct = gradedTotal > 0 ? Math.round((correct / gradedTotal) * 100) : 0;

  // Group stats by topic
  const topicMap: Record<string, { correct: number; total: number }> = {};
  exam.questions.forEach((q, idx) => {
    const att = attemptList[idx];
    if (!topicMap[q.topic]) topicMap[q.topic] = { correct: 0, total: 0 };
    if (att.is_correct !== null) {
      topicMap[q.topic].total += 1;
      if (att.is_correct) topicMap[q.topic].correct += 1;
    }
  });
  const topicRows = Object.entries(topicMap)
    .filter(([, v]) => v.total > 0)
    .map(([topic, v]) => ({
      topic,
      correct: v.correct,
      total: v.total,
      pct: Math.round((v.correct / v.total) * 100)
    }))
    .sort((a, b) => a.pct - b.pct);

  const filteredQuestions = exam.questions
    .map((q, idx) => ({ q, idx, att: attemptList[idx] }))
    .filter(({ att }) => {
      if (reviewFilter === "wrong") return att.is_correct === false;
      if (reviewFilter === "flagged") return att.flag_status !== "none";
      if (reviewFilter === "ungraded") return att.is_correct === null;
      return true;
    });

  async function regradeWithSupplementalKey() {
    if (!exam || !session || !bulkKey.trim()) return;
    const trimmed = bulkKey.trim().toUpperCase();
    const nextQuestions = [...exam.questions];
    const pairs = Array.from(trimmed.matchAll(/(\d+)\s*[.:\-)]?\s*([ABCD])/g));
    if (pairs.length >= 2) {
      for (const m of pairs) {
        const num = parseInt(m[1], 10);
        if (num >= 1 && num <= nextQuestions.length) {
          nextQuestions[num - 1] = { ...nextQuestions[num - 1], correct_answer: m[2] as AnswerLetter };
        }
      }
    } else {
      const letters = trimmed.replace(/[^ABCD]/g, "");
      for (let i = 0; i < Math.min(letters.length, nextQuestions.length); i++) {
        nextQuestions[i] = { ...nextQuestions[i], correct_answer: letters[i] as AnswerLetter };
      }
    }

    const updatedExam: Exam = { ...exam, questions: nextQuestions };
    await db.exams.put(updatedExam);

    const nowIso = new Date().toISOString();
    const nextAttempts: Record<string, AttemptResult> = {};
    const byTopic: Record<string, Array<{ question: (typeof nextQuestions)[number]; attempt: AttemptResult }>> = {};

    for (const q of nextQuestions) {
      const raw = session.attempts[q.id];
      if (!raw) continue;
      const isCorrect = q.correct_answer ? raw.chosen_answer !== "" && raw.chosen_answer === q.correct_answer : null;
      const graded = { ...raw, is_correct: isCorrect };
      nextAttempts[q.id] = graded;
      if (!byTopic[q.topic]) byTopic[q.topic] = [];
      byTopic[q.topic].push({ question: q, attempt: graded });
    }

    const updatedSession: ExamSession = { ...session, attempts: nextAttempts };
    await db.sessions.put(updatedSession);
    for (const [topic, items] of Object.entries(byTopic)) {
      const existing = await db.thetas.get(topic);
      await db.thetas.put(updateTopicTheta(existing, topic, items, nowIso));
    }

    setExam(updatedExam);
    setSession(updatedSession);
    setBulkKey("");
  }

  async function handleGithubCommit() {
    if (!session || !exam) return;
    setSyncing(true);
    setSyncMsg("");
    try {
      const res = await commitResultToGithub(session, attemptList, {
        total: exam.questions.length,
        answered,
        correct,
        wrong,
        ungraded
      });
      const updated: ExamSession = { ...session, synced_to_github: true, github_commit_url: res.commitUrl };
      await db.sessions.put(updated);
      setSession(updated);
      setSyncMsg(`Đã lưu vào ${res.path} trên GitHub!`);
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : "Lỗi đồng bộ GitHub.");
    } finally {
      setSyncing(false);
    }
  }

  async function handleDiagnoseAI() {
    if (!exam || !session) return;
    setDiagnosing(true);
    setDiagError("");
    try {
      const wrongItems = exam.questions
        .map((q, idx) => ({ q, a: attemptList[idx] }))
        .filter(({ a }) => a.is_correct === false)
        .map(({ q, a }) => ({
          id: q.id,
          topic: q.topic,
          difficulty_hint: q.difficulty_hint,
          question_text: q.question_text,
          options: q.options,
          chosen_answer: a.chosen_answer || "(Bỏ trống)",
          correct_answer: q.correct_answer || "",
          time_spent_sec: a.time_spent_sec,
          note: a.note
        }));

      const topicSummary = Object.entries(topicMap).map(([topic, v]) => ({
        topic,
        correct: v.correct,
        total: v.total
      }));

      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examTitle: exam.title, wrongItems, topicSummary })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      const updated: ExamSession = { ...session, ai_diagnosis: data.diagnosis };
      await db.sessions.put(updated);
      setSession(updated);
    } catch (err) {
      setDiagError(err instanceof Error ? err.message : "Không thể gọi Gemini chẩn đoán.");
    } finally {
      setDiagnosing(false);
    }
  }

  // SVG Donut math
  const r = 42;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - accuracyPct / 100);

  return (
    <div className="min-h-screen flex flex-col bg-paper">
      <AppNav />
      <main className="max-w-6xl w-full mx-auto px-3 sm:px-5 py-6 sm:py-8 space-y-6">
        {/* Top Action Header */}
        <div className="bg-surface border border-hairline rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-ink">{exam.title}</h1>
            <p className="font-mono text-xs text-muted mt-1">
              Nộp lúc: {new Date(session.submitted_at || session.started_at).toLocaleString("vi-VN")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleGithubCommit}
              disabled={syncing}
              className="px-4 py-2.5 rounded-lg bg-navy text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm hover:opacity-95"
            >
              {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Github className="w-4 h-4" />}
              Lưu kết quả lên GitHub
            </button>
            <button
              type="button"
              onClick={handleDiagnoseAI}
              disabled={diagnosing}
              className="px-4 py-2.5 rounded-lg bg-paper border border-hairline text-ink text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:bg-surface"
            >
              {diagnosing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-navy" />}
              Giải thích &amp; Chẩn đoán (Gemini)
            </button>
          </div>
        </div>

        {syncMsg && (
          <div className="p-3.5 rounded-xl bg-surface border border-navy/30 text-xs flex items-center justify-between gap-2">
            <span className="font-semibold text-navy">{syncMsg}</span>
            {session.github_commit_url && (
              <a
                href={session.github_commit_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-navy underline font-mono font-bold"
              >
                Xem commit <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}

        {/* Visual Score Overview: SVG Donut Ring + Topic Horizontal Bars */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Donut Ring & KPI */}
          <div className="lg:col-span-5 bg-surface border border-hairline rounded-xl p-5 flex items-center gap-5 shadow-sm">
            <div className="relative w-28 h-28 shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r={r} fill="none" stroke="#E2E0D8" strokeWidth="10" />
                <circle
                  cx="50"
                  cy="50"
                  r={r}
                  fill="none"
                  stroke={accuracyPct >= 80 ? "#15803D" : accuracyPct >= 60 ? "#1E3A5F" : "#D97706"}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-2xl font-bold text-ink tabular-nums">{accuracyPct}%</span>
                <span className="text-[10px] font-semibold text-muted">Chính xác</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 flex-1">
              <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-okgreen/20">
                <div className="text-[11px] text-muted">Câu đúng</div>
                <div className="font-mono text-xl font-bold text-okgreen tabular-nums">{correct}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-red-50/70 border border-errred/20">
                <div className="text-[11px] text-muted">Câu sai</div>
                <div className="font-mono text-xl font-bold text-errred tabular-nums">{wrong}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-paper border border-hairline">
                <div className="text-[11px] text-muted">Đã làm</div>
                <div className="font-mono text-base font-bold text-ink tabular-nums">
                  {answered}/{exam.questions.length}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amberflag/30">
                <div className="text-[11px] text-muted">Chưa chấm</div>
                <div className="font-mono text-base font-bold text-amberflag tabular-nums">{ungraded}</div>
              </div>
            </div>
          </div>

          {/* Right: Topic Accuracy Horizontal Bar Chart */}
          <div className="lg:col-span-7 bg-surface border border-hairline rounded-xl p-5 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink inline-flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-navy" />
                Tỷ lệ đúng theo chuyên đề (mục tiêu 80%)
              </h2>
              <Link href="/dashboard" className="text-xs font-semibold text-navy hover:underline">
                Dashboard dài hạn →
              </Link>
            </div>
            {topicRows.length === 0 ? (
              <div className="text-xs text-muted py-4">Chưa có câu nào có đáp án chuẩn để vẽ biểu đồ chuyên đề.</div>
            ) : (
              <div className="space-y-2.5">
                {topicRows.map((row) => (
                  <div key={row.topic} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink truncate pr-2">{row.topic}</span>
                      <span className="font-mono font-bold tabular-nums shrink-0 text-ink">
                        {row.correct}/{row.total} ({row.pct}%)
                      </span>
                    </div>
                    <div className="relative w-full h-2.5 rounded-full bg-paper overflow-hidden border border-hairline/70">
                      <div
                        className={`h-full rounded-full ${
                          row.pct >= 80 ? "bg-okgreen" : row.pct >= 60 ? "bg-navy" : "bg-errred"
                        }`}
                        style={{ width: `${Math.max(row.pct, 3)}%` }}
                      />
                      {/* 80% Benchmark Line */}
                      <div className="absolute top-0 bottom-0 left-[80%] w-0.5 bg-ink/40" title="Mục tiêu 80%" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Supplemental Answer Key Box */}
        {ungraded > 0 && (
          <div className="bg-surface border border-amberflag/60 rounded-xl p-4 space-y-2.5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-bold text-ink">
              <KeyRound className="w-4 h-4 text-amberflag" />
              Có {ungraded} câu chưa có đáp án chuẩn — dán đáp án để chấm lại ngay
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={bulkKey}
                onChange={(e) => setBulkKey(e.target.value)}
                placeholder="Dán dạng '1A 2B 3C...' hoặc 'ABCD...'"
                className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-paper border border-hairline font-mono text-xs"
              />
              <button
                type="button"
                onClick={regradeWithSupplementalKey}
                className="px-4 py-2 rounded-lg bg-amberflag text-white text-xs font-bold shrink-0"
              >
                Cập nhật &amp; Chấm lại
              </button>
            </div>
          </div>
        )}

        {/* Gemini Diagnosis Output */}
        {diagError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-errred text-xs">{diagError}</div>
        )}
        {session.ai_diagnosis && (
          <section className="bg-surface border border-navy/30 rounded-xl p-5 space-y-2 shadow-sm">
            <h2 className="text-base font-bold text-navy flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> Chẩn đoán điểm yếu &amp; Giải thích từ Gemini
            </h2>
            <div className="text-sm leading-relaxed text-ink whitespace-pre-wrap">{session.ai_diagnosis}</div>
          </section>
        )}

        {/* Filterable Per-Question Review Table */}
        <section className="bg-surface border border-hairline rounded-xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h2 className="text-sm font-bold text-ink">Chi tiết từng câu hỏi</h2>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: "all" as ReviewFilter, label: `Tất cả (${exam.questions.length})` },
                { id: "wrong" as ReviewFilter, label: `Câu sai (${wrong})` },
                { id: "flagged" as ReviewFilter, label: `Gắn cờ (${flaggedCount})` },
                { id: "ungraded" as ReviewFilter, label: `Chưa chấm (${ungraded})` }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReviewFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                    reviewFilter === tab.id
                      ? "bg-navy text-white border-navy"
                      : "bg-paper text-muted border-hairline hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-paper border-b border-hairline font-mono text-xs text-muted">
                  <th className="py-2.5 px-3">Câu</th>
                  <th className="py-2.5 px-3">Chuyên đề</th>
                  <th className="py-2.5 px-3">Bạn chọn</th>
                  <th className="py-2.5 px-3">Đáp án</th>
                  <th className="py-2.5 px-3">Thời gian</th>
                  <th className="py-2.5 px-3">Ghi chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filteredQuestions.map(({ q, idx, att }) => (
                  <tr key={q.id} className={att.is_correct === false ? "bg-red-50/35" : ""}>
                    <td className="py-2.5 px-3 font-mono font-bold whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        #{idx + 1}
                        {att.flag_status !== "none" && <Flag className="w-3 h-3 text-amberflag" />}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">{q.topic}</td>
                    <td className="py-2.5 px-3 font-mono font-bold">
                      <span className="inline-flex items-center gap-1">
                        {att.is_correct === true && <CheckCircle2 className="w-3.5 h-3.5 text-okgreen" />}
                        {att.is_correct === false && <XCircle className="w-3.5 h-3.5 text-errred" />}
                        {att.chosen_answer || "—"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-navy">{q.correct_answer || "Trống"}</td>
                    <td className="py-2.5 px-3 font-mono text-muted tabular-nums">{att.time_spent_sec}s</td>
                    <td className="py-2.5 px-3 text-muted max-w-xs truncate">{att.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
