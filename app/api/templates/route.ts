import { NextResponse } from "next/server";
import { listTemplates } from "../../../lib/storage/file-store";

export async function GET() {
  try {
    const templates = await listTemplates();
    return NextResponse.json({ templates });
  } catch (err) {
    console.error("[/api/templates]", err);
    return NextResponse.json({ error: "Failed to load templates" }, { status: 500 });
  }
}
