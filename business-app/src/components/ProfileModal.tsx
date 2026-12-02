"use client";

import { Camera, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Field, inputClass, Modal } from "@/components/ui";
import { auth, isDemoMode } from "@/lib/store";
import type { AppUser } from "@/lib/types";

/** 保存するアイコン画像の一辺（px） */
const AVATAR_SIZE = 256;
/** 選択できる画像の最大サイズ */
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 名前（なければメールアドレス）の頭文字 */
function initial(user: Pick<AppUser, "name" | "email">) {
  return (user.name.trim() || user.email).slice(0, 1).toUpperCase();
}

/** アイコン画像（未設定なら頭文字）を丸く表示する */
export function UserAvatar({
  user,
  src,
  className = "size-8 text-xs",
}: {
  user: Pick<AppUser, "name" | "email" | "avatarUrl">;
  /** プレビューなど、user.avatarUrl の代わりに表示する画像 */
  src?: string | null;
  className?: string;
}) {
  const url = src === undefined ? user.avatarUrl : src;
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-900/70 font-semibold text-white ${className}`}
    >
      {url ? (
        // 外部（Storage）や data URL の画像を表示するため、next/image ではなく img を使う
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        initial(user)
      )}
    </span>
  );
}

/** 選択された画像を中央で正方形に切り抜き、縮小した JPEG にする */
async function resizeImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("画像を処理できませんでした");
  ctx.fillStyle = "#fff"; // 透過部分は白にする
  ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    AVATAR_SIZE,
    AVATAR_SIZE,
  );
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("画像を処理できませんでした"))), "image/jpeg", 0.85),
  );
}

/** ログイン中の利用者が自分の情報（アイコン・名前・メールアドレス）を編集するポップアップ */
export function ProfileModal({
  open,
  user,
  onClose,
  onSaved,
}: {
  open: boolean;
  user: AppUser;
  onClose: () => void;
  onSaved: (user: AppUser) => void;
}) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [password, setPassword] = useState("");
  /** 新しい画像（null は削除、undefined は変更なし） */
  const [avatar, setAvatar] = useState<Blob | null | undefined>(undefined);
  const [preview, setPreview] = useState<string | null>(user.avatarUrl);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // 開くたびに現在の内容で初期化する
  const [prevOpen, setPrevOpen] = useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (open) {
      setName(user.name);
      setEmail(user.email);
      setPassword("");
      setAvatar(undefined);
      setPreview(user.avatarUrl);
      setError(null);
      setNotice(null);
    }
  }

  // プレビュー用に作った一時URLを片付ける
  useEffect(() => {
    if (!preview?.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const emailChanged = email.trim() !== user.email;

  const pickImage = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("画像ファイルを選択してください");
    if (file.size > MAX_FILE_SIZE) return setError("10MB以下の画像を選択してください");
    try {
      const blob = await resizeImage(file);
      setAvatar(blob);
      setPreview(URL.createObjectURL(blob));
      setError(null);
    } catch {
      setError("この画像は読み込めませんでした。別の画像を選択してください");
    }
  };

  const removeImage = () => {
    setAvatar(null);
    setPreview(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const newEmail = email.trim();
    if (!name.trim()) return setError("名前を入力してください");
    if (!EMAIL_PATTERN.test(newEmail)) return setError("メールアドレスの形式が正しくありません");
    if (emailChanged && !isDemoMode && !password) {
      return setError("メールアドレスを変更するには、現在のパスワードを入力してください");
    }

    setBusy(true);
    setError(null);
    try {
      let updated = user;
      if (name.trim() !== user.name || avatar !== undefined) {
        updated = await auth.updateProfile({ name: name.trim(), avatar });
      }
      let pending = false;
      if (emailChanged) {
        pending = (await auth.changeEmail(newEmail, password)).pending;
        if (!pending) updated = { ...updated, email: newEmail };
      }
      onSaved(updated);
      if (pending) {
        // 確認メールのリンクを開くまで変更が完了しないことを伝える
        setNotice(
          `${newEmail} に確認メールを送信しました。メール内のリンクを開くと変更が完了します（現在のメールアドレスにも確認メールが届く場合があります）。`,
        );
        setPassword("");
        setAvatar(undefined);
      } else {
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存に失敗しました");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      title="アカウント設定"
      onClose={onClose}
      width="max-w-md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {notice ? "閉じる" : "キャンセル"}
          </Button>
          <Button type="submit" form="profile-form" disabled={busy}>
            {busy ? "保存中…" : "保存する"}
          </Button>
        </>
      }
    >
      <form id="profile-form" onSubmit={submit} className="space-y-4">
        {isDemoMode && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
            デモモード：変更内容はこのブラウザにのみ保存されます
          </p>
        )}

        {/* アイコン画像 */}
        <div className="flex items-center gap-4">
          <UserAvatar user={{ name, email, avatarUrl: user.avatarUrl }} src={preview} className="size-20 text-2xl" />
          <div className="flex flex-col items-start gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                pickImage(e.target.files?.[0]);
                e.target.value = ""; // 同じ画像を選び直せるようにする
              }}
            />
            <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy}>
              <Camera className="size-4" />
              画像を変更
            </Button>
            {preview && (
              <Button variant="ghost" onClick={removeImage} disabled={busy} className="px-2 py-1 text-xs">
                <Trash2 className="size-3.5" />
                画像を削除
              </Button>
            )}
          </div>
        </div>

        <Field label="名前" required>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例：青山 太郎"
            autoComplete="name"
            className={inputClass}
          />
        </Field>

        <Field label="メールアドレス" required>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className={inputClass}
          />
        </Field>

        <Field label="現在のパスワード" required={emailChanged && !isDemoMode}>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder={emailChanged ? "" : "メールアドレスを変更する場合に入力"}
            className={inputClass}
          />
          <span className="mt-1 block text-xs text-slate-500">
            メールアドレスを変更するときは、本人確認のため現在のパスワードを入力してください。
          </span>
        </Field>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {notice && <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700">{notice}</p>}
      </form>
    </Modal>
  );
}
