import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { initializePaystack, PLANS } from "@/lib/paystack";

export const runtime = "nodejs";

interface Body {
  planId?: string;
  reference?: string;
}

/**
 * POST /api/paystack/initialize
 * Creates a Paystack checkout session for a credit pack.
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

  const plan = PLANS.find((p) => p.id === body.planId) ?? PLANS[0];

  const reference =
    body.reference || `LS-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  // Record a pending transaction first
  const admin = createAdminClient();
  const { error: txErr } = await admin.from("transactions").insert({
    user_id: user.id,
    reference,
    amount: plan.price,
    currency: "NGN",
    credits_added: plan.docs,
    status: "pending",
    metadata: { plan_id: plan.id, plan_name: plan.name, docs: plan.docs },
  });
  if (txErr) {
    return NextResponse.json({ error: txErr.message }, { status: 500 });
  }

  try {
    const data = await initializePaystack({
      email: user.email ?? "",
      amount: plan.price,
      reference,
      metadata: {
        user_id: user.id,
        plan_id: plan.id,
        plan_name: plan.name,
        docs: plan.docs,
        credits_added: plan.docs,
      },
    });
    return NextResponse.json({ authorization_url: data.authorization_url, reference });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to initialize payment";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}