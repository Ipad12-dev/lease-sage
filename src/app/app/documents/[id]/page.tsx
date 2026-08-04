import { notFound } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { DocumentRecord } from "@/lib/types";
import { DocumentView } from "@/components/document-view";

export const dynamic = "force-dynamic";

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const admin = createAdminClient();
  const { data: doc } = await admin
    .from("documents")
    .select("*")
    .eq("id", id)
    .single();

  if (!doc || doc.user_id !== user!.id) {
    notFound();
  }

  const document = doc as unknown as DocumentRecord;
  return <DocumentView document={document} />;
}