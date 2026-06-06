import type { ProjectAnalysis, ProposalType } from "../../types";

export const SECTION_DEFINITIONS: Record<
  string,
  { title: string; instructions: string; wordCount: string }
> = {
  executive_summary: {
    title: "Executive Summary",
    instructions: `Write a compelling executive summary that:
- Briefly introduces the project and its business value
- States the key problem being solved
- Summarizes the proposed solution in 2–3 sentences
- Mentions the key benefits and expected ROI
- Ends with a clear call to action
Keep it concise (200–300 words). Write in third-person professional style.`,
    wordCount: "200–300",
  },
  problem_statement: {
    title: "Problem Statement & Background",
    instructions: `Write a detailed problem statement that:
- Describes the current challenges and pain points the client faces
- Quantifies the impact where possible (time lost, revenue impact, inefficiency)
- Explains why existing solutions are insufficient
- Sets up the need for the proposed solution
Use specific industry context and realistic business language (250–350 words).`,
    wordCount: "250–350",
  },
  proposed_solution: {
    title: "Proposed Solution",
    instructions: `Describe the proposed solution in detail:
- Overview of the system/application being built
- How it addresses each identified problem
- Key differentiators of this solution
- High-level system capabilities
- Why this approach was chosen over alternatives
Write with confidence and clarity (300–400 words).`,
    wordCount: "300–400",
  },
  features: {
    title: "Features & Modules",
    instructions: `Create a comprehensive features list:
- Organize features by module/category
- For each module, list 3–6 specific features as bullet points
- Include both core and advanced features
- Mention any integrations or APIs
- Use professional feature names (not generic descriptions)
Format as: ## [Module Name]\n- Feature 1\n- Feature 2`,
    wordCount: "300–500",
  },
  technical_architecture: {
    title: "Technical Architecture & Stack",
    instructions: `Describe the technical architecture:
- System architecture overview (monolithic/microservices/serverless)
- Frontend technology and framework with justification
- Backend technology and framework
- Database selection and rationale
- Infrastructure and deployment approach
- Security architecture overview
- Integration points (APIs, third-party services)
- Performance and scalability considerations
Include a technology table: | Layer | Technology | Purpose |
Write with technical precision (350–500 words).`,
    wordCount: "350–500",
  },
  timeline: {
    title: "Project Timeline & Milestones",
    instructions: `Create a realistic project timeline:
- Break project into phases (Discovery, Design, Development, Testing, Deployment)
- Each phase must have: name, duration, key deliverables, and completion criteria
- Include a milestone table in markdown format
- Account for review cycles and buffer time
- Total timeline should match the estimated_timeline field

Format the milestone table as:
| Phase | Duration | Deliverables | Status |
|-------|----------|--------------|--------|

(350–450 words)`,
    wordCount: "350–450",
  },
  budget: {
    title: "Budget Estimation & Investment",
    instructions: `Provide a professional budget breakdown:
- Break down costs by category (Development, Design, Testing, Deployment, Training, Support)
- Provide cost ranges for each category, not fixed amounts
- Include total project investment range
- Mention payment milestone structure (e.g., 30% upfront, 40% mid, 30% delivery)
- Describe what's included and what's out of scope
- Mention any optional add-ons and their costs

Format the budget table as:
| Category | Description | Estimated Cost (USD) |
|----------|-------------|---------------------|

(300–400 words)`,
    wordCount: "300–400",
  },
  deliverables: {
    title: "Project Deliverables",
    instructions: `List all project deliverables clearly:
- Source code and codebase (with ownership transfer)
- Documentation (technical, user, API)
- Design files (UI/UX mockups, style guide)
- Deployment and infrastructure setup
- Training sessions and materials
- Testing reports and QA documentation
- Post-launch support plan

Organize by category and include acceptance criteria for key deliverables.
(200–300 words)`,
    wordCount: "200–300",
  },
  maintenance: {
    title: "Maintenance & Support",
    instructions: `Describe post-launch support and maintenance:
- Warranty period details (e.g., 3 months free bug fixing)
- Support tiers available (Basic, Standard, Premium)
- SLA details (response times, uptime guarantees)
- Update and enhancement process
- Hosting and infrastructure management options
- Long-term partnership approach

Include a support tiers table if appropriate (200–300 words).`,
    wordCount: "200–300",
  },
  conclusion: {
    title: "Conclusion & Next Steps",
    instructions: `Write a strong closing section:
- Summarize the key value proposition
- Reiterate confidence in delivering the project
- State clear next steps (contract signing, kickoff meeting, discovery session)
- Include a call to action
- Professional closing statement

Keep it brief and action-oriented (150–200 words).`,
    wordCount: "150–200",
  },
};

export function buildGeneratePrompt(
  sectionType: string,
  analysis: ProjectAnalysis,
  proposalType: ProposalType,
  followupAnswers?: Record<string, string>,
  additionalContext?: string
): string {
  const sectionDef = SECTION_DEFINITIONS[sectionType];
  if (!sectionDef) return "";

  const context = JSON.stringify(analysis, null, 2);
  const answers = followupAnswers
    ? `\n## Additional Information from Client:\n${Object.entries(followupAnswers)
        .map(([k, v]) => `- ${k}: ${v}`)
        .join("\n")}`
    : "";

  return `You are writing a section for a professional ${proposalType} proposal.

## Project Context (Structured Analysis):
\`\`\`json
${context}
\`\`\`
${answers}
${additionalContext ? `\n## Additional Context:\n${additionalContext}` : ""}

## Section to Write: ${sectionDef.title}

## Writing Instructions:
${sectionDef.instructions}

## Target Length: ${sectionDef.wordCount} words

## Critical Rules:
- Write only the section content, not the section title (the title will be added separately)
- Use professional, formal business language
- Make content specific to this project's industry (${analysis.industry}) and type (${analysis.project_type})
- Reference actual modules and features from the project context
- Do not use placeholder text like [Insert here] — generate real, specific content
- Use markdown formatting (bullet points, bold, tables where specified)

Begin writing the section now:`;
}
