import { generateTextStream } from "./ollama-client";
import { buildGeneratePrompt, SECTION_DEFINITIONS } from "./prompts/generate-prompt";
import type {
  ProjectAnalysis,
  ProposalType,
  ProposalSection,
  StreamEvent,
} from "../types";
import { v4 as uuidv4 } from "uuid";

// Sections to include based on proposal type
const PROPOSAL_SECTIONS: Record<ProposalType, string[]> = {
  business: [
    "executive_summary",
    "problem_statement",
    "proposed_solution",
    "features",
    "timeline",
    "budget",
    "deliverables",
    "maintenance",
    "conclusion",
  ],
  technical: [
    "executive_summary",
    "problem_statement",
    "proposed_solution",
    "features",
    "technical_architecture",
    "timeline",
    "deliverables",
    "maintenance",
    "conclusion",
  ],
  project: [
    "executive_summary",
    "problem_statement",
    "proposed_solution",
    "features",
    "technical_architecture",
    "timeline",
    "budget",
    "deliverables",
    "maintenance",
    "conclusion",
  ],
};

// ─── Streaming generator ────────────────────────────────────────────────────

export async function* generateProposalStream(
  analysis: ProjectAnalysis,
  proposalType: ProposalType,
  followupAnswers?: Record<string, string>
): AsyncGenerator<StreamEvent> {
  const sectionTypes = PROPOSAL_SECTIONS[proposalType];

  for (const sectionType of sectionTypes) {
    const sectionDef = SECTION_DEFINITIONS[sectionType];
    if (!sectionDef) continue;

    const sectionId = uuidv4();

    // Signal section start
    yield {
      type: "section_start",
      section_id: sectionId,
      section_title: sectionDef.title,
    };

    const prompt = buildGeneratePrompt(
      sectionType,
      analysis,
      proposalType,
      followupAnswers
    );

    try {
      let fullContent = "";
      for await (const chunk of generateTextStream(prompt)) {
        fullContent += chunk;
        yield {
          type: "section_chunk",
          section_id: sectionId,
          chunk,
        };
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
  const sectionTypes = PROPOSAL_SECTIONS[proposalType];
  const sections: ProposalSection[] = [];

  for (let i = 0; i < sectionTypes.length; i++) {
    const sectionType = sectionTypes[i];
    const sectionDef = SECTION_DEFINITIONS[sectionType];
    if (!sectionDef) continue;

    const prompt = buildGeneratePrompt(
      sectionType,
      analysis,
      proposalType,
      followupAnswers
    );

    const content = await generateText(prompt);

    sections.push({
      id: uuidv4(),
      title: sectionDef.title,
      content,
      order: i,
      type: sectionType as ProposalSection["type"],
    });
  }

  return sections;
}
