import type { Proposal } from "../types";

/**
 * Generates a styled HTML representation of the proposal for PDF conversion.
 * This HTML is returned to the client, which uses the browser's print API
 * or jsPDF to render a PDF.
 */
export function generateProposalHTML(proposal: Proposal): string {
  const date = new Date(proposal.created_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const sectionsHTML = proposal.sections
    .map(
      (section) => `
    <div class="section">
      <div class="section-header">
        <h2>${section.title.toUpperCase()}</h2>
      </div>
      <div class="section-content">
        ${markdownToHTML(section.content)}
      </div>
    </div>
  `
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${proposal.analysis.project_title} — Proposal</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
  
  * { margin: 0; padding: 0; box-sizing: border-box; }
  
  body {
    font-family: 'Inter', 'Segoe UI', Arial, sans-serif;
    font-size: 10.5pt;
    color: #1a1a2e;
    background: #fff;
    line-height: 1.6;
  }

  .cover-page {
    page-break-after: always;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    padding: 60px 80px;
    position: relative;
    background: linear-gradient(135deg, #1E3A5F 0%, #0d1f3c 100%);
    color: white;
    justify-content: center;
  }

  .cover-accent { width: 80px; height: 6px; background: #4A90D9; margin-bottom: 48px; border-radius: 3px; }
  
  .cover-title { font-size: 38pt; font-weight: 700; line-height: 1.2; margin-bottom: 16px; color: #fff; }
  
  .cover-subtitle { font-size: 18pt; color: #4A90D9; font-weight: 600; margin-bottom: 8px; }
  
  .cover-meta-row { font-size: 11pt; color: rgba(255,255,255,0.7); margin-bottom: 40px; }
  
  .cover-divider { height: 2px; background: #4A90D9; margin: 32px 0; opacity: 0.5; }
  
  .cover-info { display: grid; gap: 12px; }
  
  .cover-info-row { font-size: 11pt; }
  .cover-info-row .label { font-weight: 600; color: rgba(255,255,255,0.6); text-transform: uppercase; font-size: 9pt; letter-spacing: 0.5px; }
  .cover-info-row .value { color: #fff; font-size: 11pt; margin-top: 2px; }

  .cover-confidential {
    position: absolute;
    bottom: 40px;
    left: 80px;
    right: 80px;
    font-size: 8.5pt;
    color: rgba(255,255,255,0.4);
    font-style: italic;
    text-align: center;
    border-top: 1px solid rgba(255,255,255,0.1);
    padding-top: 16px;
  }

  .document-body { padding: 48px 72px; }

  .section { margin-bottom: 40px; page-break-inside: avoid; }

  .section-header {
    background: linear-gradient(90deg, #1E3A5F, #2d5a8e);
    color: white;
    padding: 14px 20px;
    margin-bottom: 20px;
    border-radius: 4px;
  }

  .section-header h2 {
    font-size: 12pt;
    font-weight: 700;
    letter-spacing: 1px;
    color: #fff;
  }

  .section-content { padding: 0 4px; }

  .section-content p { margin-bottom: 12px; font-size: 10.5pt; line-height: 1.7; }

  .section-content h3 { font-size: 11.5pt; font-weight: 600; color: #1E3A5F; margin: 20px 0 8px; }

  .section-content ul { padding-left: 24px; margin-bottom: 12px; }
  .section-content ul li { margin-bottom: 5px; font-size: 10.5pt; line-height: 1.6; }

  .section-content ol { padding-left: 24px; margin-bottom: 12px; }
  .section-content ol li { margin-bottom: 5px; font-size: 10.5pt; }

  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 10pt; }
  th { background: #1E3A5F; color: white; padding: 10px 14px; text-align: left; font-weight: 600; }
  td { padding: 9px 14px; border-bottom: 1px solid #e2e8f0; }
  tr:nth-child(even) td { background: #f8fafc; }
  tr:hover td { background: #EEF2FF; }

  strong { font-weight: 600; color: #1E3A5F; }

  .signature-section { margin-top: 60px; padding-top: 30px; border-top: 2px solid #e2e8f0; }
  
  .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 60px; margin-top: 30px; }
  
  .sig-block h4 { font-size: 11pt; font-weight: 600; color: #1E3A5F; margin-bottom: 40px; }
  
  .sig-line { border-bottom: 1px solid #333; padding-bottom: 6px; margin-bottom: 8px; font-size: 9.5pt; color: #666; }

  @media print {
    .cover-page { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .section-header { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    th { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>

<!-- Cover Page -->
<div class="cover-page">
  <div class="cover-accent"></div>
  <div class="cover-title">${proposal.analysis.project_title || "Business Proposal"}</div>
  <div class="cover-subtitle">${proposal.proposal_type.charAt(0).toUpperCase() + proposal.proposal_type.slice(1)} Proposal</div>
  <div class="cover-meta-row">${proposal.analysis.industry} &middot; ${proposal.analysis.project_type}</div>
  <div class="cover-divider"></div>
  <div class="cover-info">
    <div class="cover-info-row">
      <div class="label">Prepared For</div>
      <div class="value">${proposal.analysis.client_name || proposal.analysis.company_name || "[Client Name]"}</div>
    </div>
    <div class="cover-info-row">
      <div class="label">Prepared By</div>
      <div class="value">ProposalAI System</div>
    </div>
    <div class="cover-info-row">
      <div class="label">Date</div>
      <div class="value">${date}</div>
    </div>
    <div class="cover-info-row">
      <div class="label">Document Status</div>
      <div class="value" style="color:#ff6b6b;">Confidential</div>
    </div>
  </div>
  <div class="cover-confidential">
    CONFIDENTIALITY NOTICE: This document contains proprietary and confidential information intended solely for the addressed recipient. 
    Any reproduction or distribution without written consent is strictly prohibited.
  </div>
</div>

<!-- Proposal Body -->
<div class="document-body">
  ${sectionsHTML}
  
  <!-- Signature Section -->
  <div class="signature-section">
    <div class="section-header">
      <h2>AUTHORIZATION &amp; SIGNATURES</h2>
    </div>
    <p style="margin-bottom: 24px; font-size: 10.5pt;">By signing below, both parties acknowledge and agree to the terms outlined in this proposal document.</p>
    <div class="sig-grid">
      <div class="sig-block">
        <h4>Client Representative</h4>
        <div class="sig-line">Signature: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
        <div class="sig-line">Name: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
        <div class="sig-line">Title: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
        <div class="sig-line">Date: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
      </div>
      <div class="sig-block">
        <h4>Service Provider</h4>
        <div class="sig-line">Signature: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
        <div class="sig-line">Name: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
        <div class="sig-line">Title: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
        <div class="sig-line">Date: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</div>
      </div>
    </div>
  </div>
</div>

</body>
</html>`;
}

// ─── Simple markdown → HTML converter ──────────────────────────────────────

function markdownToHTML(md: string): string {
  let html = md
    // Escape HTML entities first
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    // Headers
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h3>$1</h3>")
    // Bold
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    // Italic
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    // Tables
    .replace(
      /(\|.+\|\n)((?:\|[-:]+)+\|?\n)((?:\|.+\|\n?)*)/g,
      (match, header, separator, body) => {
        const headers = header
          .split("|")
          .filter((c: string) => c.trim())
          .map((c: string) => `<th>${c.trim()}</th>`)
          .join("");
        const rows = body
          .trim()
          .split("\n")
          .map(
            (row: string) =>
              "<tr>" +
              row
                .split("|")
                .filter((c: string) => c.trim())
                .map((c: string) => `<td>${c.trim()}</td>`)
                .join("") +
              "</tr>"
          )
          .join("\n");
        return `<table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table>`;
      }
    )
    // Unordered lists
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>\n?)+/g, (match) => `<ul>${match}</ul>`)
    // Paragraphs
    .replace(/\n\n(.+)/g, "<p>$1</p>")
    .replace(/^(?!<[huptl]|<\/|$)(.+)$/gm, "<p>$1</p>")
    // Line breaks
    .replace(/\n/g, " ");

  return html;
}
