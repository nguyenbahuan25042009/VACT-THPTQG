"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle, Github, Sparkles, Loader2, KeyRound, ExternalLink } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { db } from "@/lib/db";
import { commitResultToGithub } from "@/lib/github";
import { updateTopicTheta } from "@/lib/rating";
import type { AnswerLetter, AttemptResult, Exam, ExamSession } from "@/lib/types";

export default function ResultPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const [session, setSession] = useState<ExamSession | null>(null);
  const [exam, setExam] = useState<Exam | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagError, setDiagError] = useState("");
  const [bulkKey, setBulkKey] = useState("");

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
      <div className="min-h-screen flex flex-col">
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
  const answered = attemptList.filter((a) => Boolean(a.chosen_answer)).length;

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
    const byTopic: Record<string, Array<{ question: typeof nextQuestions[number]; attempt: AttemptResult }>> = {};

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

  return (
    <div className="min-h-screen flex flex-col">
      <AppNav />
      <main className="max-w-6xl w-full mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-hairline">
          <div>
            <h1 className="text-2xl font-bold text-ink">{exam.title}</h1>
            <p className="font-mono text-xs text-muted mt-1">
              Nộp lúc: {new Date(session.submitted_at || session.started_at).toLocaleString("vi-VN")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleGithubCommit}
              disabled={syncing}
              className="px-4 py-2.5 rounded-md bg-navy text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Github className="w-4 h-4" />}
              Lưu kết quả lên GitHub
            </button>
            <button
              type="button"
              onClick={handleDiagnoseAI}
              disabled={diagnosing}
              className="px-4 py-2.5 rounded-md bg-surface border border-hairline text-ink text-sm font-semibold inline-flex items-center gap-2 hover:bg-paper"
            >
              {diagnosing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-navy" />}
              Giải thích &amp; Chẩn đoán (Gemini)
            </button>
          </div>
        </div>

        {syncMsg && (
          <div className="p-3 rounded-md bg-surface border border-hairline text-xs flex items-center justify-between gap-2">
            <span className="font-semibold text-navy">{syncMsg}</span>
            {session.github_commit_url && (
              <a
                href={session.github_commit_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-navy underline font-mono"
              >
                Xem commit <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-surface border border-hairline rounded-lg p-4">
            <div className="text-xs text-muted">Câu đúng</div>
            <div className="font-mono text-2xl font-bold text-okgreen mt-1">{correct}</div>
          </div>
          <div className="bg-surface border border-hairline rounded-lg p-4">
            <div className="text-xs text-muted">Câu sai</div>
            <div className="font-mono text-2xl font-bold text-errred mt-1">{wrong}</div>
          </div>
          <div className="bg-surface border border-hairline rounded-lg p-4">
            <div className="text-xs text-muted">Chưa có đáp án gốc</div>
            <div className="font-mono text-2xl font-bold text-amberflag mt-1">{ungraded}</div>
          </div>
          <div className="bg-surface border border-hairline rounded-lg p-4">
            <div className="text-xs text-muted">Tỷ lệ chính xác</div>
            <div className="font-mono text-2xl font-bold text-navy mt-1">
              {correct + wrong > 0 ? Math.round((correct / (correct + wrong)) * 100) : 0}%
            </div>
          </div>
        </div>

        {/* Supplemental Answer Key Box (for PDFs without answers) */}
        {ungraded > 0 && (
          <div className="bg-surface border border-amberflag/60 rounded-lg p-4 space-y-2.5">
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
                className="flex-1 min-w-0 px-3 py-2 rounded-md bg-paper border border-hairline font-mono text-xs"
              />
              <button
                type="button"
                onClick={regradeWithSupplementalKey}
                className="px-4 py-2 rounded-md bg-amberflag text-white text-xs font-semibold shrink-0"
              >
                Cập nhật &amp; Chấm lại
              </button>
            </div>
          </div>
        )}

        {/* Gemini Diagnosis Output */}
        {diagError && (
          <div className="p-3 rounded-md bg-red-50 border border-red-200 text-errred text-xs">{diagError}</div>
        )}
        {session.ai_diagnosis && (
          <section className="bg-surface border border-hairline rounded-lg p-5 space-y-2">
            <h2 className="text-base font-bold text-navy flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> Chẩn đoán điểm yếu &amp; Giải thích từ Gemini
            </h2>
            <div className="text-sm leading-relaxed text-ink whitespace-pre-wrap">{session.ai_diagnosis}</div>
          </section>
        )}

        {/* Per-Question Review Table */}
        <section className="bg-surface border border-hairline rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-hairline flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">Chi tiết từng câu hỏi</h2>
            <Link href="/dashboard" className="text-xs font-semibold text-navy underline">
              Xem Dashboard năng lực (theta) →
            </Link>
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
                {exam.questions.map((q, idx) => {
                  const att = attemptList[idx];
                  return (
                    <tr key={q.id}>
                      <td className="py-2.5 px-3 font-mono font-bold whitespace-nowrap">#{idx + 1}</td>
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
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
