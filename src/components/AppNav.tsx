"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenCheck, FileUp, BarChart3, Settings } from "lucide-react";

const LINKS = [
  { href: "/", label: "Ngân hàng đề", icon: BookOpenCheck },
  { href: "/import", label: "Import PDF", icon: FileUp },
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/settings", label: "GitHub PAT", icon: Settings }
];

export function AppNav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-hairline">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-md bg-navy text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
            VA
          </span>
          <div className="min-w-0">
            <div className="font-bold text-sm sm:text-base tracking-tight text-ink truncate">
              VACT &amp; THPTQG Studio
            </div>
          </div>
        </Link>
        <nav className="flex items-center gap-1 overflow-x-auto">
          {LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  active
                    ? "bg-navy text-white"
                    : "text-muted hover:text-ink hover:bg-paper"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
