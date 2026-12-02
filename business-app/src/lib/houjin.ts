// 法人番号API（国税庁）で法人を検索する。実際の呼び出しはサーバー（/api/houjin）経由
import { getAccessToken } from "@/lib/store";

export type HoujinResult = {
  corporateNumber: string;
  name: string;
  furigana: string;
  postalCode: string; // 123-4567 の形式（不明なら空文字）
  address: string;
};

/** 利用規約（第6条）で表示が義務付けられている文言 */
export const HOUJIN_CREDIT =
  "このサービスは、国税庁法人番号システムWeb-API機能を利用して取得した情報をもとに作成しているが、サービスの内容は国税庁によって保証されたものではない";

/** 法人名（部分一致）または13桁の法人番号で検索する */
export async function searchHoujin(query: string): Promise<{ count: number; results: HoujinResult[] }> {
  const token = await getAccessToken();
  let res: Response;
  try {
    res = await fetch(`/api/houjin?q=${encodeURIComponent(query)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new Error("法人の検索に失敗しました。通信状況を確認してください");
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string; count?: number; results?: HoujinResult[] };
  if (!res.ok) throw new Error(body.error ?? "法人の検索に失敗しました");
  return { count: body.count ?? 0, results: body.results ?? [] };
}
