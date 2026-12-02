"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CATEGORY_ICONS, CATEGORY_STYLES } from "@/components/knowledgeStyles";
import { Button, Card, Empty, ErrorMessage, Loading, PageHeader, SearchInput } from "@/components/ui";
import { formatDateTime, matches } from "@/lib/format";
import { store } from "@/lib/store";
import { CATEGORY_LABELS, type KnowledgeCategory } from "@/lib/types";
import { useData } from "@/lib/useData";

export default function KnowledgePage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<KnowledgeCategory | "all">("all");
  const { data, error, loading } = useData(() => store.listKnowledge());

  const filtered =
    data
      ?.filter((k) => category === "all" || k.category === category)
      .filter((k) => matches(`${k.title}\n${k.body}`, query))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) ?? [];

  const tabs: { value: KnowledgeCategory | "all"; label: string }[] = [
    { value: "all", label: "すべて" },
    ...(Object.keys(CATEGORY_LABELS) as KnowledgeCategory[]).map((c) => ({ value: c, label: CATEGORY_LABELS[c] })),
  ];

  return (
    <div>
      <PageHeader
        title="ナレッジ・外部情報"
        action={
          <Button onClick={() => router.push("/knowledge/new")}>
            <Plus className="size-4" />
            新規追加
          </Button>
        }
      />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <SearchInput value={query} onChange={setQuery} placeholder="タイトル・本文で検索" />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="カテゴリ">
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setCategory(t.value)}
              aria-pressed={category === t.value}
              className={`rounded-full border px-3 py-1 text-sm font-semibold ${
                category === t.value
                  ? "border-brand-500 bg-brand-500 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-brand-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorMessage message={error} />}
      {loading ? (
        <Loading />
      ) : (
        <Card className="p-0">
          <ul className="divide-y divide-slate-100">
            {filtered.map((k) => {
              const Icon = CATEGORY_ICONS[k.category];
              return (
                <li key={k.id}>
                  <Link href={`/knowledge/${k.id}`} className="flex items-start gap-4 px-5 py-4 hover:bg-slate-50">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${CATEGORY_STYLES[k.category]}`}>
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-800">{k.title}</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${CATEGORY_STYLES[k.category]}`}>
                          {CATEGORY_LABELS[k.category]}
                        </span>
                      </span>
                      <span className="mt-1 line-clamp-1 text-sm text-slate-500">{k.body}</span>
                    </span>
                    <span className="hidden shrink-0 text-xs text-slate-400 sm:block">
                      {k.author && `${k.author}・`}
                      {formatDateTime(k.updatedAt)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {filtered.length === 0 && <Empty>{query ? "該当するナレッジはありません" : "ナレッジはまだありません"}</Empty>}
        </Card>
      )}
    </div>
  );
}
