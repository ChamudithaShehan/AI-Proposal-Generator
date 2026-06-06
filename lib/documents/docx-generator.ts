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
import type { Proposal, ProposalSection } from "../types";

const BRAND_COLOR = "1E3A5F"; // Deep navy
const ACCENT_COLOR = "4A90D9"; // Professional blue
const LIGHT_GRAY = "F5F7FA";
const DARK_GRAY = "374151";

// ─── Markdown-to-docx simple converter ─────────────────────────────────────

function markdownToParagraphs(text: string): Paragraph[] {
  const lines = text.split("\n");
  const paragraphs: Paragraph[] = [];
  let inTable = false;
  const tableRows: string[][] = [];

  const flushTable = () => {
    if (tableRows.length < 2) return;
    const headerCells = tableRows[0];
    const dataRows = tableRows.slice(2); // skip separator row

    const rows = [
      new TableRow({
        children: headerCells.map(
          (cell) =>
            new TableCell({
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: cell.trim(),
                      bold: true,
                      color: "FFFFFF",
                      size: 20,
                    }),
                  ],
                }),
              ],
              shading: { fill: BRAND_COLOR, type: ShadingType.CLEAR },
              margins: { top: 80, bottom: 80, left: 100, right: 100 },
            })
        ),
      }),
      ...dataRows.map(
        (row, i) =>
          new TableRow({
            children: row.map(
              (cell: string) =>
                new TableCell({
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({ text: cell.trim(), size: 19 }),
                      ],
                    }),
                  ],
                  shading: {
                    fill: i % 2 === 0 ? "FFFFFF" : LIGHT_GRAY,
                    type: ShadingType.CLEAR,
                  },
                  margins: { top: 60, bottom: 60, left: 100, right: 100 },
                })
            ),
          })
      ),
    ];

    paragraphs.push(
      new Paragraph({ text: "" }),
      new Table({
        rows,
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
      }) as unknown as Paragraph,
      new Paragraph({ text: "" })
    );

    tableRows.length = 0;
    inTable = false;
  };

  for (const line of lines) {
    const trimmed = line.trim();

    // Table detection
    if (trimmed.startsWith("|")) {
      if (!inTable) inTable = true;
      tableRows.push(trimmed.split("|").filter((c) => c !== ""));
      continue;
    } else if (inTable) {
      flushTable();
    }

    if (!trimmed) {
      paragraphs.push(new Paragraph({ text: "" }));
      continue;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      paragraphs.push(
        new Paragraph({
          text: trimmed.slice(4),
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 200, after: 100 },
        })
      );
      continue;
    }

    if (trimmed.startsWith("## ")) {
      paragraphs.push(
        new Paragraph({
          text: trimmed.slice(3),
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 300, after: 150 },
        })
      );
      continue;
    }

    // Bullet points
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      const bulletText = trimmed.slice(2);
      paragraphs.push(
        new Paragraph({
          bullet: { level: 0 },
          children: parseBoldText(bulletText),
          spacing: { after: 60 },
        })
      );
      continue;
    }

    // Numbered list
    if (/^\d+\.\s/.test(trimmed)) {
      const numText = trimmed.replace(/^\d+\.\s/, "");
      paragraphs.push(
        new Paragraph({
          numbering: { reference: "default-numbering", level: 0 },
          children: parseBoldText(numText),
          spacing: { after: 60 },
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

  if (inTable) flushTable();

  return paragraphs;
}

function parseBoldText(text: string): TextRun[] {
  const runs: TextRun[] = [];
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  for (const part of parts) {
    if (part.startsWith("**") && part.endsWith("**")) {
      runs.push(new TextRun({ text: part.slice(2, -2), bold: true, size: 20 }));
    } else {
      runs.push(new TextRun({ text: part, size: 20 }));
    }
  }
  return runs;
}

// ─── Section header paragraph ───────────────────────────────────────────────

function sectionHeader(title: string): Paragraph[] {
  return [
    new Paragraph({
      children: [
        new TextRun({
          text: title.toUpperCase(),
          bold: true,
          size: 24,
          color: "FFFFFF",
        }),
      ],
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.LEFT,
      shading: { fill: BRAND_COLOR, type: ShadingType.CLEAR },
      spacing: { before: 400, after: 200 },
      indent: { left: convertInchesToTwip(0.15), right: convertInchesToTwip(0.15) },
    }),
  ];
}

// ─── Cover page ─────────────────────────────────────────────────────────────

function createCoverPage(proposal: Proposal): Paragraph[] {
  const date = new Date(proposal.created_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return [
    // Top accent bar
    new Paragraph({
      children: [new TextRun({ text: " ", size: 4 })],
      shading: { fill: ACCENT_COLOR, type: ShadingType.CLEAR },
      spacing: { after: 600 },
    }),
    new Paragraph({ text: "" }),
    new Paragraph({ text: "" }),
    new Paragraph({ text: "" }),
    new Paragraph({ text: "" }),
    // Title
    new Paragraph({
      children: [
        new TextRun({
          text: proposal.analysis.project_title || "Business Proposal",
          bold: true,
          size: 56,
          color: BRAND_COLOR,
        }),
      ],
      alignment: AlignmentType.LEFT,
      spacing: { before: 400, after: 200 },
    }),
    // Subtitle / proposal type
    new Paragraph({
      children: [
        new TextRun({
          text: `${proposal.proposal_type.charAt(0).toUpperCase() + proposal.proposal_type.slice(1)} Proposal`,
          size: 30,
          color: ACCENT_COLOR,
          bold: true,
        }),
      ],
      alignment: AlignmentType.LEFT,
      spacing: { after: 100 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `${proposal.analysis.industry} · ${proposal.analysis.project_type}`,
          size: 22,
          color: DARK_GRAY,
        }),
      ],
      spacing: { after: 600 },
    }),
    // Divider
    new Paragraph({
      children: [new TextRun({ text: "─".repeat(60), color: ACCENT_COLOR, size: 20 })],
      spacing: { after: 400 },
    }),
    // Meta info
    new Paragraph({
      children: [
        new TextRun({ text: "Prepared for: ", bold: true, size: 22 }),
        new TextRun({
          text: proposal.analysis.client_name || proposal.analysis.company_name || "[Client Name]",
          size: 22,
          color: DARK_GRAY,
        }),
      ],
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Prepared by: ", bold: true, size: 22 }),
        new TextRun({ text: "ProposalAI System", size: 22, color: DARK_GRAY }),
      ],
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Date: ", bold: true, size: 22 }),
        new TextRun({ text: date, size: 22, color: DARK_GRAY }),
      ],
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Document Status: ", bold: true, size: 22 }),
        new TextRun({ text: "Confidential", size: 22, color: "C0392B" }),
      ],
      spacing: { after: 800 },
    }),
    // Confidentiality notice
    new Paragraph({
      children: [
        new TextRun({
          text: "CONFIDENTIALITY NOTICE: This document contains proprietary and confidential information. Any reproduction or distribution without written consent is strictly prohibited.",
          size: 16,
          italics: true,
          color: "888888",
        }),
      ],
      spacing: { after: 400 },
    }),
    // Page break
    new Paragraph({ pageBreakBefore: true }),
  ];
}

