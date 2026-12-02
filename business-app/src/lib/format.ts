export function formatYen(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `¥${value.toLocaleString("ja-JP")}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const [y, m, d] = value.slice(0, 10).split("-");
  return `${y}/${m}/${d}`;
}

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** 文字列に検索語が含まれるか（大文字小文字・全角半角の英数字を区別しない） */
export function matches(text: string, query: string): boolean {
  const norm = (s: string) =>
    s
      .normalize("NFKC")
      .toLowerCase()
      .trim();
  const q = norm(query);
  return q === "" || norm(text).includes(q);
}
