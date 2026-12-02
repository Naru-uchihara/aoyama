// 接続情報の有無で、Supabase とデモモード（ブラウザ保存）を切り替える
import type { AuthService, DataStore } from "./types";
import { localAuth, localStore } from "./local";
import { createSupabase, createSupabaseAuth, createSupabaseStore } from "./supabase";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Supabase の接続情報が未設定ならデモモード */
export const isDemoMode = !url || !anonKey;

const supabase = !isDemoMode ? createSupabase(url!, anonKey!) : null;

export const store: DataStore = supabase ? createSupabaseStore(supabase) : localStore;
export const auth: AuthService = supabase ? createSupabaseAuth(supabase) : localAuth;

/** サーバー側の API（/api/…）に本人確認として渡すトークン。デモモードでは null */
export async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
