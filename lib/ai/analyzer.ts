import { getAIClient } from "./ai-client-factory";
import { buildAnalyzePrompt } from "./prompts/analyze-prompt";
import type { ProjectAnalysis } from "../types";

function extractSectionByHeading(
  text: string,
  headingPattern: RegExp,
  endHeadingCandidates: string[]
): string | undefined {
  const source = text.replace(/\r\n/g, "\n");
  const lower = source.toLowerCase();
  const match = headingPattern.exec(source);
  if (!match || match.index < 0) return undefined;

  const start = match.index;
  let end = source.length;
  for (const heading of endHeadingCandidates) {
    const idx = lower.indexOf(heading, start + 10);
    if (idx !== -1 && idx < end) end = idx;
  }

  const content = source.slice(start, end).trim();
  if (!content) return undefined;
  return content.replace(/\n{3,}/g, "\n\n");
}

function extractWhoWeAreSection(text?: string): string | undefined {
  if (!text) return undefined;

  return extractSectionByHeading(text, /\bwho\s+we\s+are\b\??/i, [
    "project overview",
    "the solution",
    "investment & ownership",
    "investment and ownership",
    "proposed payment milestones",
    "api usage",
    "project execution flow",
    "agreement",
    "contact us",
  ]);
}

function extractProjectOverviewSection(text?: string): string | undefined {
  if (!text) return undefined;

  return extractSectionByHeading(text, /\bproject\s+overview\b/i, [
    "the solution",
    "investment & ownership",
    "investment and ownership",
    "proposed payment milestones",
    "api usage",
    "project execution flow",
    "agreement",
    "contact us",
  ]);
}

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
    locked_sections: raw.locked_sections,
  };
}

// ─── Main analysis function ─────────────────────────────────────────────────

export async function analyzeDescription(
  description: string,
  additionalNotes?: string
): Promise<ProjectAnalysis> {
  const prompt = buildAnalyzePrompt(description, additionalNotes);

  const client = await getAIClient();
  const raw = await withRetry(
    () => client.generateJSON<Partial<ProjectAnalysis>>(prompt),
    3,
    1000
  );
  const normalized = normalizeAnalysis(raw);

  const whoWeAre =
    extractWhoWeAreSection(description) ||
    extractWhoWeAreSection(additionalNotes);
  const projectOverview =
    extractProjectOverviewSection(description) ||
    extractProjectOverviewSection(additionalNotes);

  if (whoWeAre || projectOverview) {
    normalized.locked_sections = {
      ...(normalized.locked_sections || {}),
      ...(whoWeAre ? { who_we_are: whoWeAre } : {}),
      ...(projectOverview ? { project_overview: projectOverview } : {}),
    };
  }

  return normalized;
}
