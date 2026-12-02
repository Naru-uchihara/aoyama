"use client";

import { useState, type FormEvent } from "react";
import { Button, Field, inputClass } from "@/components/ui";
import { CATEGORY_LABELS, type KnowledgeCategory, type KnowledgeInput } from "@/lib/types";

export const EMPTY_KNOWLEDGE: KnowledgeInput = {
  title: "",
  category: "knowledge",
  body: "",
  sourceUrl: "",
  author: "",
};

/** ナレッジの追加・編集フォーム */
export function KnowledgeForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: KnowledgeInput;
  submitLabel: string;
  onSubmit: (input: KnowledgeInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof KnowledgeInput>(key: K, value: KnowledgeInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("タイトルを入力してください");
    if (!form.body.trim()) return setError("本文を入力してください");
    const url = form.sourceUrl.trim();
    if (url && !/^https?:\/\//.test(url)) return setError("参照元URLは http:// または https:// で始めてください");
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ ...form, title: form.title.trim(), sourceUrl: url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存に失敗しました");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="タイトル" required className="md:col-span-2">
          <input value={form.title} onChange={(e) => set("title", e.target.value)} className={inputClass} />
        </Field>
        <Field label="カテゴリ" required>
          <select
            value={form.category}
            onChange={(e) => set("category", e.target.value as KnowledgeCategory)}
            className={inputClass}
          >
            {(Object.keys(CATEGORY_LABELS) as KnowledgeCategory[]).map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="作成者">
          <input value={form.author} onChange={(e) => set("author", e.target.value)} className={inputClass} />
        </Field>
        <Field label={form.category === "external" ? "参照元URL" : "参照元URL（任意）"} className="md:col-span-2">
          <input
            type="url"
            value={form.sourceUrl}
            onChange={(e) => set("sourceUrl", e.target.value)}
            placeholder="https://"
            className={inputClass}
          />
        </Field>
        <Field
          label={form.category === "external" ? "要約・メモ" : "本文"}
          required
          className="md:col-span-2"
        >
          <textarea rows={12} value={form.body} onChange={(e) => set("body", e.target.value)} className={inputClass} />
        </Field>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          キャンセル
        </Button>
        <Button type="submit" disabled={busy}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
