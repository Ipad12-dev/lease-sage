import OpenAI from "openai";
import { scanWithRules } from "./rules";
import type { DocResult, FlaggedClause } from "@/lib/types";

let client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }
  if (!client) {
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
}

export const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

interface AnalysisOutput {
  summary: string;
  overallRisk: "high" | "medium" | "low";
  flaggedClauses: Omit<FlaggedClause, "id" | "source">[];
  moveInCost: {
    items: { name: string; amount: number }[];
    total: number;
    notes: string[];
  };
  emailDraft: { subject: string; body: string };
}

const SYSTEM_PROMPT = `
You are an expert in residential tenant rights and landlord-tenant law across the United States.
Analyze the lease or rental agreement text provided by the user.

Return ONLY valid JSON matching this exact shape:
{
  "summary": "2-3 sentence plain-language summary of the agreement and its key catch points.",
  "overallRisk": "high" | "medium" | "low",
  "flaggedClauses": [
    {
      "quote": "Short verbatim quote of the problematic clause (1-2 sentences max).",
      "issue": "Short name of the problem (e.g. 'Non-refundable security deposit').",
      "explanation": "Plain-language explanation of why this clause is risky or potentially unenforceable, referencing relevant legal concepts (warranty of habitability, landlord entry notice, late fee caps, attorney fees mutuality, etc.). Do NOT give definitive legal conclusions - use cautious language.",
      "severity": "high" | "medium" | "low",
      "suggestion": "A specific, actionable phrase the tenant can request to negotiate (e.g. 'Request the deposit be refundable minus documented damages.')."
    }
  ],
  "moveInCost": {
    "items": [
      { "name": "First month's rent", "amount": <number> },
      { "name": "Security deposit", "amount": <number> }
    ],
    "total": <sum of items>,
    "notes": ["Array of assumptions, e.g. missing amounts you estimated or could not find."]
  },
  "emailDraft": {
    "subject": "Email subject line.",
    "body": "A polite, non-confrontational email body asking the landlord to remove or revise the flagged clauses before signing, with placeholders for the tenant's name/date. Keep it under 200 words."
  }
}

Rules:
- The "overallRisk" should reflect the highest severity clause found, or "low" if none.
- The moveInCost: compute from explicit amounts found in the text. For anything missing, note it in "notes" with 0 amount. Never invent amounts.
- Keep the email tone polite and firm but not accusatory.
- Only include clauses that are genuinely questionable. Do not flag boilerplate that is standard and legal.
- IMPORTANT: Begin your response directly with '{' (no markdown fences, no preamble).
`;

export async function analyzeDocument(text: string): Promise<DocResult> {
  const truncated = text.slice(0, 60000); // limit tokens
  const content = `LEASE TEXT:\n"""\n${truncated}\n"""`;

  const client = getClient();
  const completion = await client.chat.completions.create({
    model: MODEL,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content },
    ],
    temperature: 0.2,
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";
  let parsed: AnalysisOutput;
  try {
    parsed = JSON.parse(raw) as AnalysisOutput;
  } catch {
    throw new Error("AI returned malformed JSON.");
  }

  // Merge rule-engine safety net with AI output, dedup by issue name.
  const ruleDetected = scanWithRules(text);
  const seen = new Set(parsed.flaggedClauses.map((c) => c.issue.toLowerCase()));
  const merged: FlaggedClause[] = [...parsed.flaggedClauses.map((c, i) => ({
    id: `ai-${i}`,
    quote: c.quote,
    issue: c.issue,
    explanation: c.explanation,
    severity: c.severity,
    suggestion: c.suggestion,
    source: "ai",
  }))];

  for (const r of ruleDetected) {
    if (!seen.has(r.issue.toLowerCase())) {
      merged.push(r);
      seen.add(r.issue.toLowerCase());
    }
  }

  const items =
    parsed.moveInCost.items && parsed.moveInCost.items.length
      ? parsed.moveInCost.items.map((it) => ({
          name: it.name,
          amount: it.amount ?? 0,
        }))
      : [{ name: "Total", amount: parsed.moveInCost.total ?? 0 }];

  const total = parsed.moveInCost.total ?? items.reduce((s, i) => s + i.amount, 0);

  return {
    summary: parsed.summary,
    overallRisk: parsed.overallRisk,
    flaggedClauses: merged,
    moveInCost: {
      items,
      total,
      assumptions: parsed.moveInCost.notes,
    },
    emailDraft: {
      subject: parsed.emailDraft.subject,
      body: parsed.emailDraft.body,
      tone: "polite",
    },
    disclaimer:
      "LeaseSage provides general information, not legal advice. For a definitive legal opinion, consult a licensed attorney or a local tenants' rights organization.",
    analyzedAt: new Date().toISOString(),
    model: MODEL,
  };
}