import { generateTextStream } from "./ollama-client";
import { buildGeneratePrompt, SECTION_DEFINITIONS } from "./prompts/generate-prompt";
import { loadSettings } from "../storage/file-store";
import type {
  ProjectAnalysis,
  ProposalType,
  ProposalSection,
  StreamEvent,
} from "../types";
import { v4 as uuidv4 } from "uuid";

// ─── All proposal types use the same 7-section reference structure ───────────

const PROPOSAL_SECTIONS: string[] = [
  "who_we_are",
  "the_solution",
  "investment_ownership",
  "payment_milestones",
  "api_usage",
  "project_execution_flow",
  "agreement",
];

// ─── Streaming generator ─────────────────────────────────────────────────────

export async function* generateProposalStream(
  analysis: ProjectAnalysis,
  proposalType: ProposalType,
  followupAnswers?: Record<string, string>
): AsyncGenerator<StreamEvent> {
  // Load settings to pass company/bank details into prompts
  const settings = await loadSettings();
  const settingsContext = {
    company_name: settings.company_name,
    company_registration: settings.company_registration,
    company_who_we_are: settings.company_who_we_are,
    bank_account_name: settings.bank_account_name,
    bank_name: settings.bank_name,
    bank_branch: settings.bank_branch,
    bank_account_number: settings.bank_account_number,
    bank_contact_phone: settings.bank_contact_phone,
    company_phone_pm: settings.company_phone_pm,
    company_phone_analyst: settings.company_phone_analyst,
    company_email: settings.company_email,
    company_website: settings.company_website,
  };

  // ── "Who We Are?" — use locked or settings default ──────────────────────
  const whoWeAreContent =
    analysis.locked_sections?.who_we_are?.trim() ||
    settings.company_who_we_are?.trim() ||
    null;

  if (whoWeAreContent) {
    const whoId = uuidv4();
    yield { type: "section_start", section_id: whoId, section_title: "Who We Are?" };
    yield { type: "section_chunk", section_id: whoId, chunk: whoWeAreContent };
    yield { type: "section_end", section_id: whoId, section_title: "Who We Are?" };
  }

  // ── "Project Overview" locked section (if present) ───────────────────────
  const projectOverviewContent = analysis.locked_sections?.project_overview?.trim();
  if (projectOverviewContent) {
    const poId = uuidv4();
    yield { type: "section_start", section_id: poId, section_title: "Project Overview" };
    yield { type: "section_chunk", section_id: poId, chunk: projectOverviewContent };
    yield { type: "section_end", section_id: poId, section_title: "Project Overview" };
  }

  // ── Generate remaining sections via AI ───────────────────────────────────
  const sectionsToGenerate =
    whoWeAreContent
      ? PROPOSAL_SECTIONS.filter((s) => s !== "who_we_are")
      : PROPOSAL_SECTIONS;

  for (const sectionType of sectionsToGenerate) {
    const sectionDef = SECTION_DEFINITIONS[sectionType];
    if (!sectionDef) continue;

    const sectionId = uuidv4();

    yield {
      type: "section_start",
      section_id: sectionId,
      section_title: sectionDef.title,
    };

    const prompt = buildGeneratePrompt(
      sectionType,
      analysis,
      proposalType,
      followupAnswers,
      settingsContext
    );

    try {
      for await (const chunk of generateTextStream(prompt)) {
        yield { type: "section_chunk", section_id: sectionId, chunk };
      }

      yield {
        type: "section_end",
        section_id: sectionId,
        section_title: sectionDef.title,
      };
    } catch (err) {
      yield {
        type: "error",
        section_id: sectionId,
        error: err instanceof Error ? err.message : "Generation failed",
      };
    }
  }

  yield { type: "done" };
}

// ─── Non-streaming (collect all sections) ───────────────────────────────────

export async function generateProposalSections(
  analysis: ProjectAnalysis,
  proposalType: ProposalType,
  followupAnswers?: Record<string, string>
): Promise<ProposalSection[]> {
  const { generateText } = await import("./ollama-client");
  const settings = await loadSettings();
  const settingsContext = {
    company_name: settings.company_name,
    company_registration: settings.company_registration,
    company_who_we_are: settings.company_who_we_are,
    bank_account_name: settings.bank_account_name,
    bank_name: settings.bank_name,
    bank_branch: settings.bank_branch,
    bank_account_number: settings.bank_account_number,
    bank_contact_phone: settings.bank_contact_phone,
    company_phone_pm: settings.company_phone_pm,
    company_phone_analyst: settings.company_phone_analyst,
    company_email: settings.company_email,
    company_website: settings.company_website,
  };

  const sections: ProposalSection[] = [];

  // Who We Are — settings default or locked
  const whoWeAreContent =
    analysis.locked_sections?.who_we_are?.trim() ||
    settings.company_who_we_are?.trim() ||
    null;

  if (whoWeAreContent) {
    sections.push({
      id: uuidv4(),
      title: "Who We Are?",
      content: whoWeAreContent,
      order: sections.length,
      type: "custom",
    });
  }

  // Project Overview locked section
  if (analysis.locked_sections?.project_overview?.trim()) {
    sections.push({
      id: uuidv4(),
      title: "Project Overview",
      content: analysis.locked_sections.project_overview.trim(),
      order: sections.length,
      type: "custom",
    });
  }

  const sectionsToGenerate =
    whoWeAreContent
      ? PROPOSAL_SECTIONS.filter((s) => s !== "who_we_are")
      : PROPOSAL_SECTIONS;

  for (const sectionType of sectionsToGenerate) {
    const sectionDef = SECTION_DEFINITIONS[sectionType];
    if (!sectionDef) continue;

    const prompt = buildGeneratePrompt(
      sectionType,
      analysis,
      proposalType,
      followupAnswers,
      settingsContext
    );

    const content = await generateText(prompt);

    sections.push({
      id: uuidv4(),
      title: sectionDef.title,
      content,
      order: sections.length,
      type: sectionType as ProposalSection["type"],
    });
  }

  return sections;
}
