import type { ProjectAnalysis } from "../../types";

export function buildFollowUpPrompt(analysis: ProjectAnalysis): string {
  const missingFields = analysis.missing_fields || [];
  const context = JSON.stringify(
    {
      project_type: analysis.project_type,
      industry: analysis.industry,
      modules: analysis.modules,
      estimated_users: analysis.estimated_users,
      missing_fields: missingFields,
      confidence_score: analysis.confidence_score,
    },
    null,
    2
  );

  return `You are a professional proposal consultant. Based on the project analysis below, generate a list of follow-up questions to gather missing critical information needed to write a complete professional proposal.

## Project Analysis:
\`\`\`json
${context}
\`\`\`

## Missing Fields Identified: ${missingFields.join(", ") || "None critical"}

## Instructions:
Generate 3–6 targeted, context-aware follow-up questions. Focus on the most impactful missing information.

Return ONLY a valid JSON array with this exact schema:
[
  {
    "id": "q1",
    "question": "What is the estimated project budget or investment range?",
    "field": "budget",
    "type": "text",
    "required": true,
    "hint": "e.g., $10,000–$20,000 USD or 'flexible'"
  },
  {
    "id": "q2",
    "question": "Should the system support mobile devices?",
    "field": "mobile_support",
    "type": "select",
    "options": ["Yes, native mobile app", "Yes, mobile-responsive web", "No, desktop only"],
    "required": false,
    "hint": null
  }
]

## Valid types: "text", "number", "boolean", "select"
## For "select" type, always include an "options" array
## Make questions specific to the project (${analysis.project_type} for ${analysis.industry})
## Return ONLY the JSON array, no additional text:`;
}
