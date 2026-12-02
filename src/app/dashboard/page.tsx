"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { RefreshCw, TrendingUp, Flame } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { db } from "@/lib/db";
import { fetchGithubResultHistory } from "@/lib/github";
import { thetaToScaledScore } from "@/lib/rating";

export default function DashboardPage() {
  const thetas = useLiveQuery(() => db.thetas.toArray(), []);
  const sessions = useLiveQuery(() => db.sessions.where("status").equals("submitted").toArray(), []);
  const exams = useLiveQuery(() => db.exams.toArray(), []);
  const [ghCount, setGhCount] = useState<number | null>(null);
  const [loadingGh, setLoadingGh] = useState(false);

  async function syncFromGithub() {
    setLoadingGh(true);
    try {
      const days = await fetchGithubResultHistory();
      setGhCount(days.reduce((acc, d) => acc + d.sessions.length, 0));
    } finally {
      setLoadingGh(false);
    }
  }

  // Build mistake heatmap: topic x difficulty_hint
  const examMap = new Map((exams || []).map((e) => [e.id, e]));
  const heatmap: Record<string, { easy: number; medium: number; hard: number; totalWrong: number }> = {};

  (sessions || []).forEach((s) => {
    const ex = examMap.get(s.exam_id);
    if (!ex) return;
    ex.questions.forEach((q) => {
      const a = s.attempts[q.id];
      if (a && a.is_correct === false) {
        if (!heatmap[q.topic]) heatmap[q.topic] = { easy: 0, medium: 0, hard: 0, totalWrong: 0 };
        const diff = q.difficulty_hint || "medium";
        heatmap[q.topic][diff] += 1;
        heatmap[q.topic].totalWrong += 1;
      }
    });
  });

  const heatRows = Object.entries(heatmap).sort((a, b) => b[1].totalWrong - a[1].totalWrong);

  function heatCellClass(count: number) {
    if (count === 0) return "bg-paper text-muted";
    if (count === 1) return "bg-amber-100 text-amber-900 font-bold";
    if (count <= 3) return "bg-orange-200 text-orange-950 font-bold";
    return "bg-red-200 text-errred font-bold";
  }

  return (
    <div className="min-h-screen flex flex-col">
      <AppNav />
      <main className="max-w-6xl w-full mx-auto px-4 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-hairline">
          <div>
            <h1 className="text-2xl font-bold text-ink">Dashboard Năng Lực &amp; Chẩn Đoán</h1>
            <p className="text-sm text-muted mt-1">
              Theo dõi chỉ số năng lực Bayesian/Elo (`theta`) theo từng chuyên đề và heatmap các dạng câu sai lặp lại qua nhiều đợt làm bài.
            </p>
          </div>
          <button
            type="button"
            onClick={syncFromGithub}
            disabled={loadingGh}
            className="px-4 py-2 rounded-md bg-surface border border-hairline text-xs sm:text-sm font-semibold text-ink inline-flex items-center gap-2 hover:bg-paper"
          >
            <RefreshCw className={`w-4 h-4 ${loadingGh ? "animate-spin" : ""}`} />
            Kiểm tra `/results/*.json` trên GitHub
          </button>
        </div>

        {ghCount !== null && (
          <div className="text-xs font-mono text-navy bg-surface border border-hairline rounded-md px-3 py-2">
            Đã phát hiện <strong>{ghCount}</strong> phiên kết quả lưu trên thư mục <code>/results</code> của repo GitHub.
          </div>
        )}

        {/* Bayesian / Elo Theta Mastery by Topic */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-ink flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-navy" />
            Chỉ số năng lực (`theta` Bayesian/Elo) theo từng chuyên đề
          </h2>
          {!thetas || thetas.length === 0 ? (
            <div className="bg-surface border border-hairline rounded-lg p-6 text-sm text-muted">
              Chưa có dữ liệu chấm điểm. Hãy hoàn thành 1 lượt làm bài (có đáp án) để hệ thống tính chỉ số `theta`.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {thetas
                .slice()
                .sort((a, b) => a.theta - b.theta)
                .map((t) => {
                  const acc = t.attempts_count > 0 ? Math.round((t.correct_count / t.attempts_count) * 100) : 0;
                  const scaled = thetaToScaledScore(t.theta);
                  const barPct = Math.max(8, Math.min(100, Math.round(((scaled - 200) / 800) * 100)));
                  return (
                    <div key={t.topic} className="bg-surface border border-hairline rounded-lg p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-sm text-ink">{t.topic}</div>
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-paper border border-hairline text-navy">
                          θ = {t.theta >= 0 ? `+${t.theta.toFixed(2)}` : t.theta.toFixed(2)} ({scaled}/1000)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded bg-paper overflow-hidden border border-hairline">
                        <div className="h-full bg-navy" style={{ width: `${barPct}%` }} />
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono text-muted">
                        <span>Đúng: {t.correct_count}/{t.attempts_count} ({acc}%)</span>
                        <span>{t.history.length} đợt ghi nhận</span>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </section>

        {/* Repeated Mistake Heatmap */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-ink flex items-center gap-2">
            <Flame className="w-5 h-5 text-errred" />
            Heatmap dạng câu sai lặp lại (Chuyên đề × Độ khó)
          </h2>
          {heatRows.length === 0 ? (
            <div className="bg-surface border border-hairline rounded-lg p-6 text-sm text-muted">
              Chưa ghi nhận câu sai nào.
            </div>
          ) : (
            <div className="bg-surface border border-hairline rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-paper border-b border-hairline font-mono text-xs text-muted">
                    <th className="py-2.5 px-4">Chuyên đề</th>
                    <th className="py-2.5 px-4 text-center">Sai câu Dễ (báo động)</th>
                    <th className="py-2.5 px-4 text-center">Sai Trung bình</th>
                    <th className="py-2.5 px-4 text-center">Sai câu Khó</th>
                    <th className="py-2.5 px-4 text-right">Tổng sai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {heatRows.map(([topic, counts]) => (
                    <tr key={topic}>
                      <td className="py-2.5 px-4 font-semibold text-ink">{topic}</td>
                      <td className={`py-2.5 px-4 text-center font-mono ${heatCellClass(counts.easy)}`}>{counts.easy}</td>
                      <td className={`py-2.5 px-4 text-center font-mono ${heatCellClass(counts.medium)}`}>{counts.medium}</td>
                      <td className={`py-2.5 px-4 text-center font-mono ${heatCellClass(counts.hard)}`}>{counts.hard}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-errred">{counts.totalWrong}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
