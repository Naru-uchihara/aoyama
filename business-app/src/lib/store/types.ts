import type {
  AppUser,
  Customer,
  CustomerInput,
  Knowledge,
  KnowledgeInput,
  PeriodType,
  ProfileInput,
  Project,
  ProjectInput,
  SalesTarget,
} from "@/lib/types";

/** データ保存先（Supabase／デモ用のブラウザ保存）に共通する操作 */
export interface DataStore {
  listProjects(): Promise<Project[]>;
  getProject(id: string): Promise<Project | null>;
  createProject(input: ProjectInput): Promise<Project>;
  updateProject(id: string, patch: Partial<ProjectInput>): Promise<Project>;
  deleteProject(id: string): Promise<void>;

  listCustomers(): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | null>;
  /** 顧客を登録し、projectIds の案件をこの顧客に紐づける */
  createCustomer(input: CustomerInput, projectIds: string[]): Promise<Customer>;
  /** 顧客を更新する。projectIds を渡すと紐づく案件をその内容に置き換える */
  updateCustomer(id: string, patch: Partial<CustomerInput>, projectIds?: string[]): Promise<Customer>;
  /** 顧客を削除する。紐づいていた案件は残し、顧客未設定にする */
  deleteCustomer(id: string): Promise<void>;

  listKnowledge(): Promise<Knowledge[]>;
  getKnowledge(id: string): Promise<Knowledge | null>;
  createKnowledge(input: KnowledgeInput): Promise<Knowledge>;
  updateKnowledge(id: string, patch: Partial<KnowledgeInput>): Promise<Knowledge>;
  deleteKnowledge(id: string): Promise<void>;

  listTargets(): Promise<SalesTarget[]>;
  /** 期間の売上目標を登録・更新する（amount が null なら削除） */
  saveTarget(periodType: PeriodType, period: string, amount: number | null): Promise<void>;
}

export interface AuthService {
  getUser(): Promise<AppUser | null>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  /** 招待メールから来た利用者がパスワードを設定する */
  setPassword(password: string): Promise<void>;
  /** 表示名・アイコン画像を更新し、更新後の利用者情報を返す */
  updateProfile(input: ProfileInput): Promise<AppUser>;
  /**
   * 現在のパスワードで本人確認してからメールアドレスを変更する。
   * 確認メールのリンクを開くまで変更が保留される場合は pending: true を返す
   */
  changeEmail(newEmail: string, currentPassword: string): Promise<{ pending: boolean }>;
  onChange(callback: (user: AppUser | null) => void): () => void;
}
