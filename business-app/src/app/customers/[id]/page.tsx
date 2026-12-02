"use client";

import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CustomerModal } from "@/components/CustomerModal";
import { Button, Card, ConfirmDialog, Empty, ErrorMessage, Loading, PageHeader, StatusBadge } from "@/components/ui";
import { formatDate, formatYen } from "@/lib/format";
import { salesOf } from "@/lib/kpi";
import { store } from "@/lib/store";
import { useData } from "@/lib/useData";

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-400">{label}</dt>
      <dd className="mt-1 text-sm break-words text-slate-800">{children || "—"}</dd>
    </div>
  );
}

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, error, loading, reload } = useData(async () => {
    const [customer, customers, projects] = await Promise.all([
      store.getCustomer(id),
      store.listCustomers(),
      store.listProjects(),
    ]);
    return { customer, customers, projects };
  }, [id]);

  if (loading) return <Loading />;
  if (error) return <ErrorMessage message={error} />;
  const customer = data?.customer;
  if (!customer) {
    return (
      <div className="space-y-4">
        <ErrorMessage message="顧客が見つかりません。削除された可能性があります。" />
        <Link href="/customers" className="text-sm text-brand-700 hover:underline">
          顧客一覧へ戻る
        </Link>
      </div>
    );
  }
  const related = data.projects.filter((p) => p.customerId === customer.id);

  const remove = async () => {
    setBusy(true);
    try {
      await store.deleteCustomer(customer.id);
      router.push("/customers");
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "削除に失敗しました");
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <div className="max-w-5xl">
      <Link href="/customers" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-700">
        <ArrowLeft className="size-4" />
        顧客一覧
      </Link>
      <PageHeader
        title={customer.name}
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setEditing(true)}>
              <Pencil className="size-4" />
              編集
            </Button>
            <Button variant="danger" onClick={() => setConfirming(true)}>
              <Trash2 className="size-4" />
              削除
            </Button>
          </div>
        }
      />
      {actionError && <div className="mb-4"><ErrorMessage message={actionError} /></div>}

      <div className="space-y-5">
        <Card>
          <h2 className="mb-4 font-bold text-slate-700">顧客情報</h2>
          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Item label="業種">{customer.industry}</Item>
            <Item label="先方担当者名">{customer.contactPerson}</Item>
            <Item label="電話番号">{customer.phone}</Item>
            <Item label="メールアドレス">
              {customer.email && (
                <a href={`mailto:${customer.email}`} className="text-brand-700 hover:underline">
                  {customer.email}
                </a>
              )}
            </Item>
            <Item label="住所">
              {(customer.postalCode || customer.address) &&
                [customer.postalCode && `〒${customer.postalCode}`, customer.address].filter(Boolean).join(" ")}
            </Item>
            <Item label="確定売上高（累計・税抜）">{formatYen(salesOf(related))}</Item>
          </dl>
          {customer.note && (
            <div className="mt-5">
              <p className="text-xs font-medium text-slate-400">備考</p>
              <p className="mt-1 text-sm whitespace-pre-wrap text-slate-700">{customer.note}</p>
            </div>
          )}
        </Card>

        <Card className="p-0">
          <h2 className="px-5 pt-5 pb-3 font-bold text-slate-700">関わっている案件（{related.length}件）</h2>
          {related.length === 0 ? (
            <Empty>紐づいている案件はありません</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs text-slate-500">
                  <tr>
                    <th className="px-5 py-2 font-medium">案件名</th>
                    <th className="px-5 py-2 font-medium">進捗</th>
                    <th className="px-5 py-2 font-medium">期限</th>
                    <th className="px-5 py-2 text-right font-medium">売上高</th>
                    <th className="px-5 py-2 text-right font-medium">売上高見込</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {related.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <Link href={`/projects/${p.id}`} className="font-semibold text-brand-700 hover:underline">
                          {p.name}
                        </Link>
                      </td>
                      <td className="px-5 py-3"><StatusBadge status={p.status} /></td>
                      <td className="px-5 py-3 text-slate-600">{formatDate(p.dueDate)}</td>
                      <td className="px-5 py-3 text-right">{formatYen(p.sales)}</td>
                      <td className="px-5 py-3 text-right">{formatYen(p.expectedSales)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <CustomerModal
        open={editing}
        title="顧客情報の編集"
        submitLabel="保存する"
        initial={customer}
        initialProjectIds={related.map((p) => p.id)}
        selfId={customer.id}
        projects={data.projects}
        customers={data.customers}
        onClose={() => setEditing(false)}
        onSubmit={async (input, projectIds) => {
          await store.updateCustomer(customer.id, input, projectIds);
          await reload();
          setEditing(false);
        }}
      />
      <ConfirmDialog
        open={confirming}
        title="顧客を削除しますか？"
        message={
          <>
            「{customer.name}」を削除します。この操作は取り消せません。
            {related.length > 0 && (
              <>
                <br />
                紐づいている案件（{related.length}件）は削除されず、顧客未設定になります。
              </>
            )}
          </>
        }
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
        busy={busy}
      />
    </div>
  );
}
