import { ExternalLink, FileText, ScrollText } from "lucide-react";
import type { KnowledgeCategory } from "@/lib/types";

export const CATEGORY_ICONS: Record<KnowledgeCategory, typeof FileText> = {
  rule: ScrollText,
  knowledge: FileText,
  external: ExternalLink,
};

export const CATEGORY_STYLES: Record<KnowledgeCategory, string> = {
  rule: "bg-rose-50 text-rose-600",
  knowledge: "bg-brand-50 text-brand-700",
  external: "bg-blue-50 text-blue-600",
};
