"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Save } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import {
  DEFAULT_GITHUB_REPO,
  getSavedGithubPat,
  getSavedGithubRepo,
  saveGithubPat,
  saveGithubRepo
} from "@/lib/github";

export default function SettingsPage() {
  const [repo, setRepo] = useState(DEFAULT_GITHUB_REPO);
  const [pat, setPat] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    setRepo(getSavedGithubRepo());
    setPat(getSavedGithubPat());
  }, []);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    saveGithubRepo(repo);
    saveGithubPat(pat);
    setSavedMsg("Đã lưu cấu hình GitHub PAT cục bộ trên trình duyệt (không lưu trong mã nguồn).");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <AppNav />
      <main className="max-w-2xl w-full mx-auto px-4 py-8 space-y-6">
        <div className="pb-4 border-b border-hairline">
          <h1 className="text-2xl font-bold text-ink">Cài đặt đồng bộ GitHub</h1>
          <p className="text-sm text-muted mt-1">
            Personal Access Token được lưu hoàn toàn cục bộ trên trình duyệt của bạn (`localStorage`), dùng để commit file <code>/results/&lt;ngày&gt;.json</code> khi bấm Lưu kết quả.
          </p>
        </div>

        <form onSubmit={handleSave} className="bg-surface border border-hairline rounded-lg p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-muted mb-1">Repository GitHub (owner/repo)</label>
            <input
              type="text"
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-paper border border-hairline font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted mb-1">
              GitHub Personal Access Token (quyền Contents: Read &amp; Write)
            </label>
            <input
              type="password"
              value={pat}
              onChange={(e) => setPat(e.target.value)}
              placeholder="Dán GitHub Personal Access Token của bạn..."
              className="w-full px-3 py-2 rounded-md bg-paper border border-hairline font-mono text-sm"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <span className="text-xs text-muted inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-okgreen" /> Không hardcode token trong code
            </span>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-navy text-white text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Lưu cấu hình
            </button>
          </div>
          {savedMsg && <p className="text-xs font-semibold text-okgreen">{savedMsg}</p>}
        </form>
      </main>
    </div>
  );
}
