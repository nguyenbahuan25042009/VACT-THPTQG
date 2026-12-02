import type { AttemptResult, ExamSession } from "./types";

export const DEFAULT_GITHUB_REPO = "nguyenbahuan25042009/VACT-THPTQG";
export const DEFAULT_GITHUB_BRANCH = "main";

const PAT_STORAGE_KEY = "vact_studio_github_pat";
const REPO_STORAGE_KEY = "vact_studio_github_repo";

export function getSavedGithubPat(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(PAT_STORAGE_KEY) || "";
}

export function saveGithubPat(pat: string): void {
  if (typeof window === "undefined") return;
  const trimmed = pat.trim();
  if (trimmed) {
    window.localStorage.setItem(PAT_STORAGE_KEY, trimmed);
  } else {
    window.localStorage.removeItem(PAT_STORAGE_KEY);
  }
}

export function getSavedGithubRepo(): string {
  if (typeof window === "undefined") return DEFAULT_GITHUB_REPO;
  return window.localStorage.getItem(REPO_STORAGE_KEY) || DEFAULT_GITHUB_REPO;
}

export function saveGithubRepo(repo: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(REPO_STORAGE_KEY, repo.trim() || DEFAULT_GITHUB_REPO);
}

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64Utf8(b64: string): string {
  const binary = atob(b64.replace(/\n/g, ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export interface DailyResultPayload {
  date: string;
  sessions: Array<{
    session_id: string;
    exam_id: string;
    exam_title: string;
    submitted_at: string;
    summary: {
      total: number;
      answered: number;
      correct: number;
      wrong: number;
      ungraded: number;
    };
    attempts: AttemptResult[];
  }>;
}

export async function commitResultToGithub(
  session: ExamSession,
  attempts: AttemptResult[],
  summary: { total: number; answered: number; correct: number; wrong: number; ungraded: number }
): Promise<{ path: string; commitUrl: string }> {
  const pat = getSavedGithubPat();
  const repo = getSavedGithubRepo();
  if (!pat) {
    throw new Error("Chưa cấu hình GitHub Personal Access Token. Vào mục Cài đặt để nhập PAT (lưu trên trình duyệt của bạn).");
  }

  const dateStr = (session.submitted_at || new Date().toISOString()).slice(0, 10);
  const filePath = `results/${dateStr}.json`;
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}`;

  let existingSha: string | undefined;
  let payload: DailyResultPayload = { date: dateStr, sessions: [] };

  const getRes = await fetch(`${apiUrl}?ref=${DEFAULT_GITHUB_BRANCH}`, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${pat}`
    },
    cache: "no-store"
  });

  if (getRes.ok) {
    const existing = await getRes.json();
    existingSha = existing.sha;
    try {
      const parsed = JSON.parse(fromBase64Utf8(existing.content));
      if (parsed && Array.isArray(parsed.sessions)) {
        payload = parsed;
      }
    } catch {
      payload = { date: dateStr, sessions: [] };
    }
  } else if (getRes.status !== 404) {
    const errText = await getRes.text();
    throw new Error(`Không đọc được repo GitHub (HTTP ${getRes.status}): ${errText.slice(0, 160)}`);
  }

  // Upsert this session inside the daily file so multiple runs on the same date are preserved
  const entry = {
    session_id: session.id,
    exam_id: session.exam_id,
    exam_title: session.exam_title,
    submitted_at: session.submitted_at || new Date().toISOString(),
    summary,
    attempts
  };
  const existingIdx = payload.sessions.findIndex((s) => s.session_id === session.id);
  if (existingIdx >= 0) {
    payload.sessions[existingIdx] = entry;
  } else {
    payload.sessions.push(entry);
  }

  const putBody: Record<string, unknown> = {
    message: `Save VACT exam result: ${session.exam_title} (${dateStr})`,
    content: toBase64Utf8(JSON.stringify(payload, null, 2)),
    branch: DEFAULT_GITHUB_BRANCH
  };
  if (existingSha) putBody.sha = existingSha;

  const putRes = await fetch(apiUrl, {
    method: "PUT",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${pat}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(putBody)
  });

  if (!putRes.ok) {
    const errText = await putRes.text();
    throw new Error(`Lỗi commit kết quả lên GitHub (HTTP ${putRes.status}): ${errText.slice(0, 200)}`);
  }

  const putJson = await putRes.json();
  return {
    path: filePath,
    commitUrl: putJson?.commit?.html_url || `https://github.com/${repo}/blob/${DEFAULT_GITHUB_BRANCH}/${filePath}`
  };
}

export async function fetchGithubResultHistory(): Promise<DailyResultPayload[]> {
  const repo = getSavedGithubRepo();
  const pat = getSavedGithubPat();
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
  if (pat) headers.Authorization = `Bearer ${pat}`;

  const listRes = await fetch(`https://api.github.com/repos/${repo}/contents/results?ref=${DEFAULT_GITHUB_BRANCH}`, {
    headers,
    cache: "no-store"
  });
  if (!listRes.ok) return [];
  const files = (await listRes.json()) as Array<{ name: string; download_url?: string }>;
  const jsonFiles = files.filter((f) => f.name.endsWith(".json") && f.download_url).slice(-14);

  const out: DailyResultPayload[] = [];
  for (const f of jsonFiles) {
    try {
      const r = await fetch(f.download_url!, { cache: "no-store" });
      if (r.ok) {
        const d = (await r.json()) as DailyResultPayload;
        if (d && Array.isArray(d.sessions)) out.push(d);
      }
    } catch {
      // Ignore single malformed file
    }
  }
  return out;
}
