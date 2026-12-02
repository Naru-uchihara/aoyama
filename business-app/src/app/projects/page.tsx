"use client";

import { CalendarDays, Plus, User } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, Empty, ErrorMessage, Loading, PageHeader, SearchInput } from "@/components/ui";
import { formatDate, formatYen, matches } from "@/lib/format";
import { store } from "@/lib/store";
import { STATUS_LABELS, STATUS_ORDER, type ProjectStatus } from "@/lib/types";
import { useData } from "@/lib/useData";
import { useRouter } from "next/navigation";

const COLUMN_STYLES: Record<ProjectStatus, string> = {
  not_started: "border-t-slate-400",
  in_progress: "border-t-amber-400",
  done: "border-t-brand-500",
};

export default function ProjectsPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const { data, error, loading } = useData(async () => {
    const [projects, customers] = await Promise.all([store.listProjects(), store.listCustomers()]);
    return { projects, customers };
  });

  const customerName = (id: string | null) => data?.customers.find((c) => c.id === id)?.name ?? "顧客未設定";
  const filtered = data?.projects.filter((p) => matches(p.name, query)) ?? [];

  return (
    <div>
      <PageHeader
        title="案件一覧"
        action={
          <Button onClick={() => router.push("/projects/new")}>
            <Plus className="size-4" />
            新規登録
          </Button>
        }
      />
      <div className="mb-5">
        <SearchInput value={query} onChange={setQuery} placeholder="案件名で検索" />
      </div>

      {error && <ErrorMessage message={error} />}
      {loading ? (
        <Loading />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {STATUS_ORDER.map((status) => {
            const items = filtered.filter((p) => p.status === status);
            return (
              <section
                key={status}
                aria-label={STATUS_LABELS[status]}
                className={`rounded-xl border border-t-4 border-slate-200 bg-slate-100/70 p-3 ${COLUMN_STYLES[status]}`}
              >
                <h2 className="mb-3 flex items-center justify-between px-1 text-sm font-bold text-slate-700">
                  {STATUS_LABELS[status]}
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-500">{items.length}件</span>
                </h2>
                <ul className="space-y-2">
                  {items.map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/projects/${p.id}`}
                        className="block rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:border-brand-300 hover:shadow"
                      >
                        <p className="font-semibold text-slate-800">{p.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{customerName(p.customerId)}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <User className="size-3.5" />
                            {p.owner || "—"}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="size-3.5" />
                            期限 {formatDate(p.dueDate)}
                          </span>
                          <span className="ml-auto font-semibold text-slate-700">
                            {formatYen(p.status === "done" ? p.sales : p.expectedSales)}
                          </span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
                {items.length === 0 && <Empty>{query ? "該当する案件はありません" : "案件はありません"}</Empty>}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
