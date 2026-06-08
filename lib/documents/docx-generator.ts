import {
  Document,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  Header,
  Footer,
  PageNumber,
  NumberFormat,
  Packer,
  ShadingType,
  convertInchesToTwip,
  LineRuleType,
  TableLayoutType,
} from "docx";
import type { Proposal, AppSettings } from "../types";

// ─── Colour palette – matches the reference Canva proposal design ───────────
// Dark navy cover, warm gold accents, clean white content pages
const COVER_DARK  = "0D1B2A";   // very dark navy – cover background
const NAVY        = "1B3A4B";   // medium navy – section titles
const GOLD        = "C6A664";   // warm gold – accent bars, badges, decorative elements
const GOLD_LIGHT  = "E8D5A3";   // light gold – subtle highlights
const WHITE       = "FFFFFF";
const OFF_WHITE   = "FAF8F5";   // warm off-white – alternating table rows
const TEXT_BODY   = "2D3748";   // dark charcoal – body text
const TEXT_MUTED  = "718096";   // muted gray – hints, small labels

// ─── Strip raw markdown artifacts ────────────────────────────────────────────
// Removes any leftover | or |---| lines that might leak from AI output.
function sanitizeContent(text: string): string {
  return text
    .split("\n")
    .filter((line) => {
      const t = line.trim();
      // Remove pure separator rows like |---|---|
      if (/^\|[\s\-:]+\|$/.test(t)) return false;
      if (/^\|(\s*-+\s*\|)+\s*$/.test(t)) return false;
      // Remove lines that are ONLY dashes/pipes
      if (/^[\|\-\s:]+$/.test(t) && t.includes("|")) return false;
      return true;
    })
    .join("\n");
}

// ─── Parse bold/italic in text ───────────────────────────────────────────────

function parseBoldText(text: string): TextRun[] {
  const runs: TextRun[] = [];
  // Remove any stray pipe characters at start/end of text
  const cleaned = text.replace(/^\|\s*/, "").replace(/\s*\|$/, "");
  const parts = cleaned.split(/(\*\*[^*]+\*\*)/g);
  for (const part of parts) {
    if (part.startsWith("**") && part.endsWith("**")) {
      runs.push(new TextRun({ text: part.slice(2, -2), bold: true, size: 20, color: NAVY }));
    } else {
      runs.push(new TextRun({ text: part, size: 20, color: TEXT_BODY }));
    }
  }
  return runs;
}

// ─── Markdown → docx paragraphs ─────────────────────────────────────────────

function markdownToParagraphs(rawText: string): Paragraph[] {
  const text = sanitizeContent(rawText);
  const lines = text.split("\n");
  const paragraphs: Paragraph[] = [];

  for (const line of lines) {
    const trimmed = line.trim();

    // Skip empty lines → spacer
    if (!trimmed) {
      paragraphs.push(new Paragraph({ text: "" }));
      continue;
    }

    // Skip any remaining pipe-based table rows
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      // Convert to a bullet point instead of dropping
      const cells = trimmed.split("|").filter((c) => c.trim());
      if (cells.length > 0) {
        const joined = cells.map((c) => c.trim()).join(" — ");
        paragraphs.push(
          new Paragraph({
            bullet: { level: 0 },
            children: parseBoldText(joined),
            spacing: { after: 60 },
          })
        );
      }
      continue;
    }

    // H3
    if (trimmed.startsWith("### ")) {
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({ text: trimmed.slice(4), bold: true, size: 22, color: NAVY }),
          ],
          spacing: { before: 240, after: 100 },
        })
      );
      continue;
    }

    // H2 / subheadings
    if (trimmed.startsWith("## ")) {
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({ text: trimmed.slice(3), bold: true, size: 24, color: NAVY }),
          ],
          spacing: { before: 300, after: 140 },
        })
      );
      continue;
    }

    // ✨ callout lines → gold accent
    if (trimmed.startsWith("✨")) {
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({ text: trimmed, bold: true, size: 22, color: GOLD }),
          ],
          spacing: { before: 200, after: 80 },
        })
      );
      continue;
    }

    // Bullet points
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      paragraphs.push(
        new Paragraph({
          bullet: { level: 0 },
          children: parseBoldText(trimmed.slice(2)),
          spacing: { after: 60 },
        })
      );
      continue;
    }

    // Numbered list
    if (/^\d+\.\s/.test(trimmed)) {
      paragraphs.push(
        new Paragraph({
          numbering: { reference: "default-numbering", level: 0 },
          children: parseBoldText(trimmed.replace(/^\d+\.\s/, "")),
          spacing: { after: 60 },
        })
      );
      continue;
    }

    // Horizontal rule → gold accent bar
    if (trimmed === "---" || trimmed.startsWith("───")) {
      paragraphs.push(
        new Paragraph({
          children: [new TextRun({ text: " ", size: 4 })],
          shading: { fill: GOLD_LIGHT, type: ShadingType.CLEAR },
          spacing: { before: 100, after: 100 },
        })
      );
      continue;
    }

    // Regular paragraph
    paragraphs.push(
      new Paragraph({
        children: parseBoldText(trimmed),
        spacing: { after: 120, line: 280, lineRule: LineRuleType.AUTO },
      })
    );
  }

  return paragraphs;
}

