import { getAIClient } from "./ai-client-factory";
import { buildFollowUpPrompt } from "./prompts/followup-prompt";
import type { ProjectAnalysis, FollowUpQuestion } from "../types";

export async function generateFollowUpQuestions(
  analysis: ProjectAnalysis
): Promise<FollowUpQuestion[]> {
  // Skip follow-up if confidence is high and no missing fields
  if (analysis.confidence_score >= 0.9 && analysis.missing_fields.length === 0) {
    return [];
  }

  const prompt = buildFollowUpPrompt(analysis);

  try {
    const client = await getAIClient();
    const questions = await client.generateJSON<FollowUpQuestion[]>(prompt);
    if (!Array.isArray(questions)) return [];
    return questions.slice(0, 6); // max 6 questions
  } catch {
    // If AI fails, generate basic follow-ups from missing fields
    return generateFallbackQuestions(analysis.missing_fields);
  }
}

function generateFallbackQuestions(
  missingFields: string[]
): FollowUpQuestion[] {
  const fallbacks: Record<string, FollowUpQuestion> = {
    budget: {
      id: "budget",
      question: "What is the estimated project budget or investment range?",
      field: "budget",
      type: "text",
      required: true,
      hint: "e.g., $10,000–$25,000 USD, or 'budget is flexible'",
    },
    deadline: {
      id: "deadline",
      question: "What is the desired project completion deadline?",
      field: "deadline",
      type: "text",
      required: false,
      hint: "e.g., 'End of Q3 2025' or '6 months from project start'",
    },
    user_count: {
      id: "user_count",
      question: "How many users will be using the system?",
      field: "user_count",
      type: "number",
      required: true,
      hint: "Concurrent users or total registered users",
    },
    deployment_preference: {
      id: "deployment",
      question: "What is the preferred deployment environment?",
      field: "deployment",
      type: "select",
      options: [
        "Cloud (AWS/Azure/GCP)",
        "On-premise server",
        "Local server",
        "Hybrid",
        "Not sure",
      ],
      required: false,
      hint: undefined,
    },
    mobile_support: {
      id: "mobile",
      question: "Should the system support mobile devices?",
      field: "mobile_support",
      type: "select",
      options: [
        "Yes, native mobile app",
        "Yes, mobile-responsive web",
        "No, desktop only",
      ],
      required: false,
      hint: undefined,
    },
    existing_system_integration: {
      id: "integration",
      question:
        "Does the system need to integrate with any existing software or APIs?",
      field: "integrations",
      type: "text",
      required: false,
      hint:
        "e.g., 'QuickBooks accounting', 'existing ERP', 'payment gateway (Stripe)'",
    },
  };

  return missingFields
    .filter((f) => fallbacks[f])
    .map((f) => fallbacks[f])
    .slice(0, 5);
}
