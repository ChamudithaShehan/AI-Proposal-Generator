import { getAIClient } from "./ai-client-factory";
import { buildGeneratePrompt, SECTION_DEFINITIONS } from "./prompts/generate-prompt";
import { loadSettings, getTemplate } from "../storage/file-store";
import { PATHS } from "../storage/paths";
import type {
  ProjectAnalysis,
  ProposalType,
  ProposalSection,
  StreamEvent,
} from "../types";
import { v4 as uuidv4 } from "uuid";
import fs from "fs/promises";
import path from "path";

// ─── Legacy default proposal sections (kept for fallback compatibility) ─────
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
  followupAnswers?: Record<string, string>,
  templateId?: string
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

  // ── Resolve template section structures ──────────────────────────────────
  const template = templateId ? await getTemplate(templateId) : null;
  let sectionsToGenerate: { type: string; title: string; instructions: string; wordCount: string }[] = [];

  if (template) {
    try {
      const customSectionsPath = path.join(PATHS.rules, `template-${template.id}-sections.json`);
      const rawCustomSections = await fs.readFile(customSectionsPath, "utf-8");
      const customSections = JSON.parse(rawCustomSections) as {
        title: string;
        description: string;
        type: string;
        key_phrases: string[];
      }[];
      
      sectionsToGenerate = customSections.map(s => ({
        type: s.type || "custom",
        title: s.title,
        instructions: s.description + (s.key_phrases?.length ? `\nMake sure to address these key terms/themes: ${s.key_phrases.join(", ")}.` : "") + `\nDo not use any markdown tables. Use only paragraphs and bullet points.`,
        wordCount: "200-300"
      }));
    } catch {
      // Fallback mapping preview sections to system definitions or custom prompts
      sectionsToGenerate = template.preview_sections.map(title => {
        const matchedKey = Object.keys(SECTION_DEFINITIONS).find(
          k => SECTION_DEFINITIONS[k].title.toLowerCase() === title.toLowerCase() ||
               k.toLowerCase() === title.toLowerCase().replace(/[^a-z]/g, "")
        );
        if (matchedKey) {
          return {
            type: matchedKey,
            title: SECTION_DEFINITIONS[matchedKey].title,
            instructions: SECTION_DEFINITIONS[matchedKey].instructions,
            wordCount: SECTION_DEFINITIONS[matchedKey].wordCount
          };
        }
        return {
          type: "custom",
          title,
          instructions: `Draft a professional section titled "${title}" based on the project requirements. Keep it professional, and use bullet points with bold labels where structure is needed. Do not use any table formatting.`,
          wordCount: "200–300"
        };
      });
    }
  } else {
    sectionsToGenerate = PROPOSAL_SECTIONS.map(s => ({
      type: s,
      title: SECTION_DEFINITIONS[s].title,
      instructions: SECTION_DEFINITIONS[s].instructions,
      wordCount: SECTION_DEFINITIONS[s].wordCount
    }));
  }

  // Filter out who_we_are from AI generation if already emitted as locked
  const filteredSections = whoWeAreContent
    ? sectionsToGenerate.filter((s) => s.type !== "who_we_are")
    : sectionsToGenerate;

  // ── Generate remaining sections via AI ───────────────────────────────────
  const client = await getAIClient();

  for (const sec of filteredSections) {
    const sectionId = uuidv4();

    yield {
      type: "section_start",
      section_id: sectionId,
      section_title: sec.title,
    };

    const prompt = buildGeneratePrompt(
      sec.type,
      analysis,
      proposalType,
      followupAnswers,
      settingsContext,
      { title: sec.title, instructions: sec.instructions, wordCount: sec.wordCount }
    );

    try {
      for await (const chunk of client.generateTextStream(prompt)) {
        yield { type: "section_chunk", section_id: sectionId, chunk };
      }

      yield {
        type: "section_end",
        section_id: sectionId,
        section_title: sec.title,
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

// ─── Stream single section regeneration ────────────────────────────────────────

export async function* generateSingleSectionStream(
  analysis: ProjectAnalysis,
  proposalType: ProposalType,
  sectionType: string,
  sectionTitle: string,
  followupAnswers?: Record<string, string>,
  templateId?: string,
  userInstructions?: string
): AsyncGenerator<string> {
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

  // Resolve custom section instructions if any
  let secInstructions = "";
  let secWordCount = "200-300";

  const template = templateId ? await getTemplate(templateId) : null;
  if (template) {
    try {
      const customSectionsPath = path.join(PATHS.rules, `template-${template.id}-sections.json`);
      const rawCustomSections = await fs.readFile(customSectionsPath, "utf-8");
      const customSections = JSON.parse(rawCustomSections) as {
        title: string;
        description: string;
        type: string;
        key_phrases: string[];
      }[];
      const matched = customSections.find(s => s.type === sectionType || s.title.toLowerCase() === sectionTitle.toLowerCase());
      if (matched) {
        secInstructions = matched.description + (matched.key_phrases?.length ? `\nMake sure to address these key terms/themes: ${matched.key_phrases.join(", ")}.` : "") + `\nDo not use any markdown tables. Use only paragraphs and bullet points.`;
      }
    } catch {
      // Fallback matching
    }
  }

  if (!secInstructions) {
    const matchedKey = Object.keys(SECTION_DEFINITIONS).find(
      k => k === sectionType || SECTION_DEFINITIONS[k].title.toLowerCase() === sectionTitle.toLowerCase()
    );
    if (matchedKey) {
      secInstructions = SECTION_DEFINITIONS[matchedKey].instructions;
      secWordCount = SECTION_DEFINITIONS[matchedKey].wordCount;
    } else {
      secInstructions = `Draft a professional section titled "${sectionTitle}" based on the project requirements. Keep it professional, and use bullet points with bold labels where structure is needed. Do not use any table formatting.`;
    }
  }

  const client = await getAIClient();
  const basePrompt = buildGeneratePrompt(
    sectionType,
    analysis,
    proposalType,
    followupAnswers,
    settingsContext,
    { title: sectionTitle, instructions: secInstructions, wordCount: secWordCount }
  );

  let finalPrompt = basePrompt;
  if (userInstructions && userInstructions.trim()) {
    finalPrompt += `\n\n## CRITICAL REVISION INSTRUCTION FROM THE USER:\n${userInstructions}\n\nRewrite this section, making sure to apply the above revision request while adhering to the original guidelines. Begin writing the revised section now:`;
  }

  for await (const chunk of client.generateTextStream(finalPrompt)) {
    yield chunk;
  }
}

// ─── Non-streaming (collect all sections) ───────────────────────────────────

export async function generateProposalSections(
  analysis: ProjectAnalysis,
  proposalType: ProposalType,
  followupAnswers?: Record<string, string>,
  templateId?: string
): Promise<ProposalSection[]> {
  const client = await getAIClient();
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

  // ── Resolve template section structures ──────────────────────────────────
  const template = templateId ? await getTemplate(templateId) : null;
  let sectionsToGenerate: { type: string; title: string; instructions: string; wordCount: string }[] = [];

  if (template) {
    try {
      const customSectionsPath = path.join(PATHS.rules, `template-${template.id}-sections.json`);
      const rawCustomSections = await fs.readFile(customSectionsPath, "utf-8");
      const customSections = JSON.parse(rawCustomSections) as {
        title: string;
        description: string;
        type: string;
        key_phrases: string[];
      }[];
      
      sectionsToGenerate = customSections.map(s => ({
        type: s.type || "custom",
        title: s.title,
        instructions: s.description + (s.key_phrases?.length ? `\nMake sure to address these key terms/themes: ${s.key_phrases.join(", ")}.` : "") + `\nDo not use any markdown tables. Use only paragraphs and bullet points.`,
        wordCount: "200-300"
      }));
    } catch {
      // Fallback mapping preview sections to system definitions or custom prompts
      sectionsToGenerate = template.preview_sections.map(title => {
        const matchedKey = Object.keys(SECTION_DEFINITIONS).find(
          k => SECTION_DEFINITIONS[k].title.toLowerCase() === title.toLowerCase() ||
               k.toLowerCase() === title.toLowerCase().replace(/[^a-z]/g, "")
        );
        if (matchedKey) {
          return {
            type: matchedKey,
            title: SECTION_DEFINITIONS[matchedKey].title,
            instructions: SECTION_DEFINITIONS[matchedKey].instructions,
            wordCount: SECTION_DEFINITIONS[matchedKey].wordCount
          };
        }
        return {
          type: "custom",
          title,
          instructions: `Draft a professional section titled "${title}" based on the project requirements. Keep it professional, and use bullet points with bold labels where structure is needed. Do not use any table formatting.`,
          wordCount: "200–300"
        };
      });
    }
  } else {
    sectionsToGenerate = PROPOSAL_SECTIONS.map(s => ({
      type: s,
      title: SECTION_DEFINITIONS[s].title,
      instructions: SECTION_DEFINITIONS[s].instructions,
      wordCount: SECTION_DEFINITIONS[s].wordCount
    }));
  }

  // Filter out who_we_are from AI generation if already emitted as locked
  const filteredSections = whoWeAreContent
    ? sectionsToGenerate.filter((s) => s.type !== "who_we_are")
    : sectionsToGenerate;

  for (const sec of filteredSections) {
    const prompt = buildGeneratePrompt(
      sec.type,
      analysis,
      proposalType,
      followupAnswers,
      settingsContext,
      { title: sec.title, instructions: sec.instructions, wordCount: sec.wordCount }
    );

    const content = await client.generateText(prompt);

    sections.push({
      id: uuidv4(),
      title: sec.title,
      content,
      order: sections.length,
      type: sec.type as ProposalSection["type"],
    });
  }

  return sections;
}
