"use client";

// 招待メールのリンクから開く画面。初回のパスワードを設定する
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Logo } from "@/components/AppShell";
import { Button, Field, inputClass } from "@/components/ui";
import { auth } from "@/lib/store";
import type { AppUser } from "@/lib/types";

export default function SetPasswordPage() {
  const router = useRouter();
  const [user, setUser] = useState<AppUser | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    auth.getUser().then(setUser);
    return auth.onChange(setUser);
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("パスワードは8文字以上にしてください");
    if (password !== confirm) return setError("確認用のパスワードが一致しません");
    setBusy(true);
    setError(null);
    try {
      await auth.setPassword(password);
      router.replace("/projects");
    } catch (err) {
      setError(err instanceof Error ? err.message : "設定に失敗しました");
      setBusy(false);
    }
  };

  return (
    <div className="app-bg flex min-h-full flex-col items-center justify-center gap-6 p-4">
      <Logo />
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-8 shadow-xl">
        <h1 className="text-xl font-bold text-slate-800">パスワードの設定</h1>
        {!user ? (
          <p className="text-sm text-slate-500">
            招待メールのリンクから開いてください。リンクの有効期限が切れている場合は、管理者に再招待を依頼してください。
          </p>
        ) : (
          <>
            <p className="text-sm text-slate-500">{user.email} のパスワードを設定します。</p>
            <Field label="新しいパスワード（8文字以上）">
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="新しいパスワード（確認）">
              <input
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={inputClass}
              />
            </Field>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="w-full" disabled={busy}>
              設定してはじめる
            </Button>
          </>
        )}
      </form>
    </div>
  );
}
