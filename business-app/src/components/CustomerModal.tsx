"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Field, inputClass, Modal, StatusBadge } from "@/components/ui";
import { matches } from "@/lib/format";
import { formatPostalCode, postalDigits, searchAddress } from "@/lib/zipcloud";
import { HOUJIN_CREDIT, searchHoujin, type HoujinResult } from "@/lib/houjin";
import type { Customer, CustomerInput, Project } from "@/lib/types";

export const EMPTY_CUSTOMER: CustomerInput = {
  name: "",
  industry: "",
  contactPerson: "",
  phone: "",
  email: "",
  postalCode: "",
  address: "",
  note: "",
};

/** 案件一覧に登録されている案件から複数選択するドロップダウン */
function ProjectMultiSelect({
  projects,
  customers,
  selfId,
  value,
  onChange,
}: {
  projects: Project[];
  customers: Customer[];
  selfId?: string;
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  // ドロップダウンの外をクリックしたら閉じる
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

  /** 別の顧客に紐づいている場合はその顧客名 */
  const ownerName = (p: Project) =>
    p.customerId && p.customerId !== selfId ? customers.find((c) => c.id === p.customerId)?.name : undefined;

  const selected = projects.filter((p) => value.includes(p.id));
  const moving = selected.filter((p) => ownerName(p));
  const visible = projects.filter((p) => matches(p.name, query));

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`${inputClass} flex items-center justify-between text-left`}
      >
        <span className={selected.length ? "truncate text-slate-800" : "text-slate-400"}>
          {selected.length ? selected.map((p) => p.name).join("、") : "案件を選択（複数選択可）"}
        </span>
        <ChevronDown className="size-4 shrink-0 text-slate-400" />
      </button>
      {open && (
        <div className="absolute z-10 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow-lg">
          <div className="border-b border-slate-100 p-2">
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="案件名で絞り込み"
              className={inputClass}
            />
          </div>
          <ul role="listbox" aria-multiselectable="true" className="max-h-60 overflow-y-auto py-1">
            {visible.map((p) => {
              const other = ownerName(p);
              return (
                <li key={p.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={value.includes(p.id)}
                      onChange={() => toggle(p.id)}
                      className="size-4 accent-brand-500"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-slate-800">{p.name}</span>
                      {other && <span className="block text-xs text-slate-400">現在の顧客：{other}</span>}
                    </span>
                    <StatusBadge status={p.status} />
                  </label>
                </li>
              );
            })}
            {visible.length === 0 && <li className="px-3 py-4 text-center text-sm text-slate-400">案件がありません</li>}
          </ul>
        </div>
      )}
      {moving.length > 0 && (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {moving.map((p) => `「${p.name}」`).join("")}は別の顧客に紐づいています。登録すると、紐づけ先がこの顧客に変更されます。
        </p>
      )}
    </div>
  );
}

