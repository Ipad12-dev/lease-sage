import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";

interface Body {
  filename: string;
  storagePath: string;
}

/**
 * POST /api/documents
 * Registers a new uploaded document record for the current user.
 * (The file itself is uploaded directly to Supabase Storage by the client.)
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

  if (!body.filename || !body.storagePath) {
    return NextResponse.json({ error: "filename and storagePath are required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: doc, error } = await admin
    .from("documents")
    .insert({
      user_id: user.id,
      filename: body.filename.slice(0, 255),
      storage_path: body.storagePath,
      status: "pending",
    })
    .select("id, filename, status, created_at")
    .single();

  if (error || !doc) {
    return NextResponse.json({ error: error?.message ?? "Failed to create document" }, { status: 500 });
  }

  return NextResponse.json({ document: doc }, { status: 201 });
}