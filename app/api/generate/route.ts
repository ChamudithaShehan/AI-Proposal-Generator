import { NextRequest } from "next/server";
import { generateProposalStream } from "../../../lib/ai/generator";
import { saveProposal } from "../../../lib/storage/file-store";
import type { GenerateRequest, Proposal, StreamEvent } from "../../../lib/types";
import { v4 as uuidv4 } from "uuid";

export async function POST(request: NextRequest) {
  const body: GenerateRequest = await request.json();
  const { analysis, template_id, proposal_type, followup_answers } = body;

  if (!analysis || !template_id || !proposal_type) {
    return new Response(
      JSON.stringify({ error: "Missing required fields" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const proposalId = uuidv4();
  const now = new Date().toISOString();

  // Initialize proposal draft
  const proposal: Proposal = {
    id: proposalId,
    created_at: now,
    updated_at: now,
    input_description: analysis.additional_context || "",
    analysis,
    template_id,
    template_name: template_id.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    proposal_type,
    sections: [],
    status: "generating",
    followup_answers,
  };

  // Save draft
  await saveProposal(proposal);

  // Server-Sent Events stream
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: StreamEvent) => {
        const data = `data: ${JSON.stringify(event)}\n\n`;
        controller.enqueue(encoder.encode(data));
      };

      // Send proposal ID first
      sendEvent({ type: "section_start", proposal_id: proposalId });

      const sectionContents: Record<string, string> = {};
      const sectionOrder: Array<{ id: string; title: string; type: string }> = [];

      try {
        for await (const event of generateProposalStream(
          analysis,
          proposal_type,
          followup_answers,
          template_id
        )) {
          sendEvent(event);

          if (event.type === "section_start" && event.section_id) {
            sectionOrder.push({
              id: event.section_id,
              title: event.section_title || "",
              type: "",
            });
            sectionContents[event.section_id] = "";
          }

          if (event.type === "section_chunk" && event.section_id && event.chunk) {
            sectionContents[event.section_id] += event.chunk;
          }

          if (event.type === "done") {
            // Finalize and save proposal
            proposal.sections = sectionOrder.map((s, i) => ({
              id: s.id,
              title: s.title,
              content: sectionContents[s.id] || "",
              order: i,
              type: "custom" as const,
            }));

            // Preserve any additional notes from analysis as a dedicated final section
            proposal.additional_notes = analysis.additional_context || "";
            if (proposal.additional_notes && proposal.additional_notes.trim()) {
              proposal.sections.push({
                id: `${proposalId}_additional_notes`,
                title: "Additional Notes",
                content: proposal.additional_notes,
                order: proposal.sections.length,
                type: "custom",
              });
            }

            proposal.status = "complete";
            proposal.updated_at = new Date().toISOString();
            await saveProposal(proposal);
          }
        }
      } catch (err) {
        sendEvent({
          type: "error",
          error: err instanceof Error ? err.message : "Generation failed",
        });

        // Mark proposal as error
        proposal.status = "error";
        await saveProposal(proposal);
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
