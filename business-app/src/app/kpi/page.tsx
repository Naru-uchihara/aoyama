"use client";

import { ArrowDownRight, ArrowUpDown, ArrowUpRight, Target, TrendingUp, Wallet } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button, Card, ErrorMessage, Field, inputClass, Loading, Modal, PageHeader, StatusBadge } from "@/components/ui";
import { formatYen } from "@/lib/format";
import {
  changeRate,
  currentPeriod,
  expectedSalesOf,
  findTarget,
  monthlySeries,
  periodLabel,
  periodOptions,
  periodRange,
  previousPeriod,
  PREVIOUS_LABEL,
  projectsInPeriod,
  salesOf,
  type Period,
} from "@/lib/kpi";
import { store } from "@/lib/store";
import type { PeriodType, Project } from "@/lib/types";
import { useData } from "@/lib/useData";

const PERIOD_TYPES: { value: PeriodType; label: string }[] = [
  { value: "year", label: "年度" },
  { value: "quarter", label: "四半期" },
  { value: "month", label: "月" },
];

const COLOR_SALES = "#a8841c"; // メインカラー（brand-500）に合わせる
const COLOR_EXPECTED = "#3b82c4";

const axisYen = (v: number) => (v >= 10000 ? `${(v / 10000).toLocaleString("ja-JP")}万` : String(v));
const tooltipYen = (v: unknown) => formatYen(Number(v));

function KpiCard({
  title,
  icon,
  value,
  footer,
}: {
  title: string;
  icon: ReactNode;
  value: ReactNode;
  footer: ReactNode;
}) {
  return (
    <Card>
      <div className="flex items-center justify-between text-sm text-slate-500">
        {title}
        {icon}
      </div>
      <div className="mt-3 text-3xl font-bold text-slate-800">{value}</div>
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
        {footer}
      </div>
    </Card>
  );
}

