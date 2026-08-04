import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { DocumentRecord } from "@/lib/types";
import { formatDate } from "@/lib/utils";

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  processing: "Analyzing…",
  completed: "Completed",
  failed: "Failed",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const admin = createAdminClient();
  const { data: documents } = await admin
    .from("documents")
    .select("*")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false })
    .limit(20);

  const docs = (documents ?? []) as unknown as DocumentRecord[];

  return (
    <div>
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">My documents</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Upload a lease or rental agreement to get it reviewed.
          </p>
        </div>
        <Link
          href="/app/upload"
          className="rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700"
        >
          + Upload lease
        </Link>
      </div>

      {docs.length === 0 ? (
        <div className="mt-12 rounded-2xl border-2 border-dashed border-zinc-200 bg-white p-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-2xl">
            📄
          </div>
          <h2 className="mt-4 text-lg font-semibold text-zinc-900">No documents yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-500">
            Upload your first lease agreement and get an instant AI risk report — including
            your real move-in cost and a negotiation email.
          </p>
          <Link
            href="/app/upload"
            className="mt-6 inline-block rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700"
          >
            Upload your first lease
          </Link>
        </div>
      ) : (
        <div className="mt-8 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
          <ul className="divide-y divide-zinc-100">
            {docs.map((doc) => (
              <li key={doc.id}>
                <Link
                  href={`/app/documents/${doc.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-zinc-50"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-zinc-100 text-lg">
                      📄
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-zinc-900">{doc.filename}</p>
                      <p className="text-sm text-zinc-500">
                        {formatDate(doc.created_at)}
                        {doc.page_count ? ` · ${doc.page_count} pages` : ""}
                      </p>
                    </div>
                  </div>
                  <span
                    className={
                      "flex-none rounded-full px-3 py-1 text-xs font-medium " +
                      (doc.status === "completed"
                        ? "bg-green-100 text-green-700"
                        : doc.status === "failed"
                          ? "bg-red-100 text-red-700"
                          : doc.status === "processing"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-zinc-100 text-zinc-600")
                    }
                  >
                    {STATUS_LABEL[doc.status] ?? doc.status}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}