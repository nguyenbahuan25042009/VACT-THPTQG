import type { AttemptResult, DifficultyHint, Question, TopicTheta } from "./types";

const DIFFICULTY_B: Record<DifficultyHint, number> = {
  easy: -0.9,
  medium: 0.0,
  hard: 0.9
};

export function expectedProbability(theta: number, difficulty: DifficultyHint): number {
  const b = DIFFICULTY_B[difficulty] ?? 0;
  return 1 / (1 + Math.exp(-(theta - b)));
}

/**
 * Bayesian/Elo single-learner skill update:
 * - Correct on a hard item yields a larger +delta than on an easy item.
 * - Incorrect on an easy item yields a larger -delta than on a hard item.
 * - Step size K gently decays as total topic attempts grow (Bayesian precision).
 */
export function updateTopicTheta(
  current: TopicTheta | undefined,
  topic: string,
  items: Array<{ question: Question; attempt: AttemptResult }>,
  dateIso: string
): TopicTheta {
  let theta = current?.theta ?? 0;
  let attemptsCount = current?.attempts_count ?? 0;
  let correctCount = current?.correct_count ?? 0;

  let batchTotal = 0;
  let batchCorrect = 0;

  for (const { question, attempt } of items) {
    if (attempt.is_correct === null) continue;
    const p = expectedProbability(theta, question.difficulty_hint || "medium");
    const actual = attempt.is_correct ? 1 : 0;
    const k = Math.max(0.18, 0.42 / Math.sqrt(1 + attemptsCount * 0.08));
    theta = Number((theta + k * (actual - p)).toFixed(3));
    attemptsCount += 1;
    correctCount += actual;
    batchTotal += 1;
    batchCorrect += actual;
  }

  const accuracy = batchTotal > 0 ? Math.round((batchCorrect / batchTotal) * 100) : 0;
  const history = [...(current?.history ?? [])];
  if (batchTotal > 0) {
    history.push({ date: dateIso.slice(0, 10), theta, accuracy });
  }

  return {
    topic,
    theta,
    attempts_count: attemptsCount,
    correct_count: correctCount,
    updated_at: dateIso,
    history: history.slice(-30)
  };
}

export function thetaToScaledScore(theta: number): number {
  // Maps theta in [-2.5, +2.5] roughly onto [200, 1000] intuitive mastery scale
  const clamped = Math.max(-2.5, Math.min(2.5, theta));
  return Math.round(600 + clamped * 160);
}
