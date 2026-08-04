import type { FlaggedClause } from "@/lib/types";

/**
 * Common illegal / predatory clauses in rental agreements (US, high-level).
 * The AI model combines these with state-specific knowledge.
 * This list is a baseline safety net — not legal advice.
 */
export interface RuleTemplate {
  id: string;
  keywords: string[];
  issue: string;
  explanation: string;
  suggestion: string;
  severity: "high" | "medium" | "low";
}

export const RULE_TEMPLATES: RuleTemplate[] = [
  {
    id: "no-refund-deposit",
    keywords: ["non-refundable deposit", "non refundable deposit", "not refundable"],
    issue: "Non-refundable deposit",
    explanation:
      "Deposits are generally meant to cover damages and must be returned if no damage occurs. A blanket 'non-refundable' clause is often unenforceable in many jurisdictions.",
    suggestion: "Request the clause be struck or rewritten so the deposit is refundable minus documented damages.",
    severity: "high",
  },
  {
    id: "no-heat-water",
    keywords: ["no heat", "without heat", "no hot water", "without hot water", "no water"],
    issue: "Waiver of essential services",
    explanation:
      "Landlords are typically required by law (warranty of habitability) to provide heat, water, and structurally sound premises. A clause waiving these is generally unenforceable.",
    suggestion: "Ask that the clause be removed entirely.",
    severity: "high",
  },
  {
    id: "no-pets-absolute",
    keywords: ["no pets allowed", "pets strictly prohibited", "no animals allowed", "no pet of any kind"],
    issue: "Absolute pet ban",
    explanation:
      "Many jurisdictions require landlords to make reasonable accommodations for service/emotional-support animals, and some states limit blanket pet bans.",
    suggestion: "Ask about a pet addendum with a reasonable pet deposit instead of an outright ban.",
    severity: "medium",
  },
  {
    id: "entry-without-notice",
    keywords: ["right to enter without notice", "enter at any time", "entry without notice", "access at any time"],
    issue: "Entry without notice",
    explanation:
      "Most states require the landlord to give 24–48 hours notice before entering, except in emergencies. Entry 'at any time' is generally unenforceable.",
    suggestion: "Require the clause to state a 24–48 hour notice requirement with emergency exception.",
    severity: "high",
  },
  {
    id: "late-fee-excessive",
    keywords: ["late fee", "late charge", "late penalty"],
    issue: "Excessive late fee",
    explanation:
      "Many jurisdictions cap late fees (e.g. $50–100 or a percentage of rent). Flat fees far above the rent or escalating fees without a cap may be unlawful.",
    suggestion: "Ask for the late fee to be capped at a lawful amount and to include a 5–10 day grace period.",
    severity: "medium",
  },
  {
    id: "no-guests",
    keywords: ["no guests", "no visitors", "guests prohibited", "no overnight guests"],
    issue: "Restrictive guest policy",
    explanation:
      "An absolute prohibition on guests or visitors may violate your right to quiet enjoyment and privacy.",
    suggestion: "Request a reasonable guest policy (e.g. limited consecutive-night stays) instead.",
    severity: "medium",
  },
  {
    id: "no-subletting-absolute",
    keywords: ["no subletting", "cannot sublet", "may not sublet", "no assignment"],
    issue: "Absolute subletting ban",
    explanation:
      "Many states require the landlord to consent reasonably to subletting/assignment and allow you to end the lease early under certain conditions.",
    suggestion: "Ask for consent to be 'not unreasonably withheld'.",
    severity: "low",
  },
  {
    id: "hold-harmless-landlord",
    keywords: ["hold harmless", "indemnify", "landlord not liable", "releases landlord", "assume all risk"],
    issue: "Broad liability waiver",
    explanation:
      "Waivers of the landlord's liability for their own negligence or code violations are often unenforceable and can void important rights.",
    suggestion: "Request that the waiver be limited to landlord-caused damages excluded from coverage.",
    severity: "high",
  },
  {
    id: "rent-increase-unbounded",
    keywords: ["rent may be increased", "landlord may increase rent", "increase rent at any time"],
    issue: "Unbounded rent increase",
    explanation:
      "Without a stated amount/notice, a rent increase clause may be too vague or violate rent control rules where applicable.",
    suggestion: "Request a defined increase (amount + % and notice period) or a fixed term with no mid-lease increase.",
    severity: "medium",
  },
  {
    id: "auto-renewal",
    keywords: ["automatically renew", "auto-renew", "renew for a successive term", "month-to-month thereafter"],
    issue: "Automatic renewal",
    explanation:
      "Automatic-renewal clauses can lock you in. Some jurisdictions require clear disclosure and a way to opt out before the deadline.",
    suggestion: "Confirm you can give written notice to end the term and ask for renewal terms in writing.",
    severity: "low",
  },
  {
    id: "attorney-fees-one-way",
    keywords: ["tenant agrees to pay attorney", "tenant shall pay legal fees", "attorney's fees and costs"],
    issue: "One-sided attorney fees",
    explanation:
      "If only you pay the landlord's attorney fees in disputes, the clause is one-sided. Many states require such fee-shifting to be mutual.",
    suggestion: "Ask that the attorney-fee clause apply to both parties.",
    severity: "medium",
  },
];

/**
 * Cheap heuristic pre-scan used as a safety net alongside the AI.
 * Returns clauses the rule engine can match on its own.
 */
export function scanWithRules(text: string): FlaggedClause[] {
  const lower = text.toLowerCase();
  const found: FlaggedClause[] = [];

  for (const rule of RULE_TEMPLATES) {
    for (const keyword of rule.keywords) {
      const idx = lower.indexOf(keyword);
      if (idx >= 0) {
        const start = Math.max(0, idx - 60);
        const end = Math.min(text.length, idx + keyword.length + 120);
        found.push({
          id: rule.id,
          quote: text.slice(start, end).trim(),
          issue: rule.issue,
          explanation: rule.explanation,
          suggestion: rule.suggestion,
          severity: rule.severity,
          source: "rule-engine",
        });
        break;
      }
    }
  }
  return found;
}
