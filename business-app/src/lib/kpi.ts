// KPI 集計のロジック
// ・売上高 = 進捗が「完了」の案件の売上高の合計
// ・売上高見込 = 全案件の売上高見込の合計
// ・金額は税抜。案件の期限日の月に計上する
// ・年度は4月始まり（2026年度 = 2026年4月〜2027年3月、Q1 = 4〜6月）
import type { PeriodType, Project, SalesTarget } from "@/lib/types";

export type Period = { type: PeriodType; value: string };

/** "YYYY-MM" 形式の月 */
export type Month = string;

const pad = (n: number) => String(n).padStart(2, "0");

export function monthOf(date: string): Month {
  return date.slice(0, 7);
}

export function addMonths(month: Month, diff: number): Month {
  const [y, m] = month.split("-").map(Number);
  const total = y * 12 + (m - 1) + diff;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
}

/** 月が属する年度（4月始まり） */
export function fiscalYearOf(month: Month): number {
  const [y, m] = month.split("-").map(Number);
  return m >= 4 ? y : y - 1;
}

/** 月が属する四半期（Q1 = 4〜6月） */
export function quarterOf(month: Month): number {
  const m = Number(month.split("-")[1]);
  return Math.floor(((m + 8) % 12) / 3) + 1;
}

/** 期間の開始月と終了月（どちらも含む） */
export function periodRange(period: Period): [Month, Month] {
  if (period.type === "year") {
    const y = Number(period.value);
    return [`${y}-04`, `${y + 1}-03`];
  }
  if (period.type === "quarter") {
    const [y, q] = period.value.split("-Q").map(Number);
    const start = addMonths(`${y}-04`, (q - 1) * 3);
    return [start, addMonths(start, 2)];
  }
  return [period.value, period.value];
}

export function previousPeriod(period: Period): Period {
  if (period.type === "year") return { type: "year", value: String(Number(period.value) - 1) };
  if (period.type === "quarter") {
    const [y, q] = period.value.split("-Q").map(Number);
    return q === 1
      ? { type: "quarter", value: `${y - 1}-Q4` }
      : { type: "quarter", value: `${y}-Q${q - 1}` };
  }
  return { type: "month", value: addMonths(period.value, -1) };
}

export function currentPeriod(type: PeriodType, today = new Date()): Period {
  const month = `${today.getFullYear()}-${pad(today.getMonth() + 1)}`;
  if (type === "year") return { type, value: String(fiscalYearOf(month)) };
  if (type === "quarter") return { type, value: `${fiscalYearOf(month)}-Q${quarterOf(month)}` };
  return { type, value: month };
}

export function periodLabel(period: Period): string {
  if (period.type === "year") return `${period.value}年度`;
  if (period.type === "quarter") {
    const [y, q] = period.value.split("-Q");
    return `${y}年度 第${q}四半期`;
  }
  const [y, m] = period.value.split("-");
  return `${y}年${Number(m)}月`;
}

export const PREVIOUS_LABEL: Record<PeriodType, string> = {
  year: "前年度比",
  quarter: "前四半期比",
  month: "先月比",
};

/** 期間の選択肢（年度は前後数年分） */
export function periodOptions(type: PeriodType, projects: Project[], today = new Date()): Period[] {
  const months = projects.filter((p) => p.dueDate).map((p) => monthOf(p.dueDate!));
  const cur = currentPeriod("month", today).value;
  const years = [...months, cur].map(fiscalYearOf);
  const minY = Math.min(...years);
  const maxY = Math.max(...years) + 1;
  const result: Period[] = [];
  for (let y = maxY; y >= minY; y--) {
    if (type === "year") result.push({ type, value: String(y) });
    if (type === "quarter") for (let q = 4; q >= 1; q--) result.push({ type, value: `${y}-Q${q}` });
    if (type === "month") {
      for (let i = 11; i >= 0; i--) result.push({ type, value: addMonths(`${y}-04`, i) });
    }
  }
  return result;
}

export function inRange(month: Month, [start, end]: [Month, Month]): boolean {
  return month >= start && month <= end;
}

/** 期間内（期限日の月が期間に含まれる）の案件 */
export function projectsInPeriod(projects: Project[], period: Period): Project[] {
  const range = periodRange(period);
  return projects.filter((p) => p.dueDate && inRange(monthOf(p.dueDate), range));
}

export function salesOf(projects: Project[]): number {
  return projects.filter((p) => p.status === "done").reduce((s, p) => s + (p.sales ?? 0), 0);
}

export function expectedSalesOf(projects: Project[]): number {
  return projects.reduce((s, p) => s + (p.expectedSales ?? 0), 0);
}

/** 前期間比（%）。前期間が0なら null */
export function changeRate(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

export function findTarget(targets: SalesTarget[], period: Period): SalesTarget | undefined {
  return targets.find((t) => t.periodType === period.type && t.period === period.value);
}

/** 月ごとの売上高・売上高見込（グラフ用） */
export function monthlySeries(projects: Project[], [start, end]: [Month, Month]) {
  const rows: { month: Month; label: string; sales: number; expected: number }[] = [];
  for (let m = start; m <= end; m = addMonths(m, 1)) {
    const list = projects.filter((p) => p.dueDate && monthOf(p.dueDate) === m);
    const [y, mm] = m.split("-");
    rows.push({ month: m, label: `${y.slice(2)}/${Number(mm)}`, sales: salesOf(list), expected: expectedSalesOf(list) });
    if (rows.length > 120) break; // 念のため上限
  }
  return rows;
}
