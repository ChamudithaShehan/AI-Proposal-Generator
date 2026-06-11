import { NextRequest, NextResponse } from "next/server";
import { parseDocument } from "../../../../lib/engine/document-parser";
import { importTemplateFromText } from "../../../../lib/engine/template-import-service";
import { wrapApiRoute } from "../../../../lib/utils/api-handler";
import { ValidationError } from "../../../../lib/utils/errors";

export const POST = wrapApiRoute(async (request: NextRequest) => {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    throw new ValidationError("No file provided in the upload request.");
  }

  const filename = file.name;
  // Fallback checks for mime types based on extension if empty
  let mimeType = file.type || "";
  if (!mimeType) {
    if (filename.endsWith(".pdf")) mimeType = "application/pdf";
    else if (filename.endsWith(".docx")) mimeType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    else if (filename.endsWith(".txt")) mimeType = "text/plain";
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  // Parse document to extract raw text
  const text = await parseDocument(buffer, mimeType);
  
  if (!text || !text.trim()) {
    throw new ValidationError("The document contains no readable text content.");
  }

  // Extract metadata and styles via AI client, save template & style profile
  const result = await importTemplateFromText(text, filename);

  return NextResponse.json({
    success: true,
    template: result.template,
    style_profile: result.styleProfile,
  });
});
