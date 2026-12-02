import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "AOYAMA 業務支援",
  description: "案件・顧客・KPI・ナレッジを一元管理する業務支援アプリ",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="h-full">
        {/* 画面のパスはブラウザ側でしか分からないため Suspense で囲む */}
        <Suspense fallback={<div className="app-bg h-full" />}>
          <AppShell>{children}</AppShell>
        </Suspense>
      </body>
    </html>
  );
}
