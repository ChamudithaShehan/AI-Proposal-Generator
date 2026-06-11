import type { ProjectAnalysis, ProposalType } from "../../types";

// ─── Section definitions matching the reference proposal design ──────────────
// CRITICAL: No markdown table syntax. All structured data uses bullet points.

export const SECTION_DEFINITIONS: Record<
  string,
  { title: string; instructions: string; wordCount: string }
> = {
  who_we_are: {
    title: "Who We Are?",
    instructions: `Write a professional company introduction section for the service provider. Include:
- A compelling paragraph about the company's values, approach, and expertise in software development
- What makes the company different (digital innovation, business understanding, reliability)
- A statement that technology should simplify operations, reduce manual work, help teams decide
- The company registration number if provided in the context (e.g., "officially registered under Company Registration Number: [number]")
- A tailored sentence connecting the company to the specific client project goals

Write in first-person plural ("we", "our", "us"). Keep it professional and warm (150–200 words).`,
    wordCount: "150–200",
  },

  the_solution: {
    title: "The Solution",
    instructions: `Describe the proposed solution for this specific project. Include:
- A clear project overview paragraph explaining what will be built or enhanced and why
- A subheading "The proposed solution will include the following enhancements:"
- For each module in the project context, write a bold module name followed by a colon, then a clear 1–2 sentence description of what it does.
  Format each module as a bullet point: **Module Name:** Description sentence.
- After the module list, write "The proposed solution will help improve:" followed by 5–7 bullet points summarizing the key improvements.
- Write with clarity and confidence. Use present tense ("This module will allow the team to...").

IMPORTANT: Do NOT use any table syntax. Use only bullet points and paragraphs.
(280–380 words)`,
    wordCount: "280–380",
  },

  investment_ownership: {
    title: "Investment & Ownership",
    instructions: `Create a professional investment section. Include:
- An opening paragraph explaining the investment covers planning, UI implementation, backend development, database integration, testing, and deployment support for the agreed scope.

- A subheading "Development Investment & Phased Approach"
- List each project phase as a structured bullet point:
  **Phase 1** — [list the modules included] — Development Cost: [amount]
  **Phase 2** — [list the modules included] — Development Cost: [amount]
  **Total Development Investment:** [total amount]
  Base cost estimates on the estimated_budget in the project context. If not specified, produce reasonable estimates in LKR.

- An "Ownership" paragraph: After completion of the development and final payment, the client will receive full access to all developed modules integrated into the existing system. Mention that API usage costs (if any) are separate from the development fee and will depend on actual monthly usage.

IMPORTANT: Do NOT use any table syntax (no | characters or --- rows). Use only bullet points and paragraphs.
(200–280 words)`,
    wordCount: "200–280",
  },

  payment_milestones: {
    title: "Proposed Payment Milestones",
    instructions: `Create a detailed payment schedule section. Include:
- A brief intro paragraph explaining how the total investment will be divided into milestone payments, ensuring smooth delivery while guaranteeing compensation for each phase of delivered work.

- List each milestone as a numbered item with bold labels:
  **1. Project Setup & Advance** — Contract signing and commencement of Phase 1 development — Timeline: Before Project Kickoff — Amount: [~20% of total]
  **2. Phase 1 Handover** — Full delivery, testing, and handover of the core operational modules — Timeline: End of Week 2 (or agreed timeline) — Amount: [~40% of total]
  **3. Phase 2 Advance** — Commencement of Phase 2 / advanced features — Timeline: Upon client approval to start Phase 2 — Amount: [~20% of total]
  **4. Final Delivery** — Final launch, successful testing, and complete handover — Timeline: TBD (Based on Phase 2 start date) — Amount: [~20% of total]
  Base amounts on the estimated_budget from the project context.

- A "Payment Notes & Bank Details" subsection with these details on separate lines:
  **Account Name:** [bank_account_name from context]
  **Bank Name:** [bank_name]
  **Branch:** [bank_branch]
  **Account Number:** [bank_account_number]
  **Financial Contact:** For any payment-related inquiries, please contact at [bank_contact_phone].

- A closing "Payment Terms" note: Payments are due upon notification that the associated milestone deliverable has been completed and approved by the client.

IMPORTANT: Do NOT use any table syntax. Use only bullet points, numbered lists, and paragraphs.
(250–320 words)`,
    wordCount: "250–320",
  },

  api_usage: {
    title: "API Usage & Monthly Cost Estimation",
    instructions: `Write an API usage and cost estimation section. Include:
- An opening paragraph listing which third-party AI or external API services are required for this project (based on technologies in the context). If two services are used, name them both.

- For each major API service, write a subsection with the service name as a subheading. List costs as bullet points:
  **Per request/call:** [estimated cost range]
  **Daily estimate (based on expected volume):** [cost range]
  **Monthly estimate:** [cost range]

- A summary subsection titled "Total Estimated Monthly API Cost" listing:
  **[Service 1]:** [monthly range]
  **[Service 2]:** [monthly range]
  **Estimated Total:** [combined range]

If no AI/API services are in the project context, write: "This project does not require ongoing third-party API subscriptions. Any external integrations will use one-time setup costs included in the development fee." and end the section there.

IMPORTANT: Do NOT use any table syntax (no | characters). Use only bullet points and paragraphs.
(150–250 words)`,
    wordCount: "150–250",
  },

  project_execution_flow: {
    title: "Project Execution Flow",
    instructions: `Describe the project execution plan as a phased delivery process. Include:
- A subheading "A Phased Delivery Process"
- A brief intro paragraph: We will follow a clear development process. Phase 1 will be fast-tracked for delivery within the agreed timeline, while Phase 2 will remain on standby until the client requests it.

- **Phase 1: Core Modules** with numbered steps:
  **Step 1: Requirement Confirmation** — We will confirm the required fields, workflows, access levels, and final scope of each enhancement before starting development.
  **Step 2: UI/UX Planning** — The new screens will be planned according to the current system style, keeping the interface clean and easy for the team to use.
  **Step 3: Module Development & Testing** — The agreed system enhancements will be developed, connected with the existing workflow, and fully tested for functionality and data accuracy.

- **Phase 2: Advanced Features (Commences Only Upon Client Request)** with numbered steps:
  **Step 4: Advanced Integration** — Once approved, advanced modules will be integrated into the workflow.
  **Step 5: Final Testing & Deployment** — The enhancements will be tested thoroughly before final deployment to the live system.

- A closing motivational sentence: "We are here to help [client_name or 'your business'] enhance its existing system with trust, clarity, and precision."

Use the project context to name phases and steps appropriately.
(220–300 words)`,
    wordCount: "220–300",
  },

  agreement: {
    title: "Agreement",
    instructions: `Write a concise but professional legal agreement summary section. Include:
- A subheading "Terms Summary and Sign-Off Page"
- An intro paragraph: "The undersigned parties hereby agree to the terms, scope, and schedule outlined in this Project Proposal. Upon signing, this document constitutes the binding agreement for the development of the [project name]."

- A "Key Terms Confirmed:" section with bullet points:
  **Total Fixed Investment:** [amount from estimated_budget]
  **Phase 1 Duration:** [timeline from project context, e.g., "2 Weeks from the agreed start date"]
  **Phase 2 Duration:** To be scheduled upon client request after Phase 1 completion.
  **Architecture:** [brief tech stack summary]

Do NOT include signature blocks — these will be automatically added by the document system.

IMPORTANT: Do NOT use any table syntax (no | characters or --- rows). Use only bullet points and paragraphs. Do NOT write "Note:" or add any disclaimers.
(100–150 words)`,
    wordCount: "100–150",
  },
};

