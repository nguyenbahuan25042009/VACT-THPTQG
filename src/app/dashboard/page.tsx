"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { RefreshCw, TrendingUp, Flame, Target, Award, AlertTriangle, ArrowRight } from "lucide-react";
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

  // Chronological accuracy trend points across submitted sessions
  const trendPoints = useMemo(() => {
    const sorted = (sessions || [])
      .slice()
      .sort((a, b) => (a.submitted_at || a.started_at).localeCompare(b.submitted_at || b.started_at));
    return sorted
      .map((s, idx) => {
        let correct = 0;
        let graded = 0;
        Object.values(s.attempts).forEach((a) => {
          if (a.is_correct !== null) {
            graded += 1;
            if (a.is_correct) correct += 1;
          }
        });
        if (graded === 0) return null;
        return {
          id: s.id,
          label: `L${idx + 1}`,
          date: new Date(s.submitted_at || s.started_at).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }),
          pct: Math.round((correct / graded) * 100),
          title: s.exam_title
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [sessions]);

  const sortedThetas = useMemo(() => (thetas || []).slice().sort((a, b) => a.theta - b.theta), [thetas]);
  const avgScaled = useMemo(() => {
    if (sortedThetas.length === 0) return null;
    const sum = sortedThetas.reduce((acc, t) => acc + thetaToScaledScore(t.theta), 0);
    return Math.round(sum / sortedThetas.length);
  }, [sortedThetas]);

  const avgAccuracy = useMemo(() => {
    if (trendPoints.length === 0) return null;
    return Math.round(trendPoints.reduce((acc, p) => acc + p.pct, 0) / trendPoints.length);
  }, [trendPoints]);

  const weakestTopic = sortedThetas[0] || null;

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
    if (count === 0) return "bg-paper text-muted/60";
    if (count === 1) return "bg-amber-100 text-amber-900 font-bold";
    if (count <= 3) return "bg-orange-200 text-orange-950 font-bold";
    return "bg-red-200 text-errred font-bold";
  }

  function masteryBadge(theta: number) {
    if (theta < -0.3) return { label: "Cần vá gấp", cls: "bg-red-50 text-errred border-errred/30" };
    if (theta < 0.5) return { label: "Đang lên", cls: "bg-amber-50 text-amberflag border-amberflag/40" };
    return { label: "Vững chắc", cls: "bg-emerald-50 text-okgreen border-okgreen/30" };
  }

  // SVG Line Chart coordinates (viewBox 560 x 180)
  const chartW = 560;
  const chartH = 180;
  const padX = 36;
  const padY = 20;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const svgPoints = trendPoints.map((pt, i) => {
    const x = trendPoints.length === 1 ? padX + innerW / 2 : padX + (i / (trendPoints.length - 1)) * innerW;
    const y = padY + innerH - (pt.pct / 100) * innerH;
    return { ...pt, x, y };
  });
  const polylineStr = svgPoints.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="min-h-screen flex flex-col bg-paper">
      <AppNav />
      <main className="max-w-6xl w-full mx-auto px-3 sm:px-5 py-6 sm:py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-hairline">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-ink">Dashboard Năng Lực &amp; Tiến Độ</h1>
            <p className="text-xs sm:text-sm text-muted mt-1">
              Theo dõi xu hướng độ chính xác, năng lực Bayesian/Elo (`theta`) theo chuyên đề và bản đồ nhiệt câu sai lặp lại.
            </p>
          </div>
          <button
            type="button"
            onClick={syncFromGithub}
            disabled={loadingGh}
            className="px-4 py-2 rounded-lg bg-surface border border-hairline text-xs sm:text-sm font-semibold text-ink inline-flex items-center gap-2 hover:bg-paper shadow-sm shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loadingGh ? "animate-spin" : ""}`} />
            Kiểm tra `/results/*.json` trên GitHub
          </button>
        </div>

        {ghCount !== null && (
          <div className="text-xs font-mono text-navy bg-surface border border-navy/30 rounded-xl px-4 py-2.5">
            Đã phát hiện <strong>{ghCount}</strong> phiên kết quả lưu trên thư mục <code>/results</code> của repo GitHub.
          </div>
        )}

        {/* 4 Summary KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-surface border border-hairline rounded-xl p-4 shadow-sm">
            <div className="text-xs text-muted flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-navy" /> Lượt đã chấm
            </div>
            <div className="font-mono text-2xl font-bold text-ink mt-1 tabular-nums">{trendPoints.length}</div>
          </div>
          <div className="bg-surface border border-hairline rounded-xl p-4 shadow-sm">
            <div className="text-xs text-muted flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-okgreen" /> Chính xác TB
            </div>
            <div className="font-mono text-2xl font-bold text-okgreen mt-1 tabular-nums">
              {avgAccuracy !== null ? `${avgAccuracy}%` : "—"}
            </div>
          </div>
          <div className="bg-surface border border-hairline rounded-xl p-4 shadow-sm">
            <div className="text-xs text-muted flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-navy" /> Điểm năng lực TB
            </div>
            <div className="font-mono text-2xl font-bold text-navy mt-1 tabular-nums">
              {avgScaled !== null ? `${avgScaled}/1000` : "—"}
            </div>
          </div>
          <div className="bg-surface border border-hairline rounded-xl p-4 shadow-sm">
            <div className="text-xs text-muted flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-errred" /> Chuyên đề yếu nhất
            </div>
            <div className="text-sm font-bold text-errred mt-1.5 truncate">
              {weakestTopic ? weakestTopic.topic : "Chưa có"}
            </div>
          </div>
        </section>

        {/* Inline SVG Accuracy Trend Chart */}
        <section className="bg-surface border border-hairline rounded-xl p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-ink flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-navy" />
              Biểu đồ xu hướng % đúng qua các lượt làm bài
            </h2>
            <span className="font-mono text-[11px] text-muted">Đường nét đứt = Mục tiêu 80%</span>
          </div>

          {svgPoints.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted space-y-2">
              <p>Chưa có lượt nộp bài nào có đáp án chuẩn để vẽ đường xu hướng.</p>
              <Link href="/" className="inline-flex items-center gap-1 text-xs font-bold text-navy underline">
                Mở ngân hàng đề để làm lượt đầu tiên <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full min-w-[360px] h-48">
                {/* Horizontal gridlines */}
                {[0, 25, 50, 75, 80, 100].map((v) => {
                  const y = padY + innerH - (v / 100) * innerH;
                  const isTarget = v === 80;
                  return (
                    <g key={v}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={chartW - padX}
                        y2={y}
                        stroke={isTarget ? "#15803D" : "#E2E0D8"}
                        strokeWidth={isTarget ? 1.5 : 1}
                        strokeDasharray={isTarget ? "4 4" : undefined}
                      />
                      {v !== 80 && (
                        <text x={padX - 8} y={y + 3} textAnchor="end" fontSize="10" fill="#71717A" fontFamily="monospace">
                          {v}%
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Trend Line */}
                {svgPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#1E3A5F"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={polylineStr}
                  />
                )}

                {/* Data Points & Labels */}
                {svgPoints.map((p) => (
                  <g key={p.id}>
                    <circle cx={p.x} cy={p.y} r="5" fill="#FFFFFF" stroke="#1E3A5F" strokeWidth="2.5" />
                    <text
                      x={p.x}
                      y={p.y - 10}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#18181B"
                      fontFamily="monospace"
                    >
                      {p.pct}%
                    </text>
                    <text
                      x={p.x}
                      y={chartH - 4}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill="#71717A"
                      fontFamily="monospace"
                    >
                      {p.date}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}
        </section>

        {/* Bayesian / Elo Theta Mastery by Topic */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-ink">
              Năng lực theo chuyên đề (`theta` Bayesian/Elo — xếp từ yếu đến mạnh)
            </h2>
          </div>

          {sortedThetas.length === 0 ? (
            <div className="bg-surface border border-hairline rounded-xl p-6 text-sm text-muted">
              Chưa có dữ liệu chấm điểm. Hãy hoàn thành 1 lượt làm bài (có đáp án) để hệ thống tính chỉ số `theta`.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sortedThetas.map((t) => {
                const acc = t.attempts_count > 0 ? Math.round((t.correct_count / t.attempts_count) * 100) : 0;
                const scaled = thetaToScaledScore(t.theta);
                const barPct = Math.max(8, Math.min(100, Math.round(((scaled - 200) / 800) * 100)));
                const badge = masteryBadge(t.theta);
                return (
                  <div key={t.topic} className="bg-surface border border-hairline rounded-xl p-4 space-y-3 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="font-bold text-sm text-ink truncate">{t.topic}</div>
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-sm font-bold text-navy tabular-nums">{scaled}/1000</div>
                        <div className="font-mono text-[11px] text-muted tabular-nums">
                          θ = {t.theta >= 0 ? `+${t.theta.toFixed(2)}` : t.theta.toFixed(2)}
                        </div>
                      </div>
                    </div>

                    <div className="relative w-full h-2.5 rounded-full bg-paper overflow-hidden border border-hairline">
                      <div
                        className={`h-full rounded-full ${
                          t.theta >= 0.5 ? "bg-okgreen" : t.theta >= -0.3 ? "bg-navy" : "bg-errred"
                        }`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs font-mono text-muted">
                      <span>
                        Đúng: <strong className="text-ink">{t.correct_count}/{t.attempts_count}</strong> ({acc}%)
                      </span>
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold text-ink flex items-center gap-2">
              <Flame className="w-5 h-5 text-errred" />
              Heatmap câu sai lặp lại (Chuyên đề × Độ khó)
            </h2>
            <div className="flex items-center gap-2 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-amber-100 border border-hairline inline-block" /> 1 lỗi
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-orange-200 border border-hairline inline-block" /> 2–3 lỗi
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-red-200 border border-hairline inline-block" /> 4+ lỗi
              </span>
            </div>
          </div>

          {heatRows.length === 0 ? (
            <div className="bg-surface border border-hairline rounded-xl p-6 text-sm text-muted">
              Chưa ghi nhận câu sai nào.
            </div>
          ) : (
            <div className="bg-surface border border-hairline rounded-xl overflow-x-auto shadow-sm">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-paper border-b border-hairline font-mono text-xs text-muted">
                    <th className="py-3 px-4">Chuyên đề</th>
                    <th className="py-3 px-4 text-center">Sai câu Dễ (báo động)</th>
                    <th className="py-3 px-4 text-center">Sai Trung bình</th>
                    <th className="py-3 px-4 text-center">Sai câu Khó</th>
                    <th className="py-3 px-4 text-right">Tổng sai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {heatRows.map(([topic, counts]) => (
                    <tr key={topic}>
                      <td className="py-3 px-4 font-semibold text-ink">{topic}</td>
                      <td className={`py-3 px-4 text-center font-mono ${heatCellClass(counts.easy)}`}>
                        {counts.easy}
                      </td>
                      <td className={`py-3 px-4 text-center font-mono ${heatCellClass(counts.medium)}`}>
                        {counts.medium}
                      </td>
                      <td className={`py-3 px-4 text-center font-mono ${heatCellClass(counts.hard)}`}>
                        {counts.hard}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-errred">{counts.totalWrong}</td>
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
