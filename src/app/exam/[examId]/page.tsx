"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { db } from "@/lib/db";
import { updateTopicTheta } from "@/lib/rating";
import { TopTimerBar } from "@/components/exam/TopTimerBar";
import { QuestionGrid } from "@/components/exam/QuestionGrid";
import { PassagePane } from "@/components/exam/PassagePane";
import { AnswerControlPane } from "@/components/exam/AnswerControlPane";
import {
  HIGHLIGHT_PALETTE,
  type AnswerLetter,
  type AttemptResult,
  type Exam,
  type ExamSession,
  type FlagStatus,
  type HighlightSpan
} from "@/lib/types";

function makeEmptyAttempt(questionId: string, dateIso: string): AttemptResult {
  return {
    date: dateIso.slice(0, 10),
    question_id: questionId,
    chosen_answer: "",
    is_correct: null,
    time_spent_sec: 0,
    flag_status: "none",
    note: "",
    highlights: []
  };
}

export default function ExamRunnerPage({ params }: { params: Promise<{ examId: string }> }) {
  const { examId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const resumeSessionId = searchParams.get("session");

  const [exam, setExam] = useState<Exam | null>(null);
  const [session, setSession] = useState<ExamSession | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeColor, setActiveColor] = useState<string>(HIGHLIGHT_PALETTE[0].hex);
  const [mobileGridOpen, setMobileGridOpen] = useState(false);

  const sessionRef = useRef<ExamSession | null>(null);
  sessionRef.current = session;

  // Load exam + resume or create IndexedDB session
  useEffect(() => {
    let active = true;
    async function boot() {
      const ex = await db.exams.get(decodeURIComponent(examId));
      if (!ex || !active) return;
      setExam(ex);

      let sess: ExamSession | undefined;
      if (resumeSessionId) {
        sess = await db.sessions.get(resumeSessionId);
      }
      if (!sess) {
        const nowIso = new Date().toISOString();
        const attempts: Record<string, AttemptResult> = {};
        ex.questions.forEach((q) => {
          attempts[q.id] = makeEmptyAttempt(q.id, nowIso);
        });
        sess = {
          id: `sess-${Date.now()}`,
          exam_id: ex.id,
          exam_title: ex.title,
          started_at: nowIso,
          remaining_sec: (ex.duration_min || 150) * 60,
          status: "in_progress",
          attempts,
          passage_highlights: {}
        };
        await db.sessions.put(sess);
      }
      if (active) setSession(sess);
    }
    boot();
    return () => {
      active = false;
    };
  }, [examId, resumeSessionId]);

  // 1-second timer + per-question time_spent_sec tracker, persisted to IndexedDB every 5s
  const tickCountRef = useRef(0);
  useEffect(() => {
    if (!exam || !session || session.status !== "in_progress") return;
    const currentQ = exam.questions[currentIndex];
    const timer = setInterval(() => {
      setSession((prev) => {
        if (!prev || prev.status !== "in_progress") return prev;
        const qid = currentQ?.id;
        const curAtt = qid ? prev.attempts[qid] || makeEmptyAttempt(qid, prev.started_at) : null;
        const nextAttempts = curAtt && qid
          ? { ...prev.attempts, [qid]: { ...curAtt, time_spent_sec: curAtt.time_spent_sec + 1 } }
          : prev.attempts;
        const next: ExamSession = {
          ...prev,
          remaining_sec: Math.max(0, prev.remaining_sec - 1),
          attempts: nextAttempts
        };
        tickCountRef.current += 1;
        if (tickCountRef.current % 5 === 0) {
          db.sessions.put(next).catch(() => {});
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [exam, session?.id, session?.status, currentIndex]);

  function persistSession(next: ExamSession) {
    setSession(next);
    db.sessions.put(next).catch(() => {});
  }

  const currentQuestion = exam?.questions[currentIndex];
  const currentPassage = useMemo(() => {
    if (!exam || !currentQuestion?.passage_id) return null;
    return exam.passages.find((p) => p.passage_id === currentQuestion.passage_id) || null;
  }, [exam, currentQuestion]);

  const clusterQuestionNumbers = useMemo(() => {
    if (!exam || !currentQuestion?.passage_id) return [];
    const nums: number[] = [];
    exam.questions.forEach((q, idx) => {
      if (q.passage_id === currentQuestion.passage_id) nums.push(idx + 1);
    });
    return nums;
  }, [exam, currentQuestion]);

  if (!exam || !session || !currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted font-mono">
        Đang mở đề thi từ IndexedDB...
      </div>
    );
  }

  const currentAttempt = session.attempts[currentQuestion.id] || makeEmptyAttempt(currentQuestion.id, session.started_at);
  const answeredCount = Object.values(session.attempts).filter((a) => Boolean(a.chosen_answer)).length;
  const passageHighlights = currentPassage ? session.passage_highlights[currentPassage.passage_id] || [] : [];

  function updateAttempt(patch: Partial<AttemptResult>) {
    if (!session || !currentQuestion) return;
    const next: ExamSession = {
      ...session,
      attempts: {
        ...session.attempts,
        [currentQuestion.id]: { ...currentAttempt, ...patch }
      }
    };
    persistSession(next);
  }

  function handleSelectAnswer(letter: AnswerLetter) {
    updateAttempt({ chosen_answer: letter });
  }

  function handleAddHighlight(span: HighlightSpan) {
    if (!session || !currentPassage || !currentQuestion) return;
    const pid = currentPassage.passage_id;
    const nextSpans = [...(session.passage_highlights[pid] || []), span];
    // Sync highlights into all attempts belonging to this passage cluster as well
    const nextAttempts = { ...session.attempts };
    exam?.questions.forEach((q) => {
      if (q.passage_id === pid) {
        const base = nextAttempts[q.id] || makeEmptyAttempt(q.id, session.started_at);
        nextAttempts[q.id] = { ...base, highlights: nextSpans };
      }
    });
    persistSession({
      ...session,
      attempts: nextAttempts,
      passage_highlights: { ...session.passage_highlights, [pid]: nextSpans }
    });
  }

  function handleRemoveHighlight(spanIdx: number) {
    if (!session || !currentPassage) return;
    const pid = currentPassage.passage_id;
    const nextSpans = (session.passage_highlights[pid] || []).filter((_, i) => i !== spanIdx);
    persistSession({
      ...session,
      passage_highlights: { ...session.passage_highlights, [pid]: nextSpans }
    });
  }

  function handleClearHighlights() {
    if (!session || !currentPassage) return;
    const pid = currentPassage.passage_id;
    persistSession({
      ...session,
      passage_highlights: { ...session.passage_highlights, [pid]: [] }
    });
  }

  async function handleSubmit() {
    if (!exam || !session) return;
    if (!confirm(`Bạn đã làm ${answeredCount}/${exam.questions.length} câu. Xác nhận nộp bài và chấm điểm?`)) return;

    const nowIso = new Date().toISOString();
    const gradedAttempts: Record<string, AttemptResult> = {};
    const byTopic: Record<string, Array<{ question: typeof exam.questions[number]; attempt: AttemptResult }>> = {};

    for (const q of exam.questions) {
      const raw = session.attempts[q.id] || makeEmptyAttempt(q.id, nowIso);
      const hasKey = Boolean(q.correct_answer);
      const isCorrect = hasKey
        ? raw.chosen_answer !== "" && raw.chosen_answer === q.correct_answer
        : null;
      const pid = q.passage_id;
      const hl = pid ? session.passage_highlights[pid] || raw.highlights : raw.highlights;
      const graded: AttemptResult = {
        ...raw,
        date: nowIso.slice(0, 10),
        is_correct: isCorrect,
        highlights: hl
      };
      gradedAttempts[q.id] = graded;
      if (!byTopic[q.topic]) byTopic[q.topic] = [];
      byTopic[q.topic].push({ question: q, attempt: graded });
    }

    const finished: ExamSession = {
      ...session,
      submitted_at: nowIso,
      status: "submitted",
      attempts: gradedAttempts
    };
    await db.sessions.put(finished);

    // Update IRT-inspired Bayesian/Elo theta per topic
    for (const [topic, items] of Object.entries(byTopic)) {
      const existing = await db.thetas.get(topic);
      const updated = updateTopicTheta(existing, topic, items, nowIso);
      await db.thetas.put(updated);
    }

    router.push(`/result/${encodeURIComponent(finished.id)}`);
  }

  return (
    <div className="min-h-screen flex flex-col bg-paper">
      <TopTimerBar
        examTitle={exam.title}
        remainingSec={session.remaining_sec}
        answeredCount={answeredCount}
        totalCount={exam.questions.length}
        onToggleMobileGrid={() => setMobileGridOpen(true)}
        onSubmit={handleSubmit}
      />
      <div className="flex-1 flex flex-col lg:flex-row">
        <QuestionGrid
          questions={exam.questions}
          attempts={session.attempts}
          currentIndex={currentIndex}
          onSelect={setCurrentIndex}
          mobileOpen={mobileGridOpen}
          onCloseMobile={() => setMobileGridOpen(false)}
        />
        <PassagePane
          question={currentQuestion}
          questionNumber={currentIndex + 1}
          totalQuestions={exam.questions.length}
          passage={currentPassage}
          clusterQuestionNumbers={clusterQuestionNumbers}
          highlights={passageHighlights}
          activeColor={activeColor}
          onAddHighlight={handleAddHighlight}
          onRemoveHighlight={handleRemoveHighlight}
          onClearHighlights={handleClearHighlights}
          onPrev={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          onNext={() => setCurrentIndex((i) => Math.min(exam.questions.length - 1, i + 1))}
        />
        <AnswerControlPane
          attempt={currentAttempt}
          activeColor={activeColor}
          onSelectAnswer={handleSelectAnswer}
          onSelectColor={setActiveColor}
          onChangeFlag={(flag_status: FlagStatus) => updateAttempt({ flag_status })}
          onChangeNote={(note: string) => updateAttempt({ note })}
        />
      </div>
    </div>
  );
}