// ─── Section header (navy title + gold accent underline) ─────────────────────

function sectionHeader(title: string): Paragraph[] {
  return [
    new Paragraph({
      children: [
        new TextRun({ text: title, bold: true, size: 32, color: NAVY }),
      ],
      spacing: { before: 400, after: 0 },
    }),
    // Gold accent underline
    new Paragraph({
      children: [new TextRun({ text: " ", size: 4 })],
      shading: { fill: GOLD, type: ShadingType.CLEAR },
      spacing: { before: 60, after: 200 },
    }),
  ];
}

// ─── Cover page ──────────────────────────────────────────────────────────────

function createCoverPage(proposal: Proposal, settings?: Partial<AppSettings>): Paragraph[] {
  const date = new Date(proposal.created_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const companyName = settings?.company_name || "Our Company";
  const tagline     = settings?.company_tagline || "";
  const clientName  = proposal.analysis.client_name || proposal.analysis.company_name || "";

  return [
    // Dark navy top bar
    new Paragraph({
      children: [new TextRun({ text: " ", size: 4 })],
      shading: { fill: COVER_DARK, type: ShadingType.CLEAR },
      spacing: { before: 0, after: 0 },
    }),
    // Gold accent stripe
    new Paragraph({
      children: [new TextRun({ text: " ", size: 4 })],
      shading: { fill: GOLD, type: ShadingType.CLEAR },
      spacing: { before: 0, after: 200 },
    }),

    // Spacer
    new Paragraph({ text: "" }),
    new Paragraph({ text: "" }),
    new Paragraph({ text: "" }),
    new Paragraph({ text: "" }),

    // "Proposal" label
    new Paragraph({
      children: [
        new TextRun({
          text: "Proposal",
          bold: true,
          size: 22,
          color: GOLD,
          characterSpacing: 160,
        }),
      ],
      alignment: AlignmentType.LEFT,
      spacing: { after: 100 },
    }),

    // Project title
    new Paragraph({
      children: [
        new TextRun({
          text: proposal.analysis.project_title || "Project Proposal",
          bold: true,
          size: 60,
          color: COVER_DARK,
        }),
      ],
      alignment: AlignmentType.LEFT,
      spacing: { before: 0, after: 200 },
    }),

    // Industry · Type
    new Paragraph({
      children: [
        new TextRun({
          text: `${proposal.analysis.industry} · ${proposal.analysis.project_type}`,
          size: 24,
          color: TEXT_MUTED,
        }),
      ],
      spacing: { after: 600 },
    }),

    // Gold divider
    new Paragraph({
      children: [new TextRun({ text: " ", size: 4 })],
      shading: { fill: GOLD, type: ShadingType.CLEAR },
      spacing: { before: 0, after: 400 },
    }),

    // Prepared for / by
    ...(clientName
      ? [
          new Paragraph({
            children: [
              new TextRun({ text: "Prepared for:  ", bold: true, size: 22, color: TEXT_MUTED }),
              new TextRun({ text: clientName, size: 22, color: COVER_DARK, bold: true }),
            ],
            spacing: { after: 100 },
          }),
        ]
      : []),
    new Paragraph({
      children: [
        new TextRun({ text: "Prepared by:  ", bold: true, size: 22, color: TEXT_MUTED }),
        new TextRun({
          text: tagline ? `${companyName} — ${tagline}` : companyName,
          size: 22,
          color: COVER_DARK,
        }),
      ],
      spacing: { after: 100 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Date:  ", bold: true, size: 22, color: TEXT_MUTED }),
        new TextRun({ text: date, size: 22, color: TEXT_BODY }),
      ],
      spacing: { after: 800 },
    }),

    // Page break
    new Paragraph({ pageBreakBefore: true }),
  ];
}

// ─── Table of Contents page ─────────────────────────────────────────────────

function createTOCPage(sections: { title: string }[]): Paragraph[] {
  const items: Paragraph[] = [
    ...sectionHeader("Table of Contents"),
    new Paragraph({ text: "" }),
  ];

  sections.forEach((sec, i) => {
    items.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${String(i + 1).padStart(2, "0")}.  `, bold: true, size: 22, color: GOLD }),
          new TextRun({ text: sec.title, size: 22, color: TEXT_BODY }),
        ],
        spacing: { after: 120 },
      })
    );
  });

  items.push(new Paragraph({ pageBreakBefore: true }));
  return items;
}

// ─── Signature blocks ───────────────────────────────────────────────────────

function createSignatureBlock(companyName: string): Paragraph[] {
  const line = (label: string) =>
    new Paragraph({
      children: [
        new TextRun({ text: `${label}:   `, bold: true, size: 20, color: TEXT_BODY }),
        new TextRun({ text: "____________________________", size: 20, color: TEXT_MUTED }),
      ],
      spacing: { after: 140 },
    });

  return [
    new Paragraph({ text: "" }),
    new Paragraph({ text: "" }),
    new Paragraph({
      children: [new TextRun({ text: `For ${companyName}:`, bold: true, size: 22, color: NAVY })],
      spacing: { after: 200 },
    }),
    line("Signed"),
    line("Name"),
    line("Title"),
    line("Date"),

    new Paragraph({ text: "" }),
    new Paragraph({ text: "" }),

    new Paragraph({
      children: [new TextRun({ text: "For the Client:", bold: true, size: 22, color: NAVY })],
      spacing: { after: 200 },
    }),
    line("Signed"),
    line("Name"),
    line("Title"),
    line("Date"),
  ];
}

// ─── Closing / Thank You page ────────────────────────────────────────────────

function createClosingPage(settings?: Partial<AppSettings>): Paragraph[] {
  const name    = settings?.company_name    || "";
  const email   = settings?.company_email   || "";
  const website = settings?.company_website || "";
  const phonePM = settings?.company_phone_pm || "";
  const phoneBA = settings?.company_phone_analyst || "";

  const rows: Paragraph[] = [
    new Paragraph({ pageBreakBefore: true }),

    // Dark top bar
    new Paragraph({
      children: [new TextRun({ text: " ", size: 4 })],
      shading: { fill: COVER_DARK, type: ShadingType.CLEAR },
      spacing: { before: 0, after: 80 },
    }),
    // Gold accent
    new Paragraph({
      children: [new TextRun({ text: " ", size: 4 })],
      shading: { fill: GOLD, type: ShadingType.CLEAR },
      spacing: { before: 0, after: 400 },
    }),

    new Paragraph({
      children: [new TextRun({ text: "Let's Work Together", bold: true, size: 40, color: NAVY })],
      alignment: AlignmentType.LEFT,
      spacing: { after: 100 },
    }),
    new Paragraph({
      children: [new TextRun({ text: "Contact Us", size: 24, color: GOLD, bold: true })],
      spacing: { after: 400 },
    }),
  ];

  if (phonePM) {
    rows.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${phonePM}`, size: 22, color: TEXT_BODY }),
          new TextRun({ text: "  — Project Manager", size: 20, color: TEXT_MUTED }),
        ],
        spacing: { after: 100 },
      })
    );
  }
  if (phoneBA) {
    rows.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${phoneBA}`, size: 22, color: TEXT_BODY }),
          new TextRun({ text: "  — Business Product Analyst", size: 20, color: TEXT_MUTED }),
        ],
        spacing: { after: 100 },
      })
    );
  }
  if (email) {
    rows.push(
      new Paragraph({
        children: [new TextRun({ text: email, size: 22, color: TEXT_BODY })],
        spacing: { after: 100 },
      })
    );
  }
  if (website) {
    rows.push(
      new Paragraph({
        children: [new TextRun({ text: website, size: 22, color: GOLD })],
        spacing: { after: 400 },
      })
    );
  }

  rows.push(
    new Paragraph({ text: "" }),
    new Paragraph({ text: "" }),
    new Paragraph({
      children: [
        new TextRun({ text: "T H A N K   Y O U .", bold: true, size: 36, color: NAVY, characterSpacing: 100 }),
      ],
      alignment: AlignmentType.LEFT,
    })
  );

  return rows;
}

// ─── Main DOCX generator ────────────────────────────────────────────────────

export async function generateDocx(proposal: Proposal, settings?: AppSettings): Promise<Buffer> {
  const companyName = settings?.company_name || "Our Company";

  const coverParagraphs  = createCoverPage(proposal, settings);
  const tocParagraphs    = createTOCPage(proposal.sections);

  const sectionParagraphs: Paragraph[] = [];

  for (const section of proposal.sections) {
    const isAgreement =
      section.type === "agreement" ||
      section.title.toLowerCase().includes("agreement");

    sectionParagraphs.push(
      ...sectionHeader(section.title),
      ...markdownToParagraphs(section.content)
    );

    if (isAgreement) {
      sectionParagraphs.push(...createSignatureBlock(companyName));
    }

    sectionParagraphs.push(new Paragraph({ text: "" }));
  }

  const closingParagraphs = createClosingPage(settings);

  const doc = new Document({
    numbering: {
      config: [
        {
          reference: "default-numbering",
          levels: [
            {
              level: 0,
              format: NumberFormat.DECIMAL,
              text: "%1.",
              alignment: AlignmentType.START,
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top:    convertInchesToTwip(1),
              right:  convertInchesToTwip(1),
              bottom: convertInchesToTwip(1),
              left:   convertInchesToTwip(1.25),
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: companyName + "  ·  ",
                    size: 18,
                    color: NAVY,
                    bold: true,
                  }),
                  new TextRun({
                    text: proposal.analysis.project_title || "Proposal",
                    size: 18,
                    color: TEXT_MUTED,
                  }),
                ],
                alignment: AlignmentType.RIGHT,
                border: {
                  bottom: { color: GOLD, size: 6, style: BorderStyle.SINGLE, space: 4 },
                },
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                children: [
                  new TextRun({ text: "Page ", size: 16, color: TEXT_MUTED }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, color: TEXT_MUTED }),
                  new TextRun({ text: " of ", size: 16, color: TEXT_MUTED }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: TEXT_MUTED }),
                ],
                alignment: AlignmentType.CENTER,
                border: {
                  top: { color: GOLD_LIGHT, size: 4, style: BorderStyle.SINGLE, space: 4 },
                },
              }),
            ],
          }),
        },
        children: [
          ...coverParagraphs,
          ...tocParagraphs,
          ...sectionParagraphs,
          ...closingParagraphs,
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return Buffer.from(buffer);
}
