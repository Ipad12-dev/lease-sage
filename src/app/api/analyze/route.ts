import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { analyzeDocument } from "@/lib/ai";

export const runtime = "nodejs";
// Vercel Hobby plan caps serverless functions at 60 seconds.
export const maxDuration = 60;

interface Body {
  documentId: string;
}

/**
 * POST /api/analyze
 * Reads the uploaded PDF from storage, extracts text, runs AI analysis,
 * stores the result, and deducts a credit.
 */
export async function POST(req: Request) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (!body.documentId) {
    return NextResponse.json({ error: "documentId is required" }, { status: 400 });
  }

  const admin = createAdminClient();

  // Owner check + fetch document
  const { data: doc, error: docErr } = await admin
    .from("documents")
    .select("id, user_id, status, storage_path, filename, error_message")
    .eq("id", body.documentId)
    .single();

  if (docErr || !doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }
  if (doc.user_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (doc.status === "processing") {
    return NextResponse.json({ error: "Document is already being analyzed" }, { status: 409 });
  }

  // Fetch profile to check credits
  const { data: profile, error: profErr } = await admin
    .from("profiles")
    .select("credits_remaining")
    .eq("id", user.id)
    .single();
  if (profErr || !profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }
  if (profile.credits_remaining < 1) {
    return NextResponse.json(
      { error: "Insufficient credits. Please purchase more.", code: "NO_CREDITS" },
      { status: 402 }
    );
  }

  // Mark as processing
  await admin
    .from("documents")
    .update({ status: "processing", error_message: null, updated_at: new Date().toISOString() })
    .eq("id", doc.id);

  try {
    // Download the PDF from storage
    const { data: fileData, error: dlErr } = await admin.storage
      .from("documents")
      .download(doc.storage_path);
    if (dlErr || !fileData) {
      throw new Error("Failed to download uploaded file");
    }

    const arrayBuffer = await fileData.arrayBuffer();
    const { default: pdfParse } = await import("pdf-parse/lib/pdf-parse.js");
    const parsed = await pdfParse(Buffer.from(arrayBuffer));
    const text = parsed.text || "";

    if (text.trim().length < 50) {
      throw new Error("Could not extract enough text from this PDF. It may be a scanned image.");
    }

    const result = await analyzeDocument(text);

    await admin
      .from("documents")
      .update({
        status: "completed",
        page_count: parsed.numpages ?? null,
        result_json: result,
        updated_at: new Date().toISOString(),
      })
      .eq("id", doc.id);

    await admin
      .from("profiles")
      .update({
        credits_remaining: profile.credits_remaining - 1,
        total_docs_analyzed: (await getAnalyzedCount(admin, user.id)) ?? 0,
      })
      .eq("id", user.id);

    return NextResponse.json({ success: true, result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed";
    await admin
      .from("documents")
      .update({
        status: "failed",
        error_message: message,
        updated_at: new Date().toISOString(),
      })
      .eq("id", doc.id);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function getAnalyzedCount(admin: ReturnType<typeof createAdminClient>, userId: string) {
  const { count } = await admin
    .from("documents")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "completed");
  return count;
}