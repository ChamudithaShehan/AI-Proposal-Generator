import { Ollama } from "ollama";
import { SYSTEM_PROMPT } from "./prompts/system-prompt";
import { loadSettings } from "../storage/file-store";

// ─── Config ─────────────────────────────────────────────────────────────────

async function getConfig() {
  const settings = await loadSettings();
  const model =
    process.env.OLLAMA_MODEL || settings.ollama_model || "llama3";
  const host =
    process.env.OLLAMA_HOST || settings.ollama_host || "http://localhost:11434";
  return { model, host };
}

async function createClient() {
  const { host } = await getConfig();
  return new Ollama({ host });
}

function toConnectionError(err: unknown, host: string): never {
  if (err instanceof Error && /fetch failed/i.test(err.message)) {
    throw new Error(
      `Cannot connect to Ollama at ${host}. Start Ollama and ensure the URL is reachable in Settings.`
    );
  }
  throw err;
}

// ─── Reset (no-op for Ollama — kept for API compatibility) ───────────────────
export function resetModel(): void {
  // Ollama connections are stateless — nothing to reset
}

// ─── Single text generation ──────────────────────────────────────────────────

export async function generateText(prompt: string): Promise<string> {
  const { model, host } = await getConfig();
  const client = await createClient();

  let response;
  try {
    response = await client.chat({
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
  } catch (err) {
    toConnectionError(err, host);
  }

  return response.message.content;
}

// ─── Streaming text generation ───────────────────────────────────────────────

export async function* generateTextStream(
  prompt: string
): AsyncGenerator<string> {
  const { model, host } = await getConfig();
  const client = await createClient();

  let stream;
  try {
    stream = await client.chat({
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
  } catch (err) {
    toConnectionError(err, host);
  }

  for await (const chunk of stream) {
    const text = chunk.message.content;
    if (text) yield text;
  }
}

// ─── JSON extraction ─────────────────────────────────────────────────────────

export async function generateJSON<T>(prompt: string): Promise<T> {
  const { model, host } = await getConfig();
  const client = await createClient();

  // Ask for strict JSON output with lower temperature
  let response;
  try {
    response = await client.chat({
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
  } catch (err) {
    toConnectionError(err, host);
  }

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
