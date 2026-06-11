import { NextRequest, NextResponse } from "next/server";
import {
  listProposals,
  deleteProposal,
  getProposal,
  saveProposal,
} from "../../../lib/storage/file-store";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (id) {
    const proposal = await getProposal(id);
    if (!proposal) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }
    return NextResponse.json({ proposal });
  }

  const proposals = await listProposals();
  return NextResponse.json({ proposals });
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "ID is required" }, { status: 400 });
  }

  const success = await deleteProposal(id);
  if (!success) {
    return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { proposal } = body;
    if (!proposal || !proposal.id) {
      return NextResponse.json({ error: "Proposal object with ID is required" }, { status: 400 });
    }
    
    const existing = await getProposal(proposal.id);
    if (!existing) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }

    const versions = [...(existing.versions || [])];
    if (proposal.sections && JSON.stringify(existing.sections) !== JSON.stringify(proposal.sections)) {
      versions.push({
        version_id: `v_${Date.now()}`,
        timestamp: new Date().toISOString(),
        created_by: "User Edit",
        sections: existing.sections,
      });
    }

    const updated = {
      ...existing,
      ...proposal,
      versions,
      updated_at: new Date().toISOString(),
    };
    
    await saveProposal(updated);
    return NextResponse.json({ success: true, proposal: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update proposal";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
