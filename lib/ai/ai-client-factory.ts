import * as gemini from "./gemini-client";
import * as ollama from "./ollama-client";
import { loadSettings } from "../storage/file-store";

export interface AIClient {
  generateText(prompt: string): Promise<string>;
  generateTextStream(prompt: string): AsyncGenerator<string>;
  generateJSON<T>(prompt: string): Promise<T>;
  resetModel(): void;
}

export async function getAIClient(): Promise<AIClient> {
  const settings = await loadSettings();
  const provider = settings.ai_provider || "ollama";
  if (provider === "gemini") {
    return gemini;
  }
  return ollama;
}
