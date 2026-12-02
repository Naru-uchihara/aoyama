// デモモード用：データをこのブラウザの localStorage に保存する実装
// （Supabase の接続情報が未設定のときに使われる）
import type { AuthService, DataStore } from "./types";
import type {
  AppUser,
  Customer,
  Knowledge,
  Project,
  SalesTarget,
} from "@/lib/types";
import { createSeedData } from "./seed";

const KEY = "aoyama-demo-data-v2"; // 初期データを変えたら番号を上げる（古い保存データを読み直させる）

type Db = {
  projects: Project[];
  customers: Customer[];
  knowledge: Knowledge[];
  targets: SalesTarget[];
};

function load(): Db {
  const raw = localStorage.getItem(KEY);
  if (raw) return JSON.parse(raw) as Db;
  const seed = createSeedData();
  save(seed);
  return seed;
}

function save(db: Db) {
  localStorage.setItem(KEY, JSON.stringify(db));
}

const now = () => new Date().toISOString();
const newId = () => crypto.randomUUID();

function mustFind<T extends { id: string }>(list: T[], id: string): T {
  const item = list.find((x) => x.id === id);
  if (!item) throw new Error("データが見つかりません");
  return item;
}

export const localStore: DataStore = {
  async listProjects() {
    return load().projects;
  },
  async getProject(id) {
    return load().projects.find((p) => p.id === id) ?? null;
  },
  async createProject(input) {
    const db = load();
    const p: Project = { ...input, id: newId(), createdAt: now(), updatedAt: now() };
    db.projects.push(p);
    save(db);
    return p;
  },
  async updateProject(id, patch) {
    const db = load();
    const p = mustFind(db.projects, id);
    Object.assign(p, patch, { updatedAt: now() });
    save(db);
    return p;
  },
  async deleteProject(id) {
    const db = load();
    db.projects = db.projects.filter((p) => p.id !== id);
    save(db);
  },

  async listCustomers() {
    return load().customers;
  },
  async getCustomer(id) {
    return load().customers.find((c) => c.id === id) ?? null;
  },
  async createCustomer(input, projectIds) {
    const db = load();
    const c: Customer = { ...input, id: newId(), createdAt: now(), updatedAt: now() };
    db.customers.push(c);
    for (const p of db.projects) {
      if (projectIds.includes(p.id)) {
        p.customerId = c.id;
        p.updatedAt = now();
      }
    }
    save(db);
    return c;
  },
  async updateCustomer(id, patch, projectIds) {
    const db = load();
    const c = mustFind(db.customers, id);
    Object.assign(c, patch, { updatedAt: now() });
    if (projectIds) {
      for (const p of db.projects) {
        if (projectIds.includes(p.id)) {
          p.customerId = id;
          p.updatedAt = now();
        } else if (p.customerId === id) {
          p.customerId = null;
          p.updatedAt = now();
        }
      }
    }
    save(db);
    return c;
  },
  async deleteCustomer(id) {
    const db = load();
    db.customers = db.customers.filter((c) => c.id !== id);
    for (const p of db.projects) if (p.customerId === id) p.customerId = null;
    save(db);
  },

  async listKnowledge() {
    return load().knowledge;
  },
  async getKnowledge(id) {
    return load().knowledge.find((k) => k.id === id) ?? null;
  },
  async createKnowledge(input) {
    const db = load();
    const k: Knowledge = { ...input, id: newId(), createdAt: now(), updatedAt: now() };
    db.knowledge.push(k);
    save(db);
    return k;
  },
  async updateKnowledge(id, patch) {
    const db = load();
    const k = mustFind(db.knowledge, id);
    Object.assign(k, patch, { updatedAt: now() });
    save(db);
    return k;
  },
  async deleteKnowledge(id) {
    const db = load();
    db.knowledge = db.knowledge.filter((k) => k.id !== id);
    save(db);
  },

  async listTargets() {
    return load().targets;
  },
  async saveTarget(periodType, period, amount) {
    const db = load();
    db.targets = db.targets.filter((t) => !(t.periodType === periodType && t.period === period));
    if (amount !== null) db.targets.push({ id: newId(), periodType, period, amount });
    save(db);
  },
};

const DEMO_USER: AppUser = { id: "demo", email: "demo@example.com" };

/** デモモードでは常にデモ利用者としてログイン済みとして扱う */
export const localAuth: AuthService = {
  async getUser() {
    return DEMO_USER;
  },
  async signIn() {},
  async signOut() {},
  async setPassword() {},
  onChange() {
    return () => {};
  },
};