// ─── Main DOCX generator ────────────────────────────────────────────────────

export async function generateDocx(proposal: Proposal): Promise<Buffer> {
  const coverParagraphs = createCoverPage(proposal);

  const sectionParagraphs: Paragraph[] = [];

  for (const section of proposal.sections) {
    sectionParagraphs.push(
      ...sectionHeader(section.title),
      ...markdownToParagraphs(section.content),
      new Paragraph({ text: "" })
    );
  }

  // Signature section
  sectionParagraphs.push(
    ...sectionHeader("Authorization & Signatures"),
    new Paragraph({
      children: [
        new TextRun({
          text: "By signing below, both parties agree to the terms outlined in this proposal:",
          size: 20,
        }),
      ],
      spacing: { after: 400 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Client Representative:", bold: true, size: 22 }),
      ],
      spacing: { after: 800 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Signature: ________________________    Date: ______________", size: 20 }),
      ],
      spacing: { after: 200 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Name: ___________________________    Title: ______________", size: 20 }),
      ],
      spacing: { after: 400 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Service Provider:", bold: true, size: 22 }),
      ],
      spacing: { after: 800 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Signature: ________________________    Date: ______________", size: 20 }),
      ],
      spacing: { after: 200 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Name: ___________________________    Title: ______________", size: 20 }),
      ],
    })
  );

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
              top: convertInchesToTwip(1),
              right: convertInchesToTwip(1),
              bottom: convertInchesToTwip(1),
              left: convertInchesToTwip(1.25),
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: proposal.analysis.project_title + " — ",
                    size: 18,
                    color: BRAND_COLOR,
                    bold: true,
                  }),
                  new TextRun({
                    text: "CONFIDENTIAL",
                    size: 18,
                    color: "888888",
                    italics: true,
                  }),
                ],
                alignment: AlignmentType.RIGHT,
                border: {
                  bottom: {
                    color: ACCENT_COLOR,
                    size: 6,
                    style: BorderStyle.SINGLE,
                    space: 4,
                  },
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
                  new TextRun({ text: "Page ", size: 16, color: "888888" }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 16,
                    color: "888888",
                  }),
                  new TextRun({ text: " of ", size: 16, color: "888888" }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    size: 16,
                    color: "888888",
                  }),
                  new TextRun({
                    text: "    |    Generated by ProposalAI",
                    size: 16,
                    color: "AAAAAA",
                  }),
                ],
                alignment: AlignmentType.CENTER,
                border: {
                  top: {
                    color: ACCENT_COLOR,
                    size: 4,
                    style: BorderStyle.SINGLE,
                    space: 4,
                  },
                },
              }),
            ],
          }),
        },
        children: [...coverParagraphs, ...sectionParagraphs],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return Buffer.from(buffer);
}
