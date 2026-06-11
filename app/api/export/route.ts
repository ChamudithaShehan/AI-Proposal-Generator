import { NextRequest, NextResponse } from "next/server";
import { getProposal, saveExport, loadSettings } from "../../../lib/storage/file-store";
import { generateDocx } from "../../../lib/documents/docx-generator";
import { generateProposalHTML } from "../../../lib/documents/pdf-generator";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { proposal_id, format } = body;

    if (!proposal_id || !format) {
      return NextResponse.json(
        { error: "proposal_id and format are required" },
        { status: 400 }
      );
    }

    const [proposal, settings] = await Promise.all([
      getProposal(proposal_id),
      loadSettings(),
    ]);

    if (!proposal) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }

    if (format === "docx") {
      const buffer = await generateDocx(proposal, settings);
      await saveExport(proposal_id, "docx", buffer);
      const filename = `${proposal.analysis.project_title.replace(/[^a-z0-9]/gi, "_")}_proposal.docx`;

      return new Response(new Uint8Array(buffer), {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Content-Length": buffer.byteLength.toString(),
        },
      });
    }

    if (format === "html") {
      // Return HTML for browser-side PDF printing
      const html = await generateProposalHTML(proposal, settings);
      return new Response(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
        },
      });
    }

    return NextResponse.json({ error: "Invalid format" }, { status: 400 });
  } catch (err) {
    console.error("[/api/export]", err);
    const message = err instanceof Error ? err.message : "Export failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
