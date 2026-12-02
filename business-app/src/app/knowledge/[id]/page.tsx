"use client";

import { ArrowLeft, ExternalLink, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { KnowledgeForm } from "@/components/KnowledgeForm";
import { Button, Card, ConfirmDialog, ErrorMessage, Loading, PageHeader } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { store } from "@/lib/store";
import { CATEGORY_LABELS } from "@/lib/types";
import { useData } from "@/lib/useData";
import { CATEGORY_STYLES } from "@/components/knowledgeStyles";

export default function KnowledgeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { data: item, error, loading, reload } = useData(() => store.getKnowledge(id), [id]);

  if (loading) return <Loading />;
  if (error) return <ErrorMessage message={error} />;
  if (!item) {
    return (
      <div className="space-y-4">
        <ErrorMessage message="ナレッジが見つかりません。削除された可能性があります。" />
        <Link href="/knowledge" className="text-sm text-brand-700 hover:underline">
          ナレッジ一覧へ戻る
        </Link>
      </div>
    );
  }

  const remove = async () => {
    setBusy(true);
    try {
      await store.deleteKnowledge(item.id);
      router.push("/knowledge");
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "削除に失敗しました");
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <div className="max-w-4xl">
      <Link href="/knowledge" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-700">
        <ArrowLeft className="size-4" />
        ナレッジ一覧
      </Link>
      <PageHeader
        title={editing ? "ナレッジの編集" : item.title}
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
          <KnowledgeForm
            initial={item}
            submitLabel="保存する"
            onCancel={() => setEditing(false)}
            onSubmit={async (input) => {
              await store.updateKnowledge(item.id, input);
              await reload();
              setEditing(false);
            }}
          />
        </Card>
      ) : (
        <Card>
          <div className="mb-5 flex flex-wrap items-center gap-3 border-b border-slate-100 pb-4 text-xs text-slate-500">
            <span className={`rounded-full px-2.5 py-0.5 font-semibold ${CATEGORY_STYLES[item.category]}`}>
              {CATEGORY_LABELS[item.category]}
            </span>
            {item.author && <span>作成者：{item.author}</span>}
            <span>更新：{formatDateTime(item.updatedAt)}</span>
          </div>
          {item.sourceUrl && (
            <a
              href={item.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-5 inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold break-all text-blue-700 hover:bg-blue-100"
            >
              <ExternalLink className="size-4 shrink-0" />
              {item.sourceUrl}
            </a>
          )}
          <div className="text-[15px] leading-relaxed whitespace-pre-wrap text-slate-700">{item.body}</div>
        </Card>
      )}

      <ConfirmDialog
        open={confirming}
        title="ナレッジを削除しますか？"
        message={<>「{item.title}」を削除します。この操作は取り消せません。</>}
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
        busy={busy}
      />
    </div>
  );
}
