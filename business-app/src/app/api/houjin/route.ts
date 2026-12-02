// 国税庁 法人番号システム Web-API（Ver.4）で法人を検索するサーバー側の窓口
// アプリケーションIDをブラウザに出さないため、ここを経由して呼び出す（利用規約で第三者への開示が禁止）
import { createClient } from "@supabase/supabase-js";
import { parseCorporations } from "@/lib/houjinXml";

const API_BASE = "https://api.houjin-bangou.nta.go.jp/4";

const json = (body: unknown, status = 200) => Response.json(body, { status });

/** Supabase 接続時はログイン中のユーザーだけが使えるようにする（無関係な大量アクセスを防ぐ） */
async function isAllowed(request: Request): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return true; // デモモード
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return false;
  const { data, error } = await createClient(url, anonKey).auth.getUser(token);
  return !error && !!data.user;
}

export async function GET(request: Request) {
  const appId = process.env.HOUJIN_BANGOU_APP_ID;
  if (!appId) {
    return json({ error: "法人番号APIのアプリケーションIDが未設定のため、法人検索は使えません" }, 503);
  }
  if (!(await isAllowed(request))) return json({ error: "ログインしてから検索してください" }, 401);

  const q = (new URL(request.url).searchParams.get("q") ?? "").normalize("NFKC").trim();
  if (!q) return json({ error: "法人名または法人番号を入力してください" }, 400);

  // 13桁の数字なら法人番号で、それ以外は法人名（部分一致・閉鎖済みは除く）で検索する
  const digits = q.replace(/[-\s]/g, "");
  const params = new URLSearchParams({ id: appId, type: "12" });
  let endpoint: string;
  if (/^\d{13}$/.test(digits)) {
    endpoint = "num";
    params.set("number", digits);
  } else {
    endpoint = "name";
    params.set("name", q);
    params.set("mode", "2");
    params.set("close", "0");
  }

  try {
    const res = await fetch(`${API_BASE}/${endpoint}?${params}`, { cache: "no-store" });
    const xml = await res.text();
    if (!res.ok || !xml.includes("<corporations")) {
      return json({ error: "法人番号APIから正しい応答がありませんでした。時間をおいて試してください" }, 502);
    }
    return json(parseCorporations(xml));
  } catch {
    return json({ error: "法人番号APIに接続できませんでした" }, 502);
  }
}
