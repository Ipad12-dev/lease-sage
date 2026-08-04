import Link from "next/link";
import { PLANS } from "@/lib/paystack";
import { formatNGN } from "@/lib/utils";
import { CheckoutButton } from "@/components/checkout-button";

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-zinc-50 font-sans">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2 font-semibold text-zinc-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
            LS
          </span>
          LeaseSage
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link
            href="/login"
            className="rounded-lg border border-zinc-200 px-4 py-2 font-medium hover:bg-zinc-50"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
          >
            Get started
          </Link>
        </nav>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-zinc-900 sm:text-4xl">Pricing</h1>
          <p className="mx-auto mt-3 max-w-xl text-zinc-600">
            One-time credit packs. No subscriptions, no surprise fees. Pay only for the
            analyses you need.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-4xl gap-6 sm:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={
                "flex flex-col rounded-2xl border bg-white p-6 shadow-sm " +
                (plan.popular ? "border-indigo-300 ring-2 ring-indigo-500/20" : "border-zinc-200")
              }
            >
              {plan.popular && (
                <span className="mb-3 self-start rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                  Most popular
                </span>
              )}
              <h2 className="text-lg font-semibold text-zinc-900">{plan.name}</h2>
              <p className="mt-1 text-sm text-zinc-500">{plan.description}</p>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-bold text-zinc-900">{formatNGN(plan.price)}</span>
                <span className="text-sm text-zinc-500">one-time</span>
              </div>
              <ul className="mt-5 flex-1 space-y-2 text-sm text-zinc-600">
                <li className="flex items-center gap-2">
                  <span className="text-green-600">✓</span> {plan.docs} lease analyses
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-600">✓</span> Full risk report
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-600">✓</span> Negotiation email draft
                </li>
              </ul>
              <CheckoutButton planId={plan.id} planName={plan.name} popular={!!plan.popular} />
            </div>
          ))}
        </div>

        <p className="mx-auto mt-10 max-w-md text-center text-sm text-zinc-400">
          Payments are processed securely by Paystack. Credits are added to your account
          immediately after payment.
        </p>
      </div>
    </div>
  );
}