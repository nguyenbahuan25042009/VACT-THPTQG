import type { Metadata } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam"
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains-mono"
});

export const metadata: Metadata = {
  title: "VACT & THPTQG Exam Studio",
  description: "Nền tảng luyện đề V-ACT 120 câu, THPTQG và IELTS — lưu cục bộ IndexedDB, đồng bộ kết quả GitHub, chấm năng lực Bayesian/Elo."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${beVietnam.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans bg-paper text-ink min-h-screen">{children}</body>
    </html>
  );
}
