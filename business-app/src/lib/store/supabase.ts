// Supabase（クラウドDB・認証）を使う実装
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import type { AuthService, DataStore } from "./types";
import type {
  AppUser,
  Customer,
  CustomerInput,
  Knowledge,
  KnowledgeInput,
  Project,
  ProjectInput,
  SalesTarget,
} from "@/lib/types";

type Row = Record<string, unknown>;

// --- 画面側の型（camelCase）と DB の列（snake_case）の変換 ---

const toProject = (r: Row): Project => ({
  id: r.id as string,
  name: r.name as string,
  customerId: (r.customer_id as string | null) ?? null,
  status: r.status as Project["status"],
  owner: (r.owner as string) ?? "",
  startDate: (r.start_date as string | null) ?? null,
  dueDate: (r.due_date as string | null) ?? null,
  sales: r.sales === null ? null : Number(r.sales),
  expectedSales: r.expected_sales === null ? null : Number(r.expected_sales),
  description: (r.description as string) ?? "",
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

const fromProject = (p: Partial<ProjectInput>): Row => {
  const r: Row = {};
  if (p.name !== undefined) r.name = p.name;
  if (p.customerId !== undefined) r.customer_id = p.customerId;
  if (p.status !== undefined) r.status = p.status;
  if (p.owner !== undefined) r.owner = p.owner;
  if (p.startDate !== undefined) r.start_date = p.startDate;
  if (p.dueDate !== undefined) r.due_date = p.dueDate;
  if (p.sales !== undefined) r.sales = p.sales;
  if (p.expectedSales !== undefined) r.expected_sales = p.expectedSales;
  if (p.description !== undefined) r.description = p.description;
  return r;
};

const toCustomer = (r: Row): Customer => ({
  id: r.id as string,
  name: r.name as string,
  industry: (r.industry as string) ?? "",
  contactPerson: (r.contact_person as string) ?? "",
  phone: (r.phone as string) ?? "",
  email: (r.email as string) ?? "",
  postalCode: (r.postal_code as string) ?? "",
  address: (r.address as string) ?? "",
  note: (r.note as string) ?? "",
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

const fromCustomer = (c: Partial<CustomerInput>): Row => {
  const r: Row = {};
  if (c.name !== undefined) r.name = c.name;
  if (c.industry !== undefined) r.industry = c.industry;
  if (c.contactPerson !== undefined) r.contact_person = c.contactPerson;
  if (c.phone !== undefined) r.phone = c.phone;
  if (c.email !== undefined) r.email = c.email;
  if (c.postalCode !== undefined) r.postal_code = c.postalCode;
  if (c.address !== undefined) r.address = c.address;
  if (c.note !== undefined) r.note = c.note;
  return r;
};

const toKnowledge = (r: Row): Knowledge => ({
  id: r.id as string,
  title: r.title as string,
  category: r.category as Knowledge["category"],
  body: (r.body as string) ?? "",
  sourceUrl: (r.source_url as string) ?? "",
  author: (r.author as string) ?? "",
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

const fromKnowledge = (k: Partial<KnowledgeInput>): Row => {
  const r: Row = {};
  if (k.title !== undefined) r.title = k.title;
  if (k.category !== undefined) r.category = k.category;
  if (k.body !== undefined) r.body = k.body;
  if (k.sourceUrl !== undefined) r.source_url = k.sourceUrl;
  if (k.author !== undefined) r.author = k.author;
  return r;
};

const toTarget = (r: Row): SalesTarget => ({
  id: r.id as string,
  periodType: r.period_type as SalesTarget["periodType"],
  period: r.period as string,
  amount: Number(r.amount),
});

// エラーなら例外にする。maybeSingle で該当なしの場合は null が返る
function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export function createSupabaseStore(sb: SupabaseClient): DataStore {
  return {
    async listProjects() {
      return check(await sb.from("projects").select("*").order("created_at")).map(toProject);
    },
    async getProject(id) {
      const r = check(await sb.from("projects").select("*").eq("id", id).maybeSingle());
      return r ? toProject(r) : null;
    },
    async createProject(input) {
      return toProject(check(await sb.from("projects").insert(fromProject(input)).select().single()));
    },
    async updateProject(id, patch) {
      return toProject(
        check(await sb.from("projects").update(fromProject(patch)).eq("id", id).select().single()),
      );
    },
    async deleteProject(id) {
      check(await sb.from("projects").delete().eq("id", id));
    },

    async listCustomers() {
      return check(await sb.from("customers").select("*").order("created_at")).map(toCustomer);
    },
    async getCustomer(id) {
      const r = check(await sb.from("customers").select("*").eq("id", id).maybeSingle());
      return r ? toCustomer(r) : null;
    },
    async createCustomer(input, projectIds) {
      const c = toCustomer(
        check(await sb.from("customers").insert(fromCustomer(input)).select().single()),
      );
      if (projectIds.length) {
        const linked = await sb.from("projects").update({ customer_id: c.id }).in("id", projectIds);
        if (linked.error) {
          // 案件の紐づけに失敗したら、作成した顧客を取り消して再登録時の重複を防ぐ
          await sb.from("customers").delete().eq("id", c.id);
          throw new Error(linked.error.message);
        }
      }
      return c;
    },
    async updateCustomer(id, patch, projectIds) {
      const c = toCustomer(
        check(await sb.from("customers").update(fromCustomer(patch)).eq("id", id).select().single()),
      );
      if (projectIds) {
        let unlink = sb.from("projects").update({ customer_id: null }).eq("customer_id", id);
        if (projectIds.length) unlink = unlink.not("id", "in", `(${projectIds.join(",")})`);
        check(await unlink);
        if (projectIds.length) {
          check(await sb.from("projects").update({ customer_id: id }).in("id", projectIds));
        }
      }
      return c;
    },
    async deleteCustomer(id) {
      // 外部キーの on delete set null により、紐づく案件は顧客未設定になる
      check(await sb.from("customers").delete().eq("id", id));
    },

    async listKnowledge() {
      return check(await sb.from("knowledge").select("*").order("updated_at", { ascending: false })).map(
        toKnowledge,
      );
    },
    async getKnowledge(id) {
      const r = check(await sb.from("knowledge").select("*").eq("id", id).maybeSingle());
      return r ? toKnowledge(r) : null;
    },
    async createKnowledge(input) {
      return toKnowledge(check(await sb.from("knowledge").insert(fromKnowledge(input)).select().single()));
    },
    async updateKnowledge(id, patch) {
      return toKnowledge(
        check(await sb.from("knowledge").update(fromKnowledge(patch)).eq("id", id).select().single()),
      );
    },
    async deleteKnowledge(id) {
      check(await sb.from("knowledge").delete().eq("id", id));
    },

    async listTargets() {
      return check(await sb.from("sales_targets").select("*")).map(toTarget);
    },
    async saveTarget(periodType, period, amount) {
      if (amount === null) {
        check(await sb.from("sales_targets").delete().eq("period_type", periodType).eq("period", period));
      } else {
        check(
          await sb
            .from("sales_targets")
            .upsert({ period_type: periodType, period, amount }, { onConflict: "period_type,period" }),
        );
      }
    },
  };
}

const toUser = (u: User | null | undefined): AppUser | null =>
  u
    ? {
        id: u.id,
        email: u.email ?? "",
        name: (u.user_metadata?.display_name as string | undefined) ?? "",
        avatarUrl: (u.user_metadata?.avatar_url as string | undefined) ?? null,
      }
    : null;

/** アイコン画像の保存先（Storage のバケット） */
const AVATAR_BUCKET = "avatars";

export function createSupabaseAuth(sb: SupabaseClient): AuthService {
  return {
    async getUser() {
      const { data } = await sb.auth.getSession();
      return toUser(data.session?.user);
    },
    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error("メールアドレスまたはパスワードが正しくありません");
    },
    async signOut() {
      await sb.auth.signOut();
    },
    async setPassword(password) {
      const { error } = await sb.auth.updateUser({ password });
      if (error) throw new Error(error.message);
    },
    async updateProfile({ name, avatar }) {
      const { data: current } = await sb.auth.getUser();
      if (!current.user) throw new Error("ログインし直してください");
      const uid = current.user.id;
      const path = `${uid}/avatar.jpg`;
      let avatarUrl = (current.user.user_metadata?.avatar_url as string | undefined) ?? null;

      if (avatar) {
        const { error } = await sb.storage
          .from(AVATAR_BUCKET)
          .upload(path, avatar, { upsert: true, contentType: avatar.type || "image/jpeg" });
        if (error) throw new Error(`画像のアップロードに失敗しました：${error.message}`);
        // 同じファイル名で上書きするため、キャッシュされた古い画像が出ないよう版を付ける
        const { data } = sb.storage.from(AVATAR_BUCKET).getPublicUrl(path);
        avatarUrl = `${data.publicUrl}?v=${Date.now()}`;
      } else if (avatar === null) {
        await sb.storage.from(AVATAR_BUCKET).remove([path]);
        avatarUrl = null;
      }

      const { data, error } = await sb.auth.updateUser({
        data: { display_name: name, avatar_url: avatarUrl },
      });
      if (error || !data.user) throw new Error(error?.message ?? "保存に失敗しました");
      return toUser(data.user)!;
    },
    async changeEmail(newEmail, currentPassword) {
      const { data: current } = await sb.auth.getUser();
      if (!current.user?.email) throw new Error("ログインし直してください");
      // 現在のパスワードで本人確認する
      const { error: authError } = await sb.auth.signInWithPassword({
        email: current.user.email,
        password: currentPassword,
      });
      if (authError) throw new Error("現在のパスワードが正しくありません");

      const { data, error } = await sb.auth.updateUser(
        { email: newEmail },
        { emailRedirectTo: `${window.location.origin}/projects` },
      );
      if (error) throw new Error(`メールアドレスの変更に失敗しました：${error.message}`);
      return { pending: data.user?.email !== newEmail };
    },
    onChange(callback) {
      const { data } = sb.auth.onAuthStateChange((_event, session) => callback(toUser(session?.user)));
      return () => data.subscription.unsubscribe();
    },
  };
}

export function createSupabase(url: string, anonKey: string) {
  return createClient(url, anonKey);
}
