"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { DocumentRecord } from "@/lib/types";
import { riskStyles, riskBadge, formatDate } from "@/lib/utils";

export function DocumentView({ document: initial }: { document: DocumentRecord }) {
  const [document, setDocument] = useState<DocumentRecord>(initial);
  const [analyzing, setAnalyzing] = useState(initial.status === "processing");
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const pollStatus = useCallback(async () => {
    const res = await fetch("/api/documents/" + document.id + "/status");
    const json = await res.json();
    if (json.document) {
      setDocument(json.document);
      if (json.document.status === "completed" || json.document.status === "failed") {
        if (pollRef.current) clearInterval(pollRef.current);
        setAnalyzing(false);
      }
    }
  }, [document.id]);

  const startAnalysis = useCallback(async () => {
    setAnalyzing(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: document.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.code === "NO_CREDITS") {
          setError("You're out of credits. Purchase more to continue.");
          setAnalyzing(false);
          return;
        }
        throw new Error(json.error ?? "Analysis failed");
      }
      setDocument((d) => ({ ...d, status: "processing" }));
      pollRef.current = setInterval(pollStatus, 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed.");
      setAnalyzing(false);
    }
  }, [document.id, pollStatus]);

  useEffect(() => {
    if (initial.status === "processing") {
      pollRef.current = setInterval(pollStatus, 2500);
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const doc = document;
  const result = doc.result_json;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/app" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
        ← Back to documents
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold text-zinc-900">{doc.filename}</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Uploaded {formatDate(doc.created_at)}
            {doc.page_count ? ` · ${doc.page_count} pages` : ""}
          </p>
        </div>
        {doc.status === "completed" && result && (
          <span
            className={
              "rounded-full px-3 py-1 text-xs font-semibold capitalize " +
              riskBadge[result.overallRisk]
            }
          >
            {result.overallRisk} risk
          </span>
        )}
      </div>

      {/* Pending / needs action */}
      {doc.status === "pending" && !result && (
        <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-10 text-center">
          <div className="text-4xl">🔍</div>
          <h2 className="mt-4 text-lg font-semibold text-zinc-900">Ready to analyze</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-500">
            This will use 1 credit and usually takes under 2 minutes.
          </p>
          {error && (
            <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
          )}
          {error?.includes("out of credits") && (
            <Link
              href="/pricing"
              className="mt-3 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700"
            >
              Buy credits
            </Link>
          )}
          <button
            onClick={startAnalysis}
            disabled={analyzing}
            className="mt-6 rounded-xl bg-indigo-600 px-8 py-3 font-semibold text-white hover:bg-indigo-700 disabled:bg-zinc-300"
          >
            {analyzing ? "Analyzing…" : "Start analysis"}
          </button>
        </div>
      )}

      {/* Processing */}
      {doc.status === "processing" && (
        <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-10 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <h2 className="mt-4 text-lg font-semibold text-zinc-900">Analyzing your lease…</h2>
          <p className="mt-2 text-sm text-zinc-500">
            Reading clauses, checking them against tenant rights, and calculating costs.
          </p>
        </div>
      )}

      {/* Failed */}
      {doc.status === "failed" && !result && (
        <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-10 text-center">
          <div className="text-4xl">⚠️</div>
          <h2 className="mt-4 text-lg font-semibold text-red-800">Analysis failed</h2>
          <p className="mt-2 text-sm text-red-700">
            {doc.error_message ?? "Something went wrong. Please try again."}
          </p>
          <button
            onClick={startAnalysis}
            className="mt-6 rounded-xl bg-red-600 px-6 py-2.5 font-semibold text-white hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* Results */}
      {doc.status === "completed" && result && (
        <div className="mt-8 space-y-8">
          {/* Summary */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
              Summary
            </h2>
            <p className="mt-3 leading-7 text-zinc-700">{result.summary}</p>
          </div>

          {/* Move-in cost */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
              Real move-in cost
            </h2>
            <div className="mt-4 divide-y divide-zinc-100">
              {result.moveInCost.items.map((item, i) => (
                <div key={i} className="flex items-center justify-between py-2.5">
                  <span className="text-zinc-700">{item.name}</span>
                  <span className="font-medium text-zinc-900">
                    ₦{item.amount.toLocaleString()}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between py-2.5">
                <span className="font-semibold text-zinc-900">Total upfront</span>
                <span className="text-lg font-bold text-indigo-600">
                  ₦{result.moveInCost.total.toLocaleString()}
                </span>
              </div>
            </div>
            {result.moveInCost.assumptions.length > 0 && (
              <div className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
                <p className="font-medium">Notes</p>
                <ul className="mt-1 list-inside list-disc space-y-1">
                  {result.moveInCost.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Flagged clauses */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
              Flagged clauses ({result.flaggedClauses.length})
            </h2>
            {result.flaggedClauses.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-green-200 bg-green-50 p-6 text-green-800">
                <p className="font-medium">No risky clauses detected.</p>
                <p className="mt-1 text-sm">
                  Still worth a human review, but this agreement looks relatively standard.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {result.flaggedClauses.map((clause, i) => (
                  <div
                    key={i}
                    className={"rounded-2xl border bg-white p-5 " + riskStyles[clause.severity]}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-semibold text-zinc-900">{clause.issue}</h3>
                      <span
                        className={
                          "flex-none rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize " +
                          riskBadge[clause.severity]
                        }
                      >
                        {clause.severity}
                      </span>
                    </div>
                    <blockquote className="mt-3 border-l-4 border-zinc-200 pl-3 text-sm italic text-zinc-600">
                      “{clause.quote}”
                    </blockquote>
                    <p className="mt-3 text-sm leading-6 text-zinc-700">{clause.explanation}</p>
                    <div className="mt-3 rounded-lg bg-white/70 px-4 py-3 text-sm text-zinc-800">
                      <span className="font-medium text-zinc-900">Suggested ask: </span>
                      {clause.suggestion}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Email draft */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
              Negotiation email draft
            </h2>
            <p className="mt-2 text-xs text-zinc-400">Click to copy and edit before sending.</p>
            <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <p className="text-sm font-semibold text-zinc-800">{result.emailDraft.subject}</p>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-6 text-zinc-700">
                {result.emailDraft.body}
              </pre>
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(
                  result.emailDraft.subject + "\n\n" + result.emailDraft.body
                );
              }}
              className="mt-4 rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Copy email
            </button>
          </div>

          {/* Disclaimer */}
          <div className="rounded-2xl bg-zinc-100 p-5 text-xs leading-5 text-zinc-500">
            {result.disclaimer}
          </div>
        </div>
      )}
    </div>
  );
}