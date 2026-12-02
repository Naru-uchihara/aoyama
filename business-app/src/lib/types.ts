// アプリ全体で使うデータ型の定義

export type ProjectStatus = "not_started" | "in_progress" | "done";

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  not_started: "未着手",
  in_progress: "進行中",
  done: "完了",
};

export const STATUS_ORDER: ProjectStatus[] = ["not_started", "in_progress", "done"];

/** 案件 */
export type Project = {
  id: string;
  name: string;
  customerId: string | null;
  status: ProjectStatus;
  owner: string;
  startDate: string | null; // YYYY-MM-DD
  dueDate: string | null; // YYYY-MM-DD（売上の計上月の基準）
  sales: number | null; // 売上高（税抜・円）
  expectedSales: number | null; // 売上高見込（税抜・円）
  description: string;
  createdAt: string;
  updatedAt: string;
};

export type ProjectInput = Omit<Project, "id" | "createdAt" | "updatedAt">;

/** 顧客 */
export type Customer = {
  id: string;
  name: string;
  industry: string;
  contactPerson: string;
  phone: string;
  email: string;
  postalCode: string; // 123-4567 の形式
  address: string;
  note: string;
  createdAt: string;
  updatedAt: string;
};

export type CustomerInput = Omit<Customer, "id" | "createdAt" | "updatedAt">;

export type KnowledgeCategory = "rule" | "knowledge" | "external";

export const CATEGORY_LABELS: Record<KnowledgeCategory, string> = {
  rule: "社内規則",
  knowledge: "ナレッジ",
  external: "外部情報",
};

/** ナレッジ */
export type Knowledge = {
  id: string;
  title: string;
  category: KnowledgeCategory;
  body: string;
  sourceUrl: string;
  author: string;
  createdAt: string;
  updatedAt: string;
};

export type KnowledgeInput = Omit<Knowledge, "id" | "createdAt" | "updatedAt">;

export type PeriodType = "year" | "quarter" | "month";

/** 売上目標。period は 2026（年度）/ 2026-Q1（四半期）/ 2026-04（月） */
export type SalesTarget = {
  id: string;
  periodType: PeriodType;
  period: string;
  amount: number;
};

export type AppUser = {
  id: string;
  email: string;
  /** 表示名（未設定なら空文字） */
  name: string;
  /** アイコン画像のURL（未設定なら null） */
  avatarUrl: string | null;
};

/** プロフィール更新の入力。avatar は新しい画像、null で削除、省略で変更なし */
export type ProfileInput = {
  name: string;
  avatar?: Blob | null;
};
