import type { Proposal, AppSettings } from "../types";
import { getStyleProfile } from "../storage/file-store";

/**
 * Generates a styled HTML representation of the proposal matching the
 * learned Canva design or default branding, for browser-side PDF printing.
 * No AI branding, no markdown artifacts.
 */
export async function generateProposalHTML(proposal: Proposal, settings?: AppSettings): Promise<string> {
  const date = new Date(proposal.created_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const companyName = settings?.company_name || "Our Company";
  const tagline     = settings?.company_tagline || "";
  const clientName  = proposal.analysis.client_name || proposal.analysis.company_name || "";
  const email       = settings?.company_email || "";
  const website     = settings?.company_website || "";
  const phonePM     = settings?.company_phone_pm || "";
  const phoneBA     = settings?.company_phone_analyst || "";

  // ── Load style profile based on template id ──────────────────────────────
  const styleProfile = proposal.template_id ? await getStyleProfile(proposal.template_id) : null;
  const primaryColor = styleProfile?.primary_color || "#0A1628";
  const secondaryColor = styleProfile?.secondary_color || "#D4AF37";
  const fontFamily = styleProfile?.font_family || "Inter";
  
  // Create light accent bar color (transparent secondary color or #E8D5A3)
  const secondaryLight = styleProfile?.secondary_color 
    ? `${styleProfile.secondary_color}40` 
    : "#E8D5A3";

  // ── Table of Contents ─────────────────────────────────────────────────────
  const tocItems = proposal.sections
    .map(
      (sec, i) => `
        <div class="toc-row">
          <span class="toc-num">${String(i + 1).padStart(2, "0")}.</span>
          <span class="toc-label">${escapeHtml(sec.title)}</span>
        </div>`
    )
    .join("");

  // ── Sections HTML ─────────────────────────────────────────────────────────
  const sectionsHTML = proposal.sections
    .map((section) => {
      const isAgreement =
        section.type === "agreement" ||
        section.title.toLowerCase().includes("agreement");

      const signatureBlock = isAgreement
        ? `
        <div class="sig-grid">
          <div class="sig-block">
            <h4>For ${escapeHtml(companyName)}:</h4>
            <div class="sig-line">Signed:</div>
            <div class="sig-line">Name:</div>
            <div class="sig-line">Title:</div>
            <div class="sig-line">Date:</div>
          </div>
          <div class="sig-block">
            <h4>For the Client:</h4>
            <div class="sig-line">Signed:</div>
            <div class="sig-line">Name:</div>
            <div class="sig-line">Title:</div>
            <div class="sig-line">Date:</div>
          </div>
        </div>`
        : "";

      return `
    <div class="section">
      <div class="section-header">
        <h2>${escapeHtml(section.title)}</h2>
        <div class="section-accent"></div>
      </div>
      <div class="section-content">
        ${markdownToHTML(section.content)}
        ${signatureBlock}
      </div>
    </div>`;
    })
    .join("");

  // ── Contact rows ──────────────────────────────────────────────────────────
  const contactRows = [
    phonePM  ? `<div class="contact-row">${escapeHtml(phonePM)}<span class="contact-role">— Project Manager</span></div>` : "",
    phoneBA  ? `<div class="contact-row">${escapeHtml(phoneBA)}<span class="contact-role">— Business Product Analyst</span></div>` : "",
    email    ? `<div class="contact-row">${escapeHtml(email)}</div>` : "",
    website  ? `<div class="contact-row"><a href="${escapeHtml(website)}" class="contact-link">${escapeHtml(website)}</a></div>` : "",
  ].filter(Boolean).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(proposal.analysis.project_title)} — Proposal</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Outfit:wght@300;400;500;600;700;800&family=Roboto:wght@300;400;500;700&family=Lora:ital,wght@0,400;0,700;1,400&family=Playfair+Display:ital,wght@0,600;1,600&display=swap');

  :root {
    --primary-color: ${primaryColor};
    --secondary-color: ${secondaryColor};
    --secondary-light: ${secondaryLight};
    --font-family: '${fontFamily}', 'Inter', 'Segoe UI', Arial, sans-serif;
  }

  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    font-family: var(--font-family);
    font-size: 10.5pt;
    color: #2D3748;
    background: #fff;
    line-height: 1.65;
  }

  /* ── Cover Page ─────────────────────────────── */
  .cover-page {
    page-break-after: always;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    padding: 0;
    position: relative;
    background: #fff;
  }

  .cover-bar-dark { background: var(--primary-color); height: 12px; width: 100%; }
  .cover-bar-gold { background: var(--secondary-color); height: 5px; width: 100%; }

  .cover-body {
    padding: 60px 80px;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .cover-badge {
    font-size: 10pt;
    font-weight: 700;
    letter-spacing: 2.5px;
    color: var(--secondary-color);
    margin-bottom: 16px;
  }

  .cover-title {
    font-size: 38pt;
    font-weight: 800;
    line-height: 1.1;
    color: var(--primary-color);
    margin-bottom: 12px;
  }

  .cover-subtitle {
    font-size: 12pt;
    color: #718096;
    margin-bottom: 48px;
  }

  .cover-divider {
    height: 3px;
    background: linear-gradient(90deg, var(--secondary-color) 0%, transparent 100%);
    width: 120px;
    margin-bottom: 36px;
    border-radius: 2px;
  }

  .cover-meta { display: flex; flex-direction: column; gap: 10px; }
  .cover-meta-row { font-size: 11pt; }
  .cover-meta-row .label { font-weight: 600; color: #718096; }
  .cover-meta-row .value { color: var(--primary-color); font-weight: 600; }

  /* ── Table of Contents ─────────────────────── */
  .toc-page {
    page-break-after: always;
    padding: 60px 80px;
    min-height: 60vh;
  }

  .toc-heading {
    font-size: 22pt;
    font-weight: 800;
    color: var(--primary-color);
    margin-bottom: 6px;
  }
  .toc-accent { height: 3px; background: var(--secondary-color); width: 80px; border-radius: 2px; margin-bottom: 40px; }

  .toc-row {
    display: flex;
    align-items: baseline;
    gap: 14px;
    padding: 10px 0;
    border-bottom: 1px solid #F3F4F6;
  }

  .toc-num { font-size: 11pt; font-weight: 700; color: var(--secondary-color); min-width: 30px; }
  .toc-label { font-size: 11pt; color: var(--primary-color); font-weight: 500; }

  /* ── Document Body ──────────────────────────── */
  .document-body { padding: 48px 72px; }

  .section { margin-bottom: 48px; }

  .section-header h2 {
    font-size: 17pt;
    font-weight: 800;
    color: var(--primary-color);
    margin-bottom: 8px;
  }

  .section-accent {
    height: 3px;
    background: linear-gradient(90deg, var(--secondary-color) 0%, var(--secondary-light) 100%);
    border-radius: 2px;
    margin-bottom: 20px;
  }

  .section-content p { margin-bottom: 12px; font-size: 10.5pt; line-height: 1.7; }
  .section-content h3 { font-size: 12pt; font-weight: 700; color: var(--primary-color); margin: 24px 0 8px; }

  .section-content ul { padding-left: 22px; margin-bottom: 14px; }
  .section-content ul li { margin-bottom: 5px; font-size: 10.5pt; line-height: 1.65; }
  .section-content ol { padding-left: 22px; margin-bottom: 14px; }
  .section-content ol li { margin-bottom: 5px; font-size: 10.5pt; }

  strong { font-weight: 700; color: var(--primary-color); }
  em { font-style: italic; color: #718096; }

  /* ── Table Styling ──────────────────────────── */
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 16px 0;
    font-size: 9.5pt;
  }
  th {
    background-color: var(--primary-color);
    color: white;
    font-weight: 600;
    text-align: left;
    padding: 10px 12px;
    border: 1px solid var(--primary-color);
  }
  td {
    padding: 10px 12px;
    border: 1px solid #E5E7EB;
  }
  tr:nth-child(even) {
    background-color: #FAF8F5;
  }

  /* ── Signatures ────────────────────────────── */
  .sig-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 60px;
    margin-top: 36px;
  }

  .sig-block h4 { font-size: 11pt; font-weight: 700; color: var(--primary-color); margin-bottom: 28px; }

  .sig-line {
    border-bottom: 1px solid #9CA3AF;
    padding-bottom: 6px;
    margin-bottom: 18px;
    font-size: 9.5pt;
    color: #718096;
  }

  /* ── Closing ───────────────────────────────── */
  .closing-page {
    page-break-before: always;
    min-height: 70vh;
    padding: 0;
    display: flex;
    flex-direction: column;
  }

  .closing-bar-dark { background: var(--primary-color); height: 12px; }
  .closing-bar-gold { background: var(--secondary-color); height: 5px; }
  .closing-body { padding: 60px 80px; flex: 1; }

  .closing-tagline { font-size: 24pt; font-weight: 800; color: var(--primary-color); margin-bottom: 8px; }
  .closing-sub { font-size: 14pt; color: var(--secondary-color); font-weight: 600; margin-bottom: 36px; }

  .contact-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
    font-size: 11pt;
    color: #2D3748;
  }
  .contact-role { color: #9CA3AF; font-size: 9.5pt; margin-left: 6px; }
  .contact-link { color: var(--secondary-color); text-decoration: none; font-weight: 600; }

  .thankyou {
    margin-top: 60px;
    font-size: 26pt;
    font-weight: 800;
    letter-spacing: 5px;
    color: var(--primary-color);
  }

  /* ── Print ─────────────────────────────────── */
  @media print {
    .cover-bar-dark, .cover-bar-gold,
    .closing-bar-dark, .closing-bar-gold,
    .section-accent, .toc-accent {
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .section { page-break-inside: avoid; }
  }
</style>
</head>
<body>

<!-- Cover -->
<div class="cover-page">
  <div class="cover-bar-dark"></div>
  <div class="cover-bar-gold"></div>
  <div class="cover-body">
    <div class="cover-badge">Proposal</div>
    <div class="cover-title">${escapeHtml(proposal.analysis.project_title || "Project Proposal")}</div>
    <div class="cover-subtitle">${escapeHtml(proposal.analysis.industry)} &middot; ${escapeHtml(proposal.analysis.project_type)}</div>
    <div class="cover-divider"></div>
    <div class="cover-meta">
      ${clientName ? `<div class="cover-meta-row"><span class="label">Prepared for: </span><span class="value">${escapeHtml(clientName)}</span></div>` : ""}
      <div class="cover-meta-row"><span class="label">Prepared by: </span><span class="value">${escapeHtml(companyName)}${tagline ? ` — ${escapeHtml(tagline)}` : ""}</span></div>
      <div class="cover-meta-row"><span class="label">Date: </span><span class="value">${date}</span></div>
    </div>
  </div>
</div>

<!-- Table of Contents -->
<div class="toc-page">
  <div class="toc-heading">Table of Contents</div>
  <div class="toc-accent"></div>
  ${tocItems}
</div>

<!-- Sections -->
<div class="document-body">
  ${sectionsHTML}
</div>

<!-- Closing -->
<div class="closing-page">
  <div class="closing-bar-dark"></div>
  <div class="closing-bar-gold"></div>
  <div class="closing-body">
    <div class="closing-tagline">Let's Work Together</div>
    <div class="closing-sub">Contact Us</div>
    ${contactRows}
    <div class="thankyou">T H A N K&nbsp;&nbsp;Y O U .</div>
  </div>
</div>

</body>
</html>`;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function escapeHtml(text: string): string {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Strips any leftover markdown table artifacts from AI output.
 */
function sanitizeContent(text: string): string {
  if (!text) return "";
  return text
    .split("\n")
    .filter((line) => {
      const t = line.trim();
      // Remove pure separator rows: |---|---|
      if (/^\|[\s\-:]+\|$/.test(t)) return false;
      if (/^\|(\s*-+\s*\|)+\s*$/.test(t)) return false;
      if (/^[\|\-\s:]+$/.test(t) && t.includes("|")) return false;
      return true;
    })
    .join("\n");
}

function markdownToHTML(rawMd: string): string {
  const md = sanitizeContent(rawMd);

  let html = md
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Convert any remaining pipe-table rows to bullet points
  html = html.replace(/^\|(.+)\|$/gm, (_match, inner) => {
    const cells = inner.split("|").map((c: string) => c.trim()).filter(Boolean);
    if (cells.length > 0) {
      return `<li>${cells.join(" — ")}</li>`;
    }
    return "";
  });

  html = html
    // Headers
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h3>$1</h3>")
    // Bold
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    // Italic
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    // Horizontal rules
    .replace(/^---+$/gm, "")
    // Unordered lists
    .replace(/^[-*] (.+)$/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>\n?)+/g, (match) => `<ul>${match}</ul>`)
    // Numbered lists
    .replace(/^\d+\. (.+)$/gm, "<li>$1</li>")
    // Paragraphs
    .replace(/\n\n(.+)/g, "<p>$1</p>")
    .replace(/^(?!<[huptl]|<\/|$)(.+)$/gm, "<p>$1</p>")
    // Line breaks
    .replace(/\n/g, " ");

  return html;
}
