"use client";

import { Building2, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CustomerModal, EMPTY_CUSTOMER } from "@/components/CustomerModal";
import { Button, Card, Empty, ErrorMessage, Loading, PageHeader, SearchInput } from "@/components/ui";
import { matches } from "@/lib/format";
import { store } from "@/lib/store";
import { useData } from "@/lib/useData";

export default function CustomersPage() {
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const { data, error, loading, reload } = useData(async () => {
    const [customers, projects] = await Promise.all([store.listCustomers(), store.listProjects()]);
    return { customers, projects };
  });

  const filtered = data?.customers.filter((c) => matches(c.name, query)) ?? [];

  return (
    <div>
      <PageHeader
        title="顧客・案件管理"
        action={
          <Button onClick={() => setCreating(true)} disabled={!data}>
            <Plus className="size-4" />
            新規顧客
          </Button>
        }
      />
      <div className="mb-5">
        <SearchInput value={query} onChange={setQuery} placeholder="顧客名で検索" />
      </div>

      {error && <ErrorMessage message={error} />}
      {loading ? (
        <Loading />
      ) : (
        <Card className="p-0">
          <ul className="divide-y divide-slate-100">
            {filtered.map((c) => {
              const count = data!.projects.filter((p) => p.customerId === c.id).length;
              return (
                <li key={c.id}>
                  <Link href={`/customers/${c.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                      <Building2 className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-slate-800">{c.name}</span>
                      <span className="block text-xs text-slate-500">
                        {[c.industry, c.contactPerson && `担当：${c.contactPerson}`].filter(Boolean).join("　") || "—"}
                      </span>
                    </span>
                    <span className="text-xs text-slate-500">案件 {count}件</span>
                    <ChevronRight className="size-4 text-slate-300" />
                  </Link>
                </li>
              );
            })}
          </ul>
          {filtered.length === 0 && <Empty>{query ? "該当する顧客はありません" : "顧客が登録されていません"}</Empty>}
        </Card>
      )}

      {data && (
        <CustomerModal
          open={creating}
          title="新規顧客の登録"
          submitLabel="登録する"
          initial={EMPTY_CUSTOMER}
          initialProjectIds={[]}
          projects={data.projects}
          customers={data.customers}
          onClose={() => setCreating(false)}
          onSubmit={async (input, projectIds) => {
            await store.createCustomer(input, projectIds);
            await reload();
            setCreating(false);
          }}
        />
      )}
    </div>
  );
}