/** 国税庁の法人番号APIで法人を検索し、選んだ法人の情報を入力欄に入れる */
function HoujinSearch({ onSelect }: { onSelect: (r: HoujinResult) => void }) {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [found, setFound] = useState<{ count: number; results: HoujinResult[] } | null>(null);

  const search = async () => {
    if (!query.trim()) return setError("法人名または法人番号（13桁）を入力してください");
    setBusy(true);
    setError(null);
    setFound(null);
    try {
      setFound(await searchHoujin(query));
    } catch (e) {
      setError(e instanceof Error ? e.message : "法人の検索に失敗しました");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <p className="mb-2 text-xs font-medium text-slate-600">法人番号データから入力（国税庁）</p>
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              search();
            }
          }}
          placeholder="法人名の一部、または法人番号（13桁）"
          className={inputClass}
        />
        <Button variant="secondary" onClick={search} disabled={busy} className="shrink-0">
          {busy ? "検索中…" : "法人を検索"}
        </Button>
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      {found && (
        <div className="mt-2">
          {found.results.length === 0 ? (
            <p className="text-xs text-slate-500">該当する法人が見つかりませんでした</p>
          ) : (
            <>
              <p className="mb-1 text-xs text-slate-500">
                {found.count > found.results.length
                  ? `${found.count}件中、先頭${found.results.length}件を表示しています。名前をもう少し詳しく入れると絞り込めます`
                  : `${found.results.length}件見つかりました。選ぶと顧客名・郵便番号・住所に入ります`}
              </p>
              <ul className="max-h-52 overflow-y-auto rounded-lg border border-slate-200 bg-white">
                {found.results.map((r) => (
                  <li key={r.corporateNumber}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(r);
                        setFound(null);
                      }}
                      className="block w-full px-3 py-2 text-left hover:bg-slate-50"
                    >
                      <span className="block text-sm text-slate-800">{r.name}</span>
                      <span className="block text-xs text-slate-500">
                        {[r.postalCode && `〒${r.postalCode}`, r.address].filter(Boolean).join(" ")}
                        {"　"}法人番号 {r.corporateNumber}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
      <p className="mt-2 text-[10px] leading-relaxed text-slate-400">{HOUJIN_CREDIT}</p>
    </div>
  );
}

type CustomerModalProps = {
  open: boolean;
  title: string;
  submitLabel: string;
  initial: CustomerInput;
  initialProjectIds: string[];
  selfId?: string;
  projects: Project[];
  customers: Customer[];
  onClose: () => void;
  onSubmit: (input: CustomerInput, projectIds: string[]) => Promise<void>;
};

/** 顧客の新規登録・編集ポップアップ（開くたびに入力内容を初期化する） */
export function CustomerModal(props: CustomerModalProps) {
  return props.open ? <CustomerModalBody {...props} /> : null;
}

function CustomerModalBody({
  title,
  submitLabel,
  initial,
  initialProjectIds,
  selfId,
  projects,
  customers,
  onClose,
  onSubmit,
}: CustomerModalProps) {
  const [form, setForm] = useState<CustomerInput>({
    name: initial.name,
    industry: initial.industry,
    contactPerson: initial.contactPerson,
    phone: initial.phone,
    email: initial.email,
    postalCode: initial.postalCode ?? "",
    address: initial.address,
    note: initial.note,
  });
  const [projectIds, setProjectIds] = useState(initialProjectIds);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [zip, setZip] = useState<{ state: "idle" | "loading" | "done" | "error"; message?: string }>({
    state: "idle",
  });
  const zipRequest = useRef(0);

  const set = (key: keyof CustomerInput, value: string) => setForm((f) => ({ ...f, [key]: value }));

  /** 郵便番号から住所を調べて住所欄に入れる */
  const lookupAddress = async (postalCode: string) => {
    const id = ++zipRequest.current; // 連続入力時は最後の検索結果だけを使う
    setZip({ state: "loading" });
    try {
      const found = await searchAddress(postalCode);
      if (id !== zipRequest.current) return;
      if (!found) return setZip({ state: "error", message: "該当する住所が見つかりませんでした" });
      // 番地まで入力済みで町域が同じなら上書きしない
      setForm((f) => (f.address.startsWith(found) ? f : { ...f, address: found }));
      setZip({ state: "done", message: "住所を入力しました。番地・建物名を続けて入力してください" });
    } catch (e) {
      if (id !== zipRequest.current) return;
      setZip({ state: "error", message: e instanceof Error ? e.message : "住所の検索に失敗しました" });
    }
  };

  const changePostalCode = (value: string) => {
    set("postalCode", value);
    if (postalDigits(value).length === 7) lookupAddress(value);
    else {
      zipRequest.current++;
      setZip({ state: "idle" });
    }
  };

  const submit = async () => {
    if (!form.name.trim()) return setError("顧客名を入力してください");
    const digits = postalDigits(form.postalCode);
    if (form.postalCode.trim() && digits.length !== 7) return setError("郵便番号は7桁の数字で入力してください");
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ ...form, name: form.name.trim(), postalCode: formatPostalCode(form.postalCode) }, projectIds);
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存に失敗しました");
      setBusy(false);
    }
  };

  const text = (key: keyof CustomerInput, label: string, type = "text", required = false) => (
    <Field label={label} required={required}>
      <input type={type} value={form[key]} onChange={(e) => set(key, e.target.value)} className={inputClass} />
    </Field>
  );

  return (
    <Modal
      open
      title={title}
      onClose={onClose}
      width="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            キャンセル
          </Button>
          <Button onClick={submit} disabled={busy}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <HoujinSearch
            onSelect={(r) => {
              zipRequest.current++; // 郵便番号の検索中なら、その結果で住所を上書きしない
              setZip({ state: "idle" });
              setForm((f) => ({
                ...f,
                name: r.name,
                postalCode: r.postalCode || f.postalCode,
                address: r.address || f.address,
              }));
            }}
          />
        </div>
        <div className="sm:col-span-2">{text("name", "顧客名", "text", true)}</div>
        {text("industry", "業種")}
        {text("contactPerson", "先方担当者名")}
        {text("phone", "電話番号", "tel")}
        {text("email", "メールアドレス", "email")}
        <Field label="郵便番号" className="sm:col-span-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="例：105-0001"
              maxLength={8}
              value={form.postalCode}
              onChange={(e) => changePostalCode(e.target.value)}
              onBlur={() => set("postalCode", formatPostalCode(form.postalCode))}
              className={`${inputClass.replace("w-full", "")} w-36`}
            />
            <Button
              variant="secondary"
              onClick={() => lookupAddress(form.postalCode)}
              disabled={postalDigits(form.postalCode).length !== 7 || zip.state === "loading"}
            >
              住所を検索
            </Button>
          </div>
          {zip.state !== "idle" && (
            <p
              className={`mt-1 text-xs ${zip.state === "error" ? "text-red-600" : "text-slate-500"}`}
              aria-live="polite"
            >
              {zip.state === "loading" ? "住所を検索しています…" : zip.message}
            </p>
          )}
        </Field>
        <div className="sm:col-span-2">{text("address", "住所")}</div>
        <Field label="関わっている案件" className="sm:col-span-2">
          <ProjectMultiSelect
            projects={projects}
            customers={customers}
            selfId={selfId}
            value={projectIds}
            onChange={setProjectIds}
          />
        </Field>
        <Field label="備考" className="sm:col-span-2">
          <textarea rows={3} value={form.note} onChange={(e) => set("note", e.target.value)} className={inputClass} />
        </Field>
      </div>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
    </Modal>
  );
}
