"use client";

import { useState, type FormEvent } from "react";
import { Button, Field, inputClass } from "@/components/ui";
import {
  STATUS_LABELS,
  STATUS_ORDER,
  type Customer,
  type ProjectInput,
  type ProjectStatus,
} from "@/lib/types";

export const EMPTY_PROJECT: ProjectInput = {
  name: "",
  customerId: null,
  status: "not_started",
  owner: "",
  startDate: null,
  dueDate: null,
  sales: null,
  expectedSales: null,
  description: "",
};

const toNumber = (v: string) => {
  const n = Number(v.replace(/[,，¥円\s]/g, ""));
  return v.trim() === "" || Number.isNaN(n) ? null : Math.round(n);
};

/** 案件の登録・編集フォーム */
export function ProjectForm({
  initial,
  customers,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: ProjectInput;
  customers: Customer[];
  submitLabel: string;
  onSubmit: (input: ProjectInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof ProjectInput>(key: K, value: ProjectInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return setError("案件名を入力してください");
    if (form.startDate && form.dueDate && form.startDate > form.dueDate) {
      return setError("期限は開始日以降の日付にしてください");
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ ...form, name: form.name.trim() });
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存に失敗しました");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="案件名" required className="md:col-span-2">
          <input value={form.name} onChange={(e) => set("name", e.target.value)} className={inputClass} />
        </Field>
        <Field label="顧客">
          <select
            value={form.customerId ?? ""}
            onChange={(e) => set("customerId", e.target.value || null)}
            className={inputClass}
          >
            <option value="">（未設定）</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="進捗" required>
          <select
            value={form.status}
            onChange={(e) => set("status", e.target.value as ProjectStatus)}
            className={inputClass}
          >
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="担当者">
          <input value={form.owner} onChange={(e) => set("owner", e.target.value)} className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="開始日">
            <input
              type="date"
              value={form.startDate ?? ""}
              onChange={(e) => set("startDate", e.target.value || null)}
              className={inputClass}
            />
          </Field>
          <Field label="期限">
            <input
              type="date"
              value={form.dueDate ?? ""}
              onChange={(e) => set("dueDate", e.target.value || null)}
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="売上高（税抜・円）">
          <input
            inputMode="numeric"
            value={form.sales ?? ""}
            onChange={(e) => set("sales", toNumber(e.target.value))}
            placeholder="例：1000000"
            className={inputClass}
          />
        </Field>
        <Field label="売上高見込（税抜・円）">
          <input
            inputMode="numeric"
            value={form.expectedSales ?? ""}
            onChange={(e) => set("expectedSales", toNumber(e.target.value))}
            placeholder="例：1000000"
            className={inputClass}
          />
        </Field>
        <Field label="概要" className="md:col-span-2">
          <textarea
            rows={5}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>
      <p className="text-xs text-slate-400">
        ※ KPI分析では、売上は期限日の月に計上されます。売上高は進捗が「完了」の案件のみ集計されます。
      </p>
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
