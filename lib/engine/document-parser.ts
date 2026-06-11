import mammoth from "mammoth";
import * as pdfModule from "pdf-parse";
const pdf = ((pdfModule as any).default || pdfModule) as any;
import { AppError } from "../utils/errors";
import { logger } from "../utils/logger";

export async function parseDocument(buffer: Buffer, mimeType: string): Promise<string> {
  try {
    logger.info(`Parsing document with mimeType: ${mimeType}`);

    if (mimeType === "application/pdf" || mimeType.endsWith("pdf")) {
      const data = await pdf(buffer);
      return data.text || "";
    } else if (
      mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      mimeType.endsWith("document") ||
      mimeType.endsWith("docx")
    ) {
      const result = await mammoth.extractRawText({ buffer });
      return result.value || "";
    } else if (mimeType.startsWith("text/") || mimeType.endsWith("txt")) {
      return buffer.toString("utf-8");
    } else {
      throw new AppError(
        `Unsupported file type: ${mimeType}. Please upload a .docx, .pdf, or .txt file.`,
        400,
        "UNSUPPORTED_FILE_TYPE"
      );
    }
  } catch (error) {
    logger.error("Failed to parse document", error);
    if (error instanceof AppError) throw error;
    throw new AppError(
      `Error parsing document: ${error instanceof Error ? error.message : "Unknown error"}`,
      500,
      "PARSING_ERROR"
    );
  }
}
