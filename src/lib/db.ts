import Dexie, { type Table } from "dexie";
import type { Exam, ExamSession, TopicTheta } from "./types";

export class VactDatabase extends Dexie {
  exams!: Table<Exam, string>;
  sessions!: Table<ExamSession, string>;
  thetas!: Table<TopicTheta, string>;

  constructor() {
    super("VactThptqgStudioDB");
    this.version(1).stores({
      exams: "id, exam_type, created_at",
      sessions: "id, exam_id, status, started_at, submitted_at",
      thetas: "topic, updated_at"
    });
  }
}

export const db = new VactDatabase();
