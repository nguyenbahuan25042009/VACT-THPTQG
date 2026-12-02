export type AnswerLetter = "A" | "B" | "C" | "D";

export type DifficultyHint = "easy" | "medium" | "hard";

export type FlagStatus = "none" | "review" | "unsure" | "hard";

export interface HighlightSpan {
  start: number;
  end: number;
  color: string;
}

/**
 * Exact Question schema requested by user
 */
export interface Question {
  id: string;
  part: string;
  passage_id: string | null;
  question_text: string;
  options: [string, string, string, string];
  image_url?: string;
  correct_answer?: AnswerLetter | "";
  topic: string;
  difficulty_hint: DifficultyHint;
}

export interface Passage {
  passage_id: string;
  title?: string;
  content: string;
  image_url?: string;
}

export interface Exam {
  id: string;
  title: string;
  exam_type: "VACT" | "THPTQG" | "IELTS" | "OTHER";
  duration_min: number;
  created_at: string;
  passages: Passage[];
  questions: Question[];
}

/**
 * Exact 1-attempt result schema requested by user
 */
export interface AttemptResult {
  date: string;
  question_id: string;
  chosen_answer: AnswerLetter | "";
  is_correct: boolean | null;
  time_spent_sec: number;
  flag_status: FlagStatus;
  note: string;
  highlights: HighlightSpan[];
}

export interface ExamSession {
  id: string;
  exam_id: string;
  exam_title: string;
  started_at: string;
  submitted_at?: string;
  remaining_sec: number;
  status: "in_progress" | "submitted";
  attempts: Record<string, AttemptResult>;
  passage_highlights: Record<string, HighlightSpan[]>;
  ai_diagnosis?: string;
  synced_to_github?: boolean;
  github_commit_url?: string;
}

export interface TopicTheta {
  topic: string;
  theta: number;
  attempts_count: number;
  correct_count: number;
  updated_at: string;
  history: Array<{ date: string; theta: number; accuracy: number }>;
}

export const HIGHLIGHT_PALETTE = [
  { name: "Vàng chính", hex: "#FEF08A" },
  { name: "Xanh lá", hex: "#BBF7D0" },
  { name: "Xanh dương", hex: "#BAE6FD" },
  { name: "Hồng nhấn", hex: "#FBCFE8" },
  { name: "Cam đào", hex: "#FED7AA" },
  { name: "Tím nhạt", hex: "#E9D5FF" },
  { name: "Xám ghi chú", hex: "#E5E7EB" },
  { name: "Đỏ bẫy", hex: "#FECACA" }
] as const;
