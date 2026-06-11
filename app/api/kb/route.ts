import { NextRequest, NextResponse } from "next/server";
import { listKBEntries, saveKBEntry, searchKB } from "../../../lib/kb/knowledge-base";
import { wrapApiRoute } from "../../../lib/utils/api-handler";
import { ValidationError } from "../../../lib/utils/errors";
import type { KnowledgeBaseEntry } from "../../../lib/types";
import { v4 as uuidv4 } from "uuid";

export const GET = wrapApiRoute(async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("query") || "";
  const category = searchParams.get("category") || "";

  if (query) {
    const results = await searchKB(query, category || undefined);
    return NextResponse.json({ success: true, entries: results.map(r => r.entry) });
  }

  const entries = await listKBEntries();
  const filtered = category && category !== "All" ? entries.filter(e => e.category === category) : entries;
  return NextResponse.json({ success: true, entries: filtered });
});

export const POST = wrapApiRoute(async (request: NextRequest) => {
  const body = await request.json();
  const { title, content, category, tags } = body;

  if (!title || !title.trim()) {
    throw new ValidationError("Title is required.");
  }
  if (!content || !content.trim()) {
    throw new ValidationError("Content is required.");
  }

  const entry: KnowledgeBaseEntry = {
    id: body.id || `kb_${uuidv4().replace(/-/g, "").slice(0, 12)}`,
    title: title.trim(),
    content: content.trim(),
    category: category || "General",
    tags: Array.isArray(tags) ? tags : [],
    created_at: body.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  await saveKBEntry(entry);
  return NextResponse.json({ success: true, entry });
});
