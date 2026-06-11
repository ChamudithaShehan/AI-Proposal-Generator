import { NextRequest, NextResponse } from "next/server";
import { getKBEntry, deleteKBEntry } from "../../../../lib/kb/knowledge-base";
import { wrapApiRoute } from "../../../../lib/utils/api-handler";
import { AppError } from "../../../../lib/utils/errors";

export const GET = wrapApiRoute(async (request: NextRequest, segment: { params: Promise<{ id: string }> }) => {
  const { id } = await segment.params;
  const entry = await getKBEntry(id);
  if (!entry) {
    throw new AppError(`Knowledge Base entry with ID '${id}' not found.`, 404, "ENTRY_NOT_FOUND");
  }
  return NextResponse.json({ success: true, entry });
});

export const DELETE = wrapApiRoute(async (request: NextRequest, segment: { params: Promise<{ id: string }> }) => {
  const { id } = await segment.params;
  const success = await deleteKBEntry(id);
  if (!success) {
    throw new AppError(`Failed to delete Knowledge Base entry with ID '${id}'.`, 404, "ENTRY_NOT_FOUND");
  }
  return NextResponse.json({ success: true });
});
