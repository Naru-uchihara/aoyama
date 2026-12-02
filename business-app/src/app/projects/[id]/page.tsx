"use client";

import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ProjectForm } from "@/components/ProjectForm";
import { Button, Card, ConfirmDialog, ErrorMessage, Loading, PageHeader, StatusBadge } from "@/components/ui";
import { formatDate, formatDateTime, formatYen } from "@/lib/format";
import { store } from "@/lib/store";
import { STATUS_LABELS, STATUS_ORDER, type ProjectInput } from "@/lib/types";
import { useData } from "@/lib/useData";

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-400">{label}</dt>
      <dd className="mt-1 text-sm text-slate-800">{children}</dd>
    </div>
  );
}

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, error, loading, reload } = useData(async () => {
    const [project, customers] = await Promise.all([store.getProject(id), store.listCustomers()]);
    return { project, customers };
  }, [id]);

  if (loading) return <Loading />;
  if (error) return <ErrorMessage message={error} />;
  const project = data?.project;
  if (!project) {
    return (
      <div className="space-y-4">
        <ErrorMessage message="案件が見つかりません。削除された可能性があります。" />
        <Link href="/projects" className="text-sm text-brand-700 hover:underline">
          案件一覧へ戻る
        </Link>
      </div>
    );
  }
  const customer = data.customers.find((c) => c.id === project.customerId);

  const changeStatus = async (status: ProjectInput["status"]) => {
    setActionError(null);
    try {
      await store.updateProject(project.id, { status });
      await reload();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "更新に失敗しました");
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await store.deleteProject(project.id);
      router.push("/projects");
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "削除に失敗しました");
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <div className="max-w-4xl">
      <Link href="/projects" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-700">
        <ArrowLeft className="size-4" />
        案件一覧
      </Link>
      <PageHeader
        title={project.name}
        action={
          !editing && (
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
          )
        }
      />
      {actionError && <div className="mb-4"><ErrorMessage message={actionError} /></div>}

      {editing ? (
        <Card>
          <ProjectForm
            initial={project}
            customers={data.customers}
            submitLabel="保存する"
            onCancel={() => setEditing(false)}
            onSubmit={async (input) => {
              await store.updateProject(project.id, input);
              await reload();
              setEditing(false);
            }}
          />
        </Card>
      ) : (
        <div className="space-y-5">
          <Card>
            <p className="mb-2 text-xs font-medium text-slate-400">進捗</p>
            <div className="flex flex-wrap items-center gap-2">
              {STATUS_ORDER.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => changeStatus(s)}
                  aria-pressed={project.status === s}
                  className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                    project.status === s
                      ? "border-brand-500 bg-brand-500 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-brand-300"
                  }`}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </Card>
          <Card>
            <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Item label="顧客">
                {customer ? (
                  <Link href={`/customers/${customer.id}`} className="font-semibold text-brand-700 hover:underline">
                    {customer.name}
                  </Link>
                ) : (
                  "顧客未設定"
                )}
              </Item>
              <Item label="進捗">
                <StatusBadge status={project.status} />
              </Item>
              <Item label="担当者">{project.owner || "—"}</Item>
              <Item label="開始日">{formatDate(project.startDate)}</Item>
              <Item label="期限">{formatDate(project.dueDate)}</Item>
              <Item label="最終更新">{formatDateTime(project.updatedAt)}</Item>
              <Item label="売上高（税抜）">
                <span className="text-lg font-bold">{formatYen(project.sales)}</span>
              </Item>
              <Item label="売上高見込（税抜）">
                <span className="text-lg font-bold">{formatYen(project.expectedSales)}</span>
              </Item>
            </dl>
          </Card>
          <Card>
            <p className="mb-2 text-xs font-medium text-slate-400">概要</p>
            <p className="text-sm whitespace-pre-wrap text-slate-700">{project.description || "—"}</p>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={confirming}
        title="案件を削除しますか？"
        message={<>「{project.name}」を削除します。この操作は取り消せません。</>}
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
        busy={busy}
      />
    </div>
  );
}
