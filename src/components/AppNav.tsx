"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenCheck, FileUp, BarChart3, Settings } from "lucide-react";

const LINKS = [
  { href: "/", label: "Đề thi", fullLabel: "Ngân hàng đề", icon: BookOpenCheck },
  { href: "/import", label: "Import", fullLabel: "Import PDF", icon: FileUp },
  { href: "/dashboard", label: "Thống kê", fullLabel: "Dashboard", icon: BarChart3 },
  { href: "/settings", label: "Cài đặt", fullLabel: "GitHub PAT", icon: Settings }
];

export function AppNav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-hairline">
      <div className="max-w-6xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-2.5 min-w-0 group">
          <span className="w-8 h-8 rounded-md bg-navy text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 shadow-sm group-hover:opacity-90 transition-opacity">
            VA
          </span>
          <div className="min-w-0">
            <div className="font-bold text-sm sm:text-base tracking-tight text-ink truncate leading-tight">
              VACT &amp; THPTQG
            </div>
            <div className="hidden sm:block text-[10px] font-mono text-muted leading-none mt-0.5">
              PAPER &amp; INK EXAM STUDIO
            </div>
          </div>
        </Link>
        <nav className="flex items-center gap-1">
          {LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-2.5 sm:px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  active
                    ? "bg-navy text-white shadow-sm"
                    : "text-muted hover:text-ink hover:bg-paper"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="sm:hidden">{item.label}</span>
                <span className="hidden sm:inline">{item.fullLabel}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
