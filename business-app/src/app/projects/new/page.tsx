"use client";

import { useRouter } from "next/navigation";
import { EMPTY_PROJECT, ProjectForm } from "@/components/ProjectForm";
import { Card, ErrorMessage, Loading, PageHeader } from "@/components/ui";
import { store } from "@/lib/store";
import { useData } from "@/lib/useData";

export default function NewProjectPage() {
  const router = useRouter();
  const { data: customers, error, loading } = useData(() => store.listCustomers());

  return (
    <div className="max-w-3xl">
      <PageHeader title="案件の新規登録" />
      {error && <ErrorMessage message={error} />}
      {loading ? (
        <Loading />
      ) : (
        <Card>
          <ProjectForm
            initial={EMPTY_PROJECT}
            customers={customers ?? []}
            submitLabel="登録する"
            onCancel={() => router.push("/projects")}
            onSubmit={async (input) => {
              const p = await store.createProject(input);
              router.push(`/projects/${p.id}`);
            }}
          />
        </Card>
      )}
    </div>
  );
}
