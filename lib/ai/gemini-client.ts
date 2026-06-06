import { GoogleGenerativeAI, GenerativeModel } from "@google/generative-ai";
import { SYSTEM_PROMPT } from "./prompts/system-prompt";
import { loadSettings } from "../storage/file-store";

let _model: GenerativeModel | null = null;

async function getModel(): Promise<GenerativeModel> {
  if (_model) return _model;

  // Try env first, then stored settings
  let apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const settings = await loadSettings();
    apiKey = settings.gemini_api_key;
  }

  if (!apiKey) {
    throw new Error(
      "Gemini API key not configured. Please add it in Settings or set GEMINI_API_KEY environment variable."
    );
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  _model = genAI.getGenerativeModel({
    model: "gemini-2.0-flash",
    systemInstruction: SYSTEM_PROMPT,
    generationConfig: {
      temperature: 0.7,
      topP: 0.95,
      maxOutputTokens: 8192,
    },
  });

  return _model;
}

// Invalidate cached model (e.g., after settings change)
export function resetModel(): void {
  _model = null;
}

// ─── Single text generation ─────────────────────────────────────────────────

export async function generateText(prompt: string): Promise<string> {
  const model = await getModel();
  const result = await model.generateContent(prompt);
  const response = result.response;
  return response.text();
}

// ─── Streaming text generation ──────────────────────────────────────────────

export async function* generateTextStream(
  prompt: string
): AsyncGenerator<string> {
  const model = await getModel();
  const result = await model.generateContentStream(prompt);

  for await (const chunk of result.stream) {
    const text = chunk.text();
    if (text) yield text;
  }
}

// ─── JSON extraction (strict mode) ─────────────────────────────────────────

export async function generateJSON<T>(prompt: string): Promise<T> {
  const model = await getModel();

  // Use low temperature for JSON to maximize consistency
  const jsonModel = model; // same model, prompt already instructs JSON
  const result = await jsonModel.generateContent(prompt);
  const raw = result.response.text().trim();

  // Strip markdown code blocks if present
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Try to extract JSON from response
    const match = cleaned.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (match) {
      return JSON.parse(match[1]) as T;
    }
    throw new Error(
      `Failed to parse AI JSON response. Raw output: ${raw.slice(0, 500)}`
    );
  }
}