function Change({ rate, label }: { rate: number | null; label: string }) {
  const up = rate !== null && rate >= 0;
  return (
    <>
      <span className={`inline-flex items-center gap-1 font-semibold ${rate === null ? "text-slate-400" : up ? "text-brand-600" : "text-red-500"}`}>
        {rate === null ? "—" : (
          <>
            {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
            {up ? "+" : ""}
            {rate.toFixed(1)}%
          </>
        )}
      </span>
      <span>{label}</span>
    </>
  );
}

type SortKey = "name" | "customer" | "status" | "sales" | "expectedSales";

export default function KpiPage() {
  const [periodType, setPeriodType] = useState<PeriodType>("year");
  const [periodValue, setPeriodValue] = useState(currentPeriod("year").value);
  const [targetOpen, setTargetOpen] = useState(false);
  const [targetInput, setTargetInput] = useState("");
  const [targetError, setTargetError] = useState<string | null>(null);
  const [targetBusy, setTargetBusy] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: "sales", asc: false });

  const { data, error, loading, reload } = useData(async () => {
    const [projects, customers, targets] = await Promise.all([
      store.listProjects(),
      store.listCustomers(),
      store.listTargets(),
    ]);
    return { projects, customers, targets };
  });

  const period: Period = { type: periodType, value: periodValue };
  const [rangeStart, rangeEnd] = periodRange(period);
  const [chartStart, setChartStart] = useState<string | null>(null);
  const [chartEnd, setChartEnd] = useState<string | null>(null);

  const projects = useMemo(() => data?.projects ?? [], [data]);
  const customerName = (id: string | null) => data?.customers.find((c) => c.id === id)?.name ?? "顧客未設定";

  if (loading) return <Loading />;
  if (error || !data) return <ErrorMessage message={error ?? "読み込みに失敗しました"} />;

  const inPeriod = projectsInPeriod(projects, period);
  const prev = projectsInPeriod(projects, previousPeriod(period));
  const sales = salesOf(inPeriod);
  const expected = expectedSalesOf(inPeriod);
  const target = findTarget(data.targets, period);
  const achievement = target && target.amount > 0 ? (sales / target.amount) * 100 : null;
  const noDueDate = projects.filter((p) => !p.dueDate).length;

  // グラフ：開始・終了月は期間に合わせて初期化し、個別に変更もできる
  const gStart = chartStart ?? rangeStart;
  const gEnd = chartEnd && chartEnd >= gStart ? chartEnd : rangeEnd >= gStart ? rangeEnd : gStart;
  const monthly = monthlySeries(projects, [gStart, gEnd]);

  const byCustomer = Object.values(
    inPeriod.reduce<Record<string, { name: string; sales: number; expected: number }>>((acc, p) => {
      const key = p.customerId ?? "none";
      acc[key] ??= { name: customerName(p.customerId), sales: 0, expected: 0 };
      if (p.status === "done") acc[key].sales += p.sales ?? 0;
      acc[key].expected += p.expectedSales ?? 0;
      return acc;
    }, {}),
  ).sort((a, b) => b.expected - a.expected);

  const sortValue = (p: Project): string | number => {
    switch (sort.key) {
      case "name": return p.name;
      case "customer": return customerName(p.customerId);
      case "status": return ["not_started", "in_progress", "done"].indexOf(p.status);
      case "sales": return p.status === "done" ? p.sales ?? 0 : 0;
      case "expectedSales": return p.expectedSales ?? 0;
    }
  };
  const rows = [...inPeriod].sort((a, b) => {
    const [x, y] = [sortValue(a), sortValue(b)];
    const r = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "ja");
    return sort.asc ? r : -r;
  });

  const changeType = (t: PeriodType) => {
    setPeriodType(t);
    setPeriodValue(currentPeriod(t).value);
    setChartStart(null);
    setChartEnd(null);
  };

  const th = (k: SortKey, label: string, right = false) => (
    <th key={k} className={`px-5 py-2 font-medium ${right ? "text-right" : ""}`}>
      <button
        type="button"
        onClick={() => setSort((s) => ({ key: k, asc: s.key === k ? !s.asc : true }))}
        className={`inline-flex items-center gap-1 hover:text-slate-800 ${sort.key === k ? "text-slate-800" : ""}`}
      >
        {label}
        <ArrowUpDown className="size-3" />
      </button>
    </th>
  );

  const saveTarget = async () => {
    // 空欄なら目標を削除。数値として読めない入力は削除せずエラーにする
    const raw = targetInput.normalize("NFKC").replace(/[,¥円\s]/g, "");
    let amount: number | null = null;
    if (raw !== "") {
      const n = Number(raw);
      if (!/^\d+(\.\d+)?$/.test(raw) || !Number.isFinite(n)) {
        return setTargetError("目標金額は0以上の数字で入力してください（例：20000000）");
      }
      amount = Math.round(n);
    }
    setTargetBusy(true);
    setTargetError(null);
    try {
      await store.saveTarget(period.type, period.value, amount);
      await reload();
      setTargetOpen(false);
    } catch (e) {
      setTargetError(e instanceof Error ? e.message : "保存に失敗しました");
    } finally {
      setTargetBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="KPI分析"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="集計単位">
              {PERIOD_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => changeType(t.value)}
                  aria-pressed={periodType === t.value}
                  className={`rounded-md px-3 py-1.5 text-sm font-semibold ${
                    periodType === t.value ? "bg-brand-500 text-white" : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <select
              aria-label="集計期間"
              value={periodValue}
              onChange={(e) => {
                setPeriodValue(e.target.value);
                setChartStart(null);
                setChartEnd(null);
              }}
              className={`${inputClass.replace("w-full", "")} w-auto`}
            >
              {periodOptions(periodType, projects).map((p) => (
                <option key={p.value} value={p.value}>
                  {periodLabel(p)}
                </option>
              ))}
            </select>
            <Button
              onClick={() => {
                setTargetInput(target ? String(target.amount) : "");
                setTargetError(null);
                setTargetOpen(true);
              }}
            >
              <Target className="size-4" />
              目標を設定
            </Button>
          </div>
        }
      />

      <p className="mb-4 text-xs text-slate-500">
        {periodLabel(period)}（{rangeStart.replace("-", "/")}〜{rangeEnd.replace("-", "/")}）の集計・税抜・期限日の月で計上
        {noDueDate > 0 && `　※期限日が未設定の案件（${noDueDate}件）は集計対象外`}
      </p>

      <div className="grid gap-4 md:grid-cols-3">
        <KpiCard
          title="売上高"
          icon={<TrendingUp className="size-5 text-brand-500" />}
          value={formatYen(sales)}
          footer={<Change rate={changeRate(sales, salesOf(prev))} label={PREVIOUS_LABEL[periodType]} />}
        />
        <KpiCard
          title="売上高見込"
          icon={<Wallet className="size-5 text-blue-500" />}
          value={formatYen(expected)}
          footer={<Change rate={changeRate(expected, expectedSalesOf(prev))} label={PREVIOUS_LABEL[periodType]} />}
        />
        <KpiCard
          title="売上目標・達成率"
          icon={<Target className="size-5 text-rose-500" />}
          value={achievement === null ? "—" : `${achievement.toFixed(1)}%`}
          footer={
            <>
              <span>目標 {target ? formatYen(target.amount) : "未設定"}</span>
              {achievement !== null && (
                <span className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                  <span className="block h-full bg-brand-500" style={{ width: `${Math.min(achievement, 100)}%` }} />
                </span>
              )}
            </>
          }
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-slate-700">売上推移（月別）</h2>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <label className="flex items-center gap-1 whitespace-nowrap">
                開始
                <input
                  type="month"
                  value={gStart}
                  onChange={(e) => e.target.value && setChartStart(e.target.value)}
                  className={`${inputClass.replace("w-full", "")} w-auto py-1`}
                />
              </label>
              <label className="flex items-center gap-1 whitespace-nowrap">
                終了
                <input
                  type="month"
                  value={gEnd}
                  onChange={(e) => e.target.value && setChartEnd(e.target.value)}
                  className={`${inputClass.replace("w-full", "")} w-auto py-1`}
                />
              </label>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#eef2f6" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748b" }} tickLine={false} />
                <YAxis tickFormatter={axisYen} tick={{ fontSize: 12, fill: "#64748b" }} tickLine={false} axisLine={false} width={60} />
                <Tooltip formatter={tooltipYen} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="linear" dataKey="sales" name="売上高" stroke={COLOR_SALES} strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="linear" dataKey="expected" name="売上高見込" stroke={COLOR_EXPECTED} strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <h2 className="mb-4 font-bold text-slate-700">顧客別売上</h2>
          <div className="h-72">
            {byCustomer.length === 0 ? (
              <p className="pt-24 text-center text-sm text-slate-400">この期間の案件はありません</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byCustomer} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#eef2f6" horizontal={false} />
                  <XAxis type="number" tickFormatter={axisYen} tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={120}
                    tick={{ fontSize: 11, fill: "#475569" }}
                    tickFormatter={(v: string) => (v.length > 9 ? `${v.slice(0, 9)}…` : v)}
                  />
                  <Tooltip formatter={tooltipYen} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="sales" name="売上高" fill={COLOR_SALES} radius={[0, 4, 4, 0]} />
                  <Bar dataKey="expected" name="売上高見込" fill={COLOR_EXPECTED} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-5 p-0">
        <h2 className="px-5 pt-5 pb-3 font-bold text-slate-700">案件別売上（{rows.length}件）</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500">
              <tr>
                {th("name", "案件名")}
                {th("customer", "顧客名")}
                {th("status", "進捗")}
                {th("sales", "売上高", true)}
                {th("expectedSales", "売上高見込", true)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <Link href={`/projects/${p.id}`} className="font-semibold text-brand-700 hover:underline">
                      {p.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{customerName(p.customerId)}</td>
                  <td className="px-5 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-5 py-3 text-right">{p.status === "done" ? formatYen(p.sales) : "—"}</td>
                  <td className="px-5 py-3 text-right">{formatYen(p.expectedSales)}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-400">この期間の案件はありません</td>
                </tr>
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot className="border-t border-slate-200 bg-slate-50 font-bold">
                <tr>
                  <td className="px-5 py-3" colSpan={3}>合計</td>
                  <td className="px-5 py-3 text-right">{formatYen(sales)}</td>
                  <td className="px-5 py-3 text-right">{formatYen(expected)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Card>

      <Modal
        open={targetOpen}
        title={`売上目標の設定（${periodLabel(period)}）`}
        onClose={() => setTargetOpen(false)}
        width="max-w-md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setTargetOpen(false)} disabled={targetBusy}>キャンセル</Button>
            <Button onClick={saveTarget} disabled={targetBusy}>保存する</Button>
          </>
        }
      >
        <Field label="目標金額（税抜・円）">
          <input
            inputMode="numeric"
            value={targetInput}
            onChange={(e) => setTargetInput(e.target.value)}
            placeholder="例：20000000"
            className={inputClass}
          />
        </Field>
        <p className="mt-2 text-xs text-slate-400">空欄で保存すると、この期間の目標を削除します。</p>
        {targetError && <p className="mt-2 text-sm text-red-600">{targetError}</p>}
      </Modal>
    </div>
  );
}
