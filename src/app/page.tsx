import Link from "next/link";
import { PLANS, FREE_CREDITS } from "@/lib/paystack";
import { formatNGN } from "@/lib/utils";

export default function Home() {
  return (
    <div className="min-h-screen bg-white font-sans text-zinc-900">
      {/* Nav */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2 font-semibold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
            LS
          </span>
          <span>LeaseSage</span>
        </div>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/pricing" className="hidden text-zinc-600 hover:text-zinc-900 sm:block">
            Pricing
          </Link>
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

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pt-16 pb-20 text-center sm:pt-24">
        <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-4 py-1.5 text-sm font-medium text-indigo-700">
          <span className="h-2 w-2 rounded-full bg-indigo-500" />
          AI lease review for renters
        </div>
        <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
          Don&apos;t sign a lease that{" "}
          <span className="text-indigo-600">rips you off.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-zinc-600">
          Upload your rental agreement. LeaseSage flags illegal and predatory clauses,
          calculates your true move-in cost, and drafts a polite email to get unfair
          terms removed — before you sign.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/register"
            className="w-full rounded-xl bg-indigo-600 px-8 py-3.5 text-lg font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 sm:w-auto"
          >
            Analyze my lease free
          </Link>
          <Link
            href="/pricing"
            className="w-full rounded-xl border border-zinc-200 px-8 py-3.5 text-lg font-semibold text-zinc-800 hover:bg-zinc-50 sm:w-auto"
          >
            See pricing
          </Link>
        </div>
        <p className="mt-4 text-sm text-zinc-500">
          {FREE_CREDITS} free analysis · No card required · Results in under 2 minutes
        </p>
      </section>

      {/* How it works */}
      <section className="border-y border-zinc-100 bg-zinc-50/60 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center text-3xl font-bold sm:text-4xl">How it works</h2>
          <div className="mt-12 grid gap-8 sm:grid-cols-3">
            {[
              {
                n: "1",
                title: "Upload your lease",
                desc: "Drop in your rental agreement as a PDF. Nothing to configure.",
              },
              {
                n: "2",
                title: "AI reviews the fine print",
                desc: "We scan every clause against tenant rights law and flag the risky ones.",
              },
              {
                n: "3",
                title: "Know before you sign",
                desc: "Get a risk report, real move-in cost, and a negotiation email draft.",
              },
            ].map((s) => (
              <div key={s.n} className="rounded-2xl border border-zinc-100 bg-white p-6 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 font-bold text-white">
                  {s.n}
                </div>
                <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-zinc-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What we catch */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center text-3xl font-bold sm:text-4xl">
          We catch the clauses landlords hope you skip
        </h2>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            "Non-refundable deposits",
            "Late fees with no legal cap",
            "Waivers of heat & water",
            "Entry without notice",
            "One-sided attorney fee clauses",
            "Hidden move-in costs",
          ].map((f) => (
            <div
              key={f}
              className="flex items-center gap-3 rounded-xl border border-zinc-100 bg-white p-4 shadow-sm"
            >
              <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-green-100 text-sm text-green-600">
                ✓
              </span>
              <span className="font-medium text-zinc-800">{f}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-t border-zinc-100 bg-zinc-50/60 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center text-3xl font-bold sm:text-4xl">Simple, affordable pricing</h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-zinc-600">
            Pay once per analysis pack. No subscriptions, no surprises.
          </p>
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
                <h3 className="text-lg font-semibold">{plan.name}</h3>
                <p className="mt-1 text-sm text-zinc-500">{plan.description}</p>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-bold">{formatNGN(plan.price)}</span>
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
                <Link
                  href="/register"
                  className={
                    "mt-6 rounded-xl px-5 py-3 text-center font-semibold " +
                    (plan.popular
                      ? "bg-indigo-600 text-white hover:bg-indigo-700"
                      : "border border-zinc-200 text-zinc-800 hover:bg-zinc-50")
                  }
                >
                  Get {plan.name}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mx-auto max-w-6xl px-6 py-10 text-center text-sm text-zinc-500">
        <p>
          LeaseSage provides general information, not legal advice. For a definitive legal
          opinion, consult a licensed attorney or local tenants&apos; rights organization.
        </p>
      </footer>
    </div>
  );
}