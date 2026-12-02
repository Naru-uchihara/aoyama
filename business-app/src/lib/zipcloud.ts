// zipcloud 郵便番号検索API（無料・登録不要）で郵便番号から住所を調べる
// https://zipcloud.ibsnet.co.jp/doc/api

type ZipcloudResponse = {
  status: number;
  message: string | null;
  results: { address1: string; address2: string; address3: string }[] | null;
};

/** 全角数字やハイフンを含む入力から数字だけを取り出す（例：「１０５－０００１」→「1050001」） */
export function postalDigits(value: string): string {
  return value.normalize("NFKC").replace(/\D/g, "");
}

/** 7桁なら 123-4567 の形にそろえる。それ以外は入力のまま返す */
export function formatPostalCode(value: string): string {
  const d = postalDigits(value);
  return d.length === 7 ? `${d.slice(0, 3)}-${d.slice(3)}` : value.trim();
}

/** 郵便番号（7桁）から住所（都道府県＋市区町村＋町域）を返す。見つからなければ null */
export async function searchAddress(postalCode: string): Promise<string | null> {
  const digits = postalDigits(postalCode);
  if (digits.length !== 7) throw new Error("郵便番号は7桁で入力してください");

  let data: ZipcloudResponse;
  try {
    const res = await fetch(`https://zipcloud.ibsnet.co.jp/api/search?zipcode=${digits}`);
    data = (await res.json()) as ZipcloudResponse;
  } catch {
    throw new Error("住所の検索に失敗しました。通信状況を確認してください");
  }
  if (data.status !== 200) throw new Error(data.message ?? "住所の検索に失敗しました");

  const r = data.results?.[0];
  return r ? `${r.address1}${r.address2}${r.address3}` : null;
}
