import { Ollama } from "ollama";
import { SYSTEM_PROMPT } from "./prompts/system-prompt";

// ─── Config ─────────────────────────────────────────────────────────────────

function getConfig() {
  const model = process.env.OLLAMA_MODEL || "llama3";
  const host = process.env.OLLAMA_HOST || "http://localhost:11434";
  return { model, host };
}

function createClient() {
  const { host } = getConfig();
  return new Ollama({ host });
}

// ─── Reset (no-op for Ollama — kept for API compatibility) ───────────────────
export function resetModel(): void {
  // Ollama connections are stateless — nothing to reset
}

// ─── Single text generation ──────────────────────────────────────────────────

export async function generateText(prompt: string): Promise<string> {
  const { model } = getConfig();
  const client = createClient();

  const response = await client.chat({
    model,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
    options: {
      temperature: 0.7,
      top_p: 0.95,
      num_predict: 8192,
    },
  });

  return response.message.content;
}

// ─── Streaming text generation ───────────────────────────────────────────────

export async function* generateTextStream(
  prompt: string
): AsyncGenerator<string> {
  const { model } = getConfig();
  const client = createClient();

  const stream = await client.chat({
    model,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
    stream: true,
    options: {
      temperature: 0.7,
      top_p: 0.95,
      num_predict: 8192,
    },
  });

  for await (const chunk of stream) {
    const text = chunk.message.content;
    if (text) yield text;
  }
}

// ─── JSON extraction ─────────────────────────────────────────────────────────

export async function generateJSON<T>(prompt: string): Promise<T> {
  const { model } = getConfig();
  const client = createClient();

  // Ask for strict JSON output with lower temperature
  const response = await client.chat({
    model,
    messages: [
      {
        role: "system",
        content:
          SYSTEM_PROMPT +
          "\n\nCRITICAL: Your response must be ONLY valid JSON. No markdown code blocks, no explanation, no extra text. Just raw JSON.",
      },
      { role: "user", content: prompt },
    ],
    format: "json", // Ollama structured output (forces valid JSON from models that support it)
    options: {
      temperature: 0.2, // low temp for structured output
      top_p: 0.9,
      num_predict: 4096,
    },
  });

  const raw = response.message.content.trim();

  // Strip markdown code fences if model still adds them
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Try to extract JSON object/array from response
    const match = cleaned.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (match) {
      return JSON.parse(match[1]) as T;
    }
    throw new Error(
      `Failed to parse Ollama JSON response. Raw output: ${raw.slice(0, 500)}`
    );
  }
}
