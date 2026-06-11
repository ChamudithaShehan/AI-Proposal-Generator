import { NextRequest } from "next/server";
import { generateSingleSectionStream } from "../../../../lib/ai/generator";
import { getProposal, saveProposal } from "../../../../lib/storage/file-store";
import type { StreamEvent } from "../../../../lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { proposal_id, section_id, instructions } = body;

    if (!proposal_id || !section_id) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: proposal_id and section_id" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const proposal = await getProposal(proposal_id);
    if (!proposal) {
      return new Response(
        JSON.stringify({ error: "Proposal not found" }),
        { status: 404, headers: { "Content-Type": "application/json" } }
      );
    }

    const sectionIndex = proposal.sections.findIndex((s) => s.id === section_id);
    if (sectionIndex === -1) {
      return new Response(
        JSON.stringify({ error: "Section not found in proposal" }),
        { status: 404, headers: { "Content-Type": "application/json" } }
      );
    }

    const targetSection = proposal.sections[sectionIndex];

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (event: StreamEvent) => {
          const data = `data: ${JSON.stringify(event)}\n\n`;
          controller.enqueue(encoder.encode(data));
        };

        // Send start event
        sendEvent({
          type: "section_start",
          section_id: targetSection.id,
          section_title: targetSection.title,
        });

        let accumulatedContent = "";

        try {
          const generator = generateSingleSectionStream(
            proposal.analysis,
            proposal.proposal_type,
            targetSection.type,
            targetSection.title,
            proposal.followup_answers,
            proposal.template_id,
            instructions
          );

          for await (const chunk of generator) {
            accumulatedContent += chunk;
            sendEvent({
              type: "section_chunk",
              section_id: targetSection.id,
              chunk,
            });
          }

          // Generate complete. Create version history record.
          const versions = [...(proposal.versions || [])];
          versions.push({
            version_id: `v_${Date.now()}`,
            timestamp: new Date().toISOString(),
            created_by: instructions ? `AI Rewrite: ${instructions.slice(0, 30)}...` : "AI Section Regeneration",
            sections: JSON.parse(JSON.stringify(proposal.sections)), // Deep copy original sections
          });

          // Update proposal section
          const updatedSections = [...proposal.sections];
          updatedSections[sectionIndex] = {
            ...targetSection,
            content: accumulatedContent,
          };

          const updatedProposal = {
            ...proposal,
            sections: updatedSections,
            versions,
            updated_at: new Date().toISOString(),
          };

          await saveProposal(updatedProposal);

          sendEvent({ type: "section_end", section_id: targetSection.id });
          sendEvent({ type: "done" });
        } catch (err) {
          sendEvent({
            type: "error",
            error: err instanceof Error ? err.message : "Section regeneration failed",
          });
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
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return new Response(
      JSON.stringify({ error: msg }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
