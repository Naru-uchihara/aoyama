"use client";

import { useRouter } from "next/navigation";
import { EMPTY_KNOWLEDGE, KnowledgeForm } from "@/components/KnowledgeForm";
import { Card, PageHeader } from "@/components/ui";
import { store } from "@/lib/store";

export default function NewKnowledgePage() {
  const router = useRouter();
  return (
    <div className="max-w-3xl">
      <PageHeader title="ナレッジの新規追加" />
      <Card>
        <KnowledgeForm
          initial={EMPTY_KNOWLEDGE}
          submitLabel="追加する"
          onCancel={() => router.push("/knowledge")}
          onSubmit={async (input) => {
            const k = await store.createKnowledge(input);
            router.push(`/knowledge/${k.id}`);
          }}
        />
      </Card>
    </div>
  );
}
