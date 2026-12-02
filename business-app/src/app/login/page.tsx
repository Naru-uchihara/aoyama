"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Logo } from "@/components/AppShell";
import { Button, Field, inputClass } from "@/components/ui";
import { auth, isDemoMode } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // ログイン済み（またはデモモード）ならそのまま案件一覧へ
  useEffect(() => {
    auth.getUser().then((u) => u && router.replace("/projects"));
  }, [router]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await auth.signIn(email, password);
      router.replace("/projects");
    } catch (err) {
      setError(err instanceof Error ? err.message : "ログインに失敗しました");
      setBusy(false);
    }
  };

  return (
    <div className="app-bg flex min-h-full flex-col items-center justify-center gap-6 p-4">
      <Logo />
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-8 shadow-xl">
        <h1 className="text-xl font-bold text-slate-800">ログイン</h1>
        {isDemoMode && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            デモモードで動作中です。自動的にログインします。
          </p>
        )}
        <Field label="メールアドレス">
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="パスワード">
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </Field>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "ログイン中…" : "ログイン"}
        </Button>
        <p className="text-xs text-slate-400">アカウントは管理者からの招待メールで発行されます。</p>
      </form>
    </div>
  );
}
