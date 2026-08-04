export type RiskLevel = "high" | "medium" | "low" | "info";

export interface FlaggedClause {
  id: string;
  quote: string;
  issue: string;
  explanation: string;
  severity: RiskLevel;
  suggestion: string;
  source?: string;
}

export interface CostItem {
  name: string;
  amount: number;
  note?: string;
}

export interface MoveInCost {
  items: CostItem[];
  total: number;
  assumptions: string[];
}

export interface EmailDraft {
  subject: string;
  body: string;
  tone: "polite" | "firm";
}

export interface DocResult {
  summary: string;
  overallRisk: RiskLevel;
  flaggedClauses: FlaggedClause[];
  moveInCost: MoveInCost;
  emailDraft: EmailDraft;
  disclaimer: string;
  analyzedAt: string;
  model: string;
}

export interface DocumentRecord {
  id: string;
  user_id: string;
  filename: string;
  storage_path: string;
  status: "pending" | "processing" | "completed" | "failed";
  error_message: string | null;
  page_count: number | null;
  result_json: DocResult | null;
  created_at: string;
  updated_at: string;
}

export interface ProfileRecord {
  id: string;
  email: string;
  credits_remaining: number;
  total_docs_analyzed: number;
  created_at: string;
}

export interface Plan {
  id: string;
  name: string;
  description: string;
  docs: number;
  price: number; // in kobo (NGN)
  tagline?: string;
  popular?: boolean;
}
