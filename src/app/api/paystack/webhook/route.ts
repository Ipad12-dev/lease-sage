import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

/**
 * POST /api/paystack/webhook
 * Paystack sends events here. We verify the HMAC signature, then credit
 * the user's account on a successful charge.
 *
 * Configure the webhook URL in Paystack dashboard:
 *   https://<your-app>/api/paystack/webhook
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const signature = req.headers.get("x-paystack-signature");
  const secret = process.env.PAYSTACK_SECRET_KEY;

  if (!secret) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }

  // Verify signature
  const expected = createHmac("sha512", secret).update(raw).digest("hex");
  const received = signature ?? "";
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  interface PaystackWebhook {
    event: string;
    data: {
      reference?: string;
      id?: number;
      [key: string]: unknown;
    };
  }

  let event: PaystackWebhook;
  try {
    event = JSON.parse(raw) as PaystackWebhook;
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { event: eventName, data } = event;

  switch (eventName) {
    case "charge.success": {
      const reference: string | undefined = data?.reference;
      if (!reference) return NextResponse.json({ error: "Missing reference" }, { status: 400 });

      const admin = createAdminClient();

      // Load the pending transaction by reference
      const { data: tx, error: txErr } = await admin
        .from("transactions")
        .select("*")
        .eq("reference", reference)
        .single();

      if (txErr || !tx) {
        // Transaction not found - could be a subscription invoice or unknown. Acknowledge to avoid retries.
        return NextResponse.json({ received: true });
      }

      if (tx.status === "success") {
        // Already processed (idempotency)
        return NextResponse.json({ received: true });
      }

      // Mark transaction success
      await admin
        .from("transactions")
        .update({
          status: "success",
          paystack_id: String(data?.id ?? ""),
          event: eventName,
          updated_at: new Date().toISOString(),
        })
        .eq("reference", reference);

      // Credit the user
      await admin.rpc("add_credits", {
        p_user_id: tx.user_id,
        p_amount: tx.credits_added,
      });

      return NextResponse.json({ received: true });
    }
    default:
      // Ignore other events (e.g. subscription.create) but acknowledge receipt
      return NextResponse.json({ received: true });
  }
}