import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { verifyTransaction } from "@/lib/paystack";

export const runtime = "nodejs";

interface Body {
  reference: string;
}

/**
 * POST /api/paystack/verify
 * Client-side fallback to confirm payment and credit the user.
 * The webhook is the source of truth, but this helps when the
 * webhook is delayed or the dashboard needs instant feedback.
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

  if (!body.reference) {
    return NextResponse.json({ error: "reference is required" }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: tx } = await admin
    .from("transactions")
    .select("*")
    .eq("reference", body.reference)
    .single();

  if (!tx || tx.user_id !== user.id) {
    return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
  }

  if (tx.status === "success") {
    const { data: profile } = await admin
      .from("profiles")
      .select("credits_remaining")
      .eq("id", user.id)
      .single();
    return NextResponse.json({ status: "success", credits_remaining: profile?.credits_remaining ?? 0 });
  }

  const result = await verifyTransaction(body.reference);
  if (result?.data?.status === "success") {
    await admin
      .from("transactions")
      .update({
        status: "success",
        paystack_id: String(result.data.id ?? ""),
        event: "verify",
        updated_at: new Date().toISOString(),
      })
      .eq("reference", body.reference);

    await admin.rpc("add_credits", {
      p_user_id: tx.user_id,
      p_amount: tx.credits_added,
    });

    const { data: profile } = await admin
      .from("profiles")
      .select("credits_remaining")
      .eq("id", user.id)
      .single();
    return NextResponse.json({ status: "success", credits_remaining: profile?.credits_remaining ?? 0 });
  }

  return NextResponse.json({ status: result?.data?.status ?? "failed" }, { status: 400 });
}