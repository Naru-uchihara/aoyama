"use client";

import {
  BarChart3,
  BookOpen,
  ChevronUp,
  FolderKanban,
  LogOut,
  Menu,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { auth, isDemoMode } from "@/lib/store";
import type { AppUser } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/projects", label: "案件一覧", icon: FolderKanban },
  { href: "/customers", label: "顧客・案件管理", icon: Users },
  { href: "/kpi", label: "KPI分析", icon: BarChart3 },
  { href: "/knowledge", label: "ナレッジ・外部情報", icon: BookOpen },
];

/** ログインしていなくても開ける画面 */
const PUBLIC_PATHS = ["/login", "/set-password"];

export function Logo() {
  return (
    <div className="flex items-center gap-2 text-white">
      <span className="flex size-8 items-center justify-center rounded-lg bg-white/20 text-sm font-black">A</span>
      <span className="text-lg font-bold tracking-wide">
        AOYAMA <span className="text-sm font-medium opacity-80">業務支援</span>
      </span>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isPublic = PUBLIC_PATHS.includes(pathname);
  const [user, setUser] = useState<AppUser | null>(null);
  const [checked, setChecked] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    auth
      .getUser()
      // 確認に失敗した場合は未ログインとして扱い、ログイン画面へ進める
      .catch(() => null)
      .then((u) => {
        setUser(u);
        setChecked(true);
      });
    return auth.onChange(setUser);
  }, []);

  // 未ログインならログイン画面へ
  useEffect(() => {
    if (checked && !user && !isPublic) router.replace("/login");
  }, [checked, user, isPublic, router]);

  // 画面を移動したらスマホ用メニューとユーザーメニューを閉じる
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setNavOpen(false);
    setMenuOpen(false);
  }

  if (isPublic) return <>{children}</>;

  if (!checked || !user) {
    return <div className="app-bg flex h-full items-center justify-center text-white/80">読み込み中…</div>;
  }

  const logout = async () => {
    await auth.signOut();
    router.replace("/login");
  };

  return (
    <div className="app-bg flex h-full flex-col">
      {/* ヘッダー */}
      <header className="flex h-16 shrink-0 items-center px-4 md:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded p-1.5 text-white hover:bg-white/15 md:hidden"
            onClick={() => setNavOpen((v) => !v)}
            aria-label="メニューを開く"
          >
            <Menu className="size-5" />
          </button>
          <Logo />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* サイドバー */}
        <nav
          className={`${navOpen ? "flex" : "hidden"} absolute top-16 bottom-0 left-0 z-30 w-60 shrink-0 flex-col bg-[#1f8a85] px-3 pt-2 pb-4 md:static md:flex md:bg-transparent`}
        >
          <p className="px-3 pb-2 text-xs font-semibold text-white/60">メインメニュー</p>
          <ul className="space-y-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white transition-colors ${
                      active ? "bg-white/25" : "hover:bg-white/10"
                    }`}
                  >
                    <Icon className="size-4.5" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* アカウント（サイドバー下部） */}
          <div className="relative mt-auto border-t border-white/20 pt-3">
            {menuOpen && (
              <div className="absolute right-0 bottom-full left-0 z-40 mb-1 rounded-lg bg-white py-1 shadow-lg">
                {isDemoMode && (
                  // メニューを開いたときだけ保存先を知らせる
                  <p className="border-b border-slate-100 px-4 py-2 text-xs text-amber-700">
                    デモモード：データはこのブラウザにのみ保存されます
                  </p>
                )}
                <button
                  type="button"
                  onClick={logout}
                  disabled={isDemoMode}
                  className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:text-slate-300"
                >
                  <LogOut className="size-4" />
                  ログアウト
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm font-semibold text-white hover:bg-white/10"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-900/70 text-xs">
                {user.email.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1 truncate">{user.email}</span>
              <ChevronUp className="size-4 shrink-0" />
            </button>
          </div>
        </nav>

        {/* メイン領域 */}
        <main className="min-w-0 flex-1 overflow-y-auto rounded-tl-3xl bg-slate-50 p-5 md:p-8">{children}</main>
      </div>
    </div>
  );
}
