import { NextRequest, NextResponse } from "next/server";
import { loadSettings, saveSettings } from "../../../lib/storage/file-store";
import { resetModel } from "../../../lib/ai/ollama-client";
import type { AppSettings } from "../../../lib/types";

export async function GET() {
  const settings = await loadSettings();
  // Don't expose full API keys in response — just whether they're set
  return NextResponse.json({
    ...settings,
    gemini_api_key: settings.gemini_api_key ? "***SET***" : undefined,
    openai_api_key: settings.openai_api_key ? "***SET***" : undefined,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body: Partial<AppSettings> = await request.json();
    const current = await loadSettings();
    const updated: AppSettings = { ...current, ...body };
    await saveSettings(updated);
    // Reset model cache if API key changed
    if (body.gemini_api_key || body.ai_provider) {
      resetModel();
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
