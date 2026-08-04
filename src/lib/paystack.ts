import type { Plan } from "./types";

export const PAYSTACK_BASE = "https://api.paystack.co";

// Prices in kobo (1 NGN = 100 kobo)
const NGN = 100;

export const PLANS: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    description: "For a single lease check",
    docs: 1,
    price: 1500 * NGN, // NGN 15
    tagline: "Try it out",
  },
  {
    id: "standard",
    name: "Standard",
    description: "For renters comparing a few places",
    docs: 5,
    price: 6000 * NGN, // NGN 60
    tagline: "Most popular",
    popular: true,
  },
  {
    id: "pro",
    name: "Pro",
    description: "For frequent movers and advocates",
    docs: 12,
    price: 12000 * NGN, // NGN 120
    tagline: "Best value",
  },
];

export const FREE_CREDITS = 1;

export function getPlanByDocs(docs: number): Plan | undefined {
  return PLANS.find((p) => p.docs === docs);
}

/* ---- Paystack API helpers (server only) ---- */

export async function initializePaystack(params: {
  email: string;
  amount: number; // in kobo
  reference: string;
  metadata: Record<string, unknown>;
  plan?: string; // paystack plan code for subscriptions
}) {
  const res = await fetch(`${PAYSTACK_BASE}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(params),
  });
  const json = await res.json();
  if (!json.status) {
    throw new Error(json.message || "Paystack initialization failed");
  }
  return json.data as { authorization_url: string; reference: string; access_code: string };
}

export interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data: {
    id: number;
    status: "success" | "failed" | "abandoned" | string;
    reference: string;
    amount: number;
    currency: string;
    paid_at?: string | null;
    channel?: string | null;
  };
}

export async function verifyTransaction(
  reference: string
): Promise<PaystackVerifyResponse> {
  const res = await fetch(`${PAYSTACK_BASE}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
    },
  });
  return (await res.json()) as PaystackVerifyResponse;
}