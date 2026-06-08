import { NextRequest, NextResponse } from "next/server";
import { analyzeDescription } from "../../../lib/ai/analyzer";
import { generateFollowUpQuestions } from "../../../lib/ai/followup";
import { selectTemplate } from "../../../lib/engine/template-selector";
import type { AnalyzeResponse } from "../../../lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { description, additional_notes, analysis: editedAnalysis } = body;

    let analysis;
    if (editedAnalysis) {
      analysis = editedAnalysis;
    } else {
      if (!description?.trim()) {
        return NextResponse.json(
          { error: "Project description is required" },
          { status: 400 }
        );
      }
      // Step 1: AI analysis
      analysis = await analyzeDescription(description, additional_notes);
    }

    // Step 2: Template recommendation
    const { recommended_templates } = await selectTemplate(analysis);

    // Step 3: Follow-up questions
    const follow_up_questions = await generateFollowUpQuestions(analysis);

    const response: AnalyzeResponse = {
      analysis,
      recommended_templates,
      follow_up_questions,
      needs_followup:
        follow_up_questions.length > 0 || analysis.confidence_score < 0.7,
    };

    return NextResponse.json(response);
  } catch (err) {
    console.error("[/api/analyze]", err);
    const message = err instanceof Error ? err.message : "Analysis failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