// ─── Build generation prompt ─────────────────────────────────────────────────

export function buildGeneratePrompt(
  sectionType: string,
  analysis: ProjectAnalysis,
  proposalType: ProposalType,
  followupAnswers?: Record<string, string>,
  settings?: {
    company_name?: string;
    company_registration?: string;
    company_who_we_are?: string;
    bank_account_name?: string;
    bank_name?: string;
    bank_branch?: string;
    bank_account_number?: string;
    bank_contact_phone?: string;
    company_phone_pm?: string;
    company_phone_analyst?: string;
    company_email?: string;
    company_website?: string;
  },
  customDefinition?: { title: string; instructions: string; wordCount: string }
): string {
  const sectionDef = customDefinition || SECTION_DEFINITIONS[sectionType];
  if (!sectionDef) return "";

  const context = JSON.stringify(analysis, null, 2);
  const answers = followupAnswers
    ? `\n## Additional Information from Client:\n${Object.entries(followupAnswers)
        .map(([k, v]) => `- ${k}: ${v}`)
        .join("\n")}`
    : "";

  const settingsContext = settings
    ? `\n## Company & Payment Details (use these verbatim where relevant):\n${JSON.stringify(settings, null, 2)}`
    : "";

  const immutableSections: string[] = [];
  if (analysis.locked_sections?.who_we_are) {
    immutableSections.push(
      `Title: Who We Are\n${analysis.locked_sections.who_we_are}`
    );
  }
  if (analysis.locked_sections?.project_overview) {
    immutableSections.push(
      `Title: Project Overview\n${analysis.locked_sections.project_overview}`
    );
  }
  const lockedContent = immutableSections.length
    ? `\n## Immutable Sections (Do Not Rewrite)\nThe following content is locked and must remain exactly unchanged:\n\n${immutableSections.join("\n\n---\n\n")}`
    : "";

  return `You are writing a section for a professional ${proposalType} proposal.

## Project Context (Structured Analysis):
\`\`\`json
${context}
\`\`\`
${answers}
${settingsContext}
${lockedContent}

## Section to Write: ${sectionDef.title}

## Writing Instructions:
${sectionDef.instructions}

## Target Length: ${sectionDef.wordCount} words

## ABSOLUTE RULES — NEVER BREAK THESE:
1. Write ONLY the section content, not the section title (the title is added separately by the system)
2. NEVER use markdown table syntax — no pipe characters (|), no separator rows (|---|---), no table headers. Use bullet points with bold labels instead.
3. NEVER include any text that reveals this was auto-generated or AI-written. No "Note:", no "Disclaimer:", no "Generated by", no "AI-powered". Write as a human business analyst.
4. Use professional, formal business language specific to the ${analysis.industry} industry
5. Reference actual modules and features from the project context — never use placeholder text like "[Insert here]"
6. Use clean prose, bold text (**bold**), and bullet points only
7. If immutable sections are provided, never rewrite, paraphrase, or alter them
8. For the "Who We Are?" section: if company_who_we_are is provided in settings, use it as the primary text (adapt the final sentence to reference this specific client/project)

Begin writing the section now:`;
}
