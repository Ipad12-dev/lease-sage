"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function CheckoutButton({
  planId,
  planName,
  popular,
}: {
  planId: string;
  planName: string;
  popular: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleCheckout() {
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login?next=" + encodeURIComponent("/pricing"));
      return;
    }

    try {
      const res = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Payment initialization failed");

      window.location.href = json.authorization_url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        onClick={handleCheckout}
        disabled={loading}
        className={
          "mt-6 w-full rounded-xl px-5 py-3 text-center font-semibold disabled:cursor-not-allowed disabled:bg-zinc-300 " +
          (popular
            ? "bg-indigo-600 text-white hover:bg-indigo-700"
            : "border border-zinc-200 text-zinc-800 hover:bg-zinc-50")
        }
      >
        {loading ? "Redirecting to Paystack…" : `Get ${planName}`}
      </button>
      {error && <p className="mt-2 text-center text-sm text-red-600">{error}</p>}
    </div>
  );
}