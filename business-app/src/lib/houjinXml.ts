// 法人番号API（Ver.4）の XML 応答を読み取る（サーバー側で使用）
import type { HoujinResult } from "@/lib/houjin";

const MAX_RESULTS = 20;

/** XML から指定した要素の中身を取り出す（なければ空文字） */
function tag(xml: string, name: string): string {
  const m = xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? decodeXml(m[1].trim()) : "";
}

function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

export function parseCorporations(xml: string): { count: number; results: HoujinResult[] } {
  const blocks = xml.match(/<corporation>[\s\S]*?<\/corporation>/g) ?? [];
  const results = blocks
    .filter((b) => tag(b, "hihyoji") !== "1") // 検索対象除外の法人は出さない
    .map((b) => {
      const zip = tag(b, "postCode");
      return {
        corporateNumber: tag(b, "corporateNumber"),
        name: tag(b, "name"),
        furigana: tag(b, "furigana"),
        postalCode: /^\d{7}$/.test(zip) ? `${zip.slice(0, 3)}-${zip.slice(3)}` : "",
        address: `${tag(b, "prefectureName")}${tag(b, "cityName")}${tag(b, "streetNumber")}`,
      };
    });
  return { count: Number(tag(xml, "count")) || results.length, results: results.slice(0, MAX_RESULTS) };
}
