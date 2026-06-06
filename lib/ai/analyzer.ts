import { generateJSON } from "./ollama-client";
import { buildAnalyzePrompt } from "./prompts/analyze-prompt";
import type { ProjectAnalysis } from "../types";

// ─── Retry wrapper ──────────────────────────────────────────────────────────

async function withRetry<T>(
  fn: () => Promise<T>,
  retries = 3,
  delayMs = 1000
): Promise<T> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, delayMs * attempt));
    }
  }
  throw new Error("Max retries exceeded");
}

// ─── Validate and normalize analysis output ──────────────────────────────────

function normalizeAnalysis(raw: Partial<ProjectAnalysis>): ProjectAnalysis {
  return {
    project_type: raw.project_type || "Software Application",
    project_title: raw.project_title || "Custom Software Solution",
    industry: raw.industry || "Technology",
    modules: Array.isArray(raw.modules) ? raw.modules : [],
    platform: Array.isArray(raw.platform) ? raw.platform : ["Web"],
    technologies: Array.isArray(raw.technologies) ? raw.technologies : [],
    estimated_users:
      typeof raw.estimated_users === "number" ? raw.estimated_users : 10,
    business_goals: Array.isArray(raw.business_goals)
      ? raw.business_goals
      : [],
    functional_requirements: Array.isArray(raw.functional_requirements)
      ? raw.functional_requirements
      : [],
    non_functional_requirements: Array.isArray(raw.non_functional_requirements)
      ? raw.non_functional_requirements
      : [],
    estimated_timeline: raw.estimated_timeline || "3–6 months",
    estimated_budget: raw.estimated_budget || "Not specified",
    deliverables: Array.isArray(raw.deliverables) ? raw.deliverables : [],
    client_name: raw.client_name || undefined,
    company_name: raw.company_name || undefined,
    missing_fields: Array.isArray(raw.missing_fields)
      ? raw.missing_fields
      : [],
    confidence_score:
      typeof raw.confidence_score === "number"
        ? Math.min(1, Math.max(0, raw.confidence_score))
        : 0.5,
    additional_context: raw.additional_context || "",
  };
}

// ─── Main analysis function ─────────────────────────────────────────────────

export async function analyzeDescription(
  description: string,
  additionalNotes?: string
): Promise<ProjectAnalysis> {
  const prompt = buildAnalyzePrompt(description, additionalNotes);

  const raw = await withRetry(
    () => generateJSON<Partial<ProjectAnalysis>>(prompt),
    3,
    1000
  );

  return normalizeAnalysis(raw);
}
