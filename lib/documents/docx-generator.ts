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
import type { Proposal, AppSettings, StyleProfile } from "../types";
import { getStyleProfile } from "../storage/file-store";

class DocxGenerator {
  private proposal: Proposal;
  private settings?: AppSettings;
  
  // Dynamic styles derived from style profile
  private coverDark: string;
  private navy: string;
  private gold: string;
  private goldLight: string;
  private textBody = "2D3748";
  private textMuted = "718096";
  private fontFamily: string;

  constructor(proposal: Proposal, settings?: AppSettings, styleProfile?: StyleProfile | null) {
    this.proposal = proposal;
    this.settings = settings;

    // Default Canva-style parameters or learned ones
    this.coverDark = styleProfile?.primary_color?.replace("#", "") || "0D1B2A";
    this.navy = styleProfile?.primary_color?.replace("#", "") || "1B3A4B";
    this.gold = styleProfile?.secondary_color?.replace("#", "") || "C6A664";
    this.goldLight = styleProfile?.secondary_color 
      ? styleProfile.secondary_color.replace("#", "") + "40" 
      : "E8D5A3";
    this.fontFamily = styleProfile?.font_family || "Inter";
  }

  // ─── Text Run Helper with custom font ──────────────────────────────────────────
  private run(options: { text: string; bold?: boolean; size?: number; color?: string; characterSpacing?: number }): TextRun {
    return new TextRun({
      text: options.text,
      bold: options.bold,
      size: options.size,
      color: options.color,
      font: this.fontFamily,
      characterSpacing: options.characterSpacing,
    });
  }

  // ─── Strip raw markdown artifacts ────────────────────────────────────────────
  private sanitizeContent(text: string): string {
    if (!text) return "";
    return text
      .split("\n")
      .filter((line) => {
        const t = line.trim();
        if (/^\|[\s\-:]+\|$/.test(t)) return false;
        if (/^\|(\s*-+\s*\|)+\s*$/.test(t)) return false;
        if (/^[\|\-\s:]+$/.test(t) && t.includes("|")) return false;
        return true;
      })
      .join("\n");
  }

  // ─── Parse bold/italic in text ───────────────────────────────────────────────
  private parseBoldText(text: string): TextRun[] {
    const runs: TextRun[] = [];
    const cleaned = text.replace(/^\|\s*/, "").replace(/\s*\|$/, "");
    const parts = cleaned.split(/(\*\*[^*]+\*\*)/g);
    for (const part of parts) {
      if (part.startsWith("**") && part.endsWith("**")) {
        runs.push(this.run({ text: part.slice(2, -2), bold: true, size: 20, color: this.navy }));
      } else {
        runs.push(this.run({ text: part, size: 20, color: this.textBody }));
      }
    }
    return runs;
  }

  // ─── Markdown → docx paragraphs ─────────────────────────────────────────────
  private markdownToParagraphs(rawText: string): Paragraph[] {
    const text = this.sanitizeContent(rawText);
    const lines = text.split("\n");
    const paragraphs: Paragraph[] = [];

    for (const line of lines) {
      const trimmed = line.trim();

      if (!trimmed) {
        paragraphs.push(new Paragraph({ text: "" }));
        continue;
      }

      if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        const cells = trimmed.split("|").filter((c) => c.trim());
        if (cells.length > 0) {
          const joined = cells.map((c) => c.trim()).join(" — ");
          paragraphs.push(
            new Paragraph({
              bullet: { level: 0 },
              children: this.parseBoldText(joined),
              spacing: { after: 60 },
            })
          );
        }
        continue;
      }

      if (trimmed.startsWith("### ")) {
        paragraphs.push(
          new Paragraph({
            children: [
              this.run({ text: trimmed.slice(4), bold: true, size: 22, color: this.navy }),
            ],
            spacing: { before: 240, after: 100 },
          })
        );
        continue;
      }

      if (trimmed.startsWith("## ")) {
        paragraphs.push(
          new Paragraph({
            children: [
              this.run({ text: trimmed.slice(3), bold: true, size: 24, color: this.navy }),
            ],
            spacing: { before: 300, after: 140 },
          })
        );
        continue;
      }

      if (trimmed.startsWith("✨")) {
        paragraphs.push(
          new Paragraph({
            children: [
              this.run({ text: trimmed, bold: true, size: 22, color: this.gold }),
            ],
            spacing: { before: 200, after: 80 },
          })
        );
        continue;
      }

      if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        paragraphs.push(
          new Paragraph({
            bullet: { level: 0 },
            children: this.parseBoldText(trimmed.slice(2)),
            spacing: { after: 60 },
          })
        );
        continue;
      }

      if (/^\d+\.\s/.test(trimmed)) {
        paragraphs.push(
          new Paragraph({
            numbering: { reference: "default-numbering", level: 0 },
            children: this.parseBoldText(trimmed.replace(/^\d+\.\s/, "")),
            spacing: { after: 60 },
          })
        );
        continue;
      }

      if (trimmed === "---" || trimmed.startsWith("───")) {
        paragraphs.push(
          new Paragraph({
            children: [this.run({ text: " ", size: 4 })],
            shading: { fill: this.goldLight, type: ShadingType.CLEAR },
            spacing: { before: 100, after: 100 },
          })
        );
        continue;
      }

      paragraphs.push(
        new Paragraph({
          children: this.parseBoldText(trimmed),
          spacing: { after: 120, line: 280, lineRule: LineRuleType.AUTO },
        })
      );
    }

    return paragraphs;
  }

  // ─── Section header ────────────────────────────────────────────────────────
  private sectionHeader(title: string): Paragraph[] {
    return [
      new Paragraph({
        children: [
          this.run({ text: title, bold: true, size: 32, color: this.navy }),
        ],
        spacing: { before: 400, after: 0 },
      }),
      new Paragraph({
        children: [this.run({ text: " ", size: 4 })],
        shading: { fill: this.gold, type: ShadingType.CLEAR },
        spacing: { before: 60, after: 200 },
      }),
    ];
  }

  // ─── Cover page ──────────────────────────────────────────────────────────────
  private createCoverPage(): Paragraph[] {
    const date = new Date(this.proposal.created_at).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const companyName = this.settings?.company_name || "Our Company";
    const tagline     = this.settings?.company_tagline || "";
    const clientName  = this.proposal.analysis.client_name || this.proposal.analysis.company_name || "";

    return [
      new Paragraph({
        children: [this.run({ text: " ", size: 4 })],
        shading: { fill: this.coverDark, type: ShadingType.CLEAR },
        spacing: { before: 0, after: 0 },
      }),
      new Paragraph({
        children: [this.run({ text: " ", size: 4 })],
        shading: { fill: this.gold, type: ShadingType.CLEAR },
        spacing: { before: 0, after: 200 },
      }),

      new Paragraph({ text: "" }),
      new Paragraph({ text: "" }),
      new Paragraph({ text: "" }),
      new Paragraph({ text: "" }),

      new Paragraph({
        children: [
          this.run({
            text: "Proposal",
            bold: true,
            size: 22,
            color: this.gold,
            characterSpacing: 160,
          }),
        ],
        alignment: AlignmentType.LEFT,
        spacing: { after: 100 },
      }),

      new Paragraph({
        children: [
          this.run({
            text: this.proposal.analysis.project_title || "Project Proposal",
            bold: true,
            size: 60,
            color: this.coverDark,
          }),
        ],
        alignment: AlignmentType.LEFT,
        spacing: { before: 0, after: 200 },
      }),

      new Paragraph({
        children: [
          this.run({
            text: `${this.proposal.analysis.industry} · ${this.proposal.analysis.project_type}`,
            size: 24,
            color: this.textMuted,
          }),
        ],
        spacing: { after: 600 },
      }),

      new Paragraph({
        children: [this.run({ text: " ", size: 4 })],
        shading: { fill: this.gold, type: ShadingType.CLEAR },
        spacing: { before: 0, after: 400 },
      }),

      ...(clientName
        ? [
            new Paragraph({
              children: [
                this.run({ text: "Prepared for:  ", bold: true, size: 22, color: this.textMuted }),
                this.run({ text: clientName, size: 22, color: this.coverDark, bold: true }),
              ],
              spacing: { after: 100 },
            }),
          ]
        : []),

      new Paragraph({
        children: [
          this.run({ text: "Prepared by:  ", bold: true, size: 22, color: this.textMuted }),
          this.run({
            text: companyName + (tagline ? ` — ${tagline}` : ""),
            size: 22,
            color: this.coverDark,
            bold: true,
          }),
        ],
        spacing: { after: 100 },
      }),

      new Paragraph({
        children: [
          this.run({ text: "Date:  ", bold: true, size: 22, color: this.textMuted }),
          this.run({ text: date, size: 22, color: this.coverDark, bold: true }),
        ],
        spacing: { after: 100 },
      }),
    ];
  }

  // ─── Table of Contents Page ──────────────────────────────────────────────────
  private createTOCPage(): Paragraph[] {
    const list: Paragraph[] = [
      new Paragraph({
        children: [this.run({ text: "Table of Contents", bold: true, size: 28, color: this.navy })],
        spacing: { before: 200, after: 0 },
      }),
      new Paragraph({
        children: [this.run({ text: " ", size: 4 })],
        shading: { fill: this.gold, type: ShadingType.CLEAR },
        spacing: { before: 60, after: 300 },
      }),
    ];

    this.proposal.sections.forEach((sec, i) => {
      list.push(
        new Paragraph({
          children: [
            this.run({
              text: `${String(i + 1).padStart(2, "0")}.  `,
              bold: true,
              size: 22,
              color: this.gold,
            }),
            this.run({
              text: sec.title,
              bold: true,
              size: 22,
              color: this.navy,
            }),
          ],
          spacing: { after: 140 },
        })
      );
    });

    return list;
  }

  // ─── Signatures ──────────────────────────────────────────────────────────────
  private createSignatureBlock(): Array<Paragraph | Table> {
    const companyName = this.settings?.company_name || "Our Company";
    const cellBorders = {
      top: { style: BorderStyle.NONE, size: 0, color: "auto" },
      bottom: { style: BorderStyle.NONE, size: 0, color: "auto" },
      left: { style: BorderStyle.NONE, size: 0, color: "auto" },
      right: { style: BorderStyle.NONE, size: 0, color: "auto" },
    };

    const block = (title: string) => [
      new Paragraph({
        children: [this.run({ text: title, bold: true, size: 22, color: this.navy })],
        spacing: { before: 100, after: 200 },
      }),
      new Paragraph({
        children: [this.run({ text: "Signed: ___________________________", size: 20, color: this.textMuted })],
        spacing: { after: 120 },
      }),
      new Paragraph({
        children: [this.run({ text: "Name: _____________________________", size: 20, color: this.textMuted })],
        spacing: { after: 120 },
      }),
      new Paragraph({
        children: [this.run({ text: "Title: ____________________________", size: 20, color: this.textMuted })],
        spacing: { after: 120 },
      }),
      new Paragraph({
        children: [this.run({ text: "Date: _____________________________", size: 20, color: this.textMuted })],
      }),
    ];

    return [
      new Paragraph({ text: "" }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        borders: {
          top: { style: BorderStyle.NONE, size: 0, color: "auto" },
          bottom: { style: BorderStyle.NONE, size: 0, color: "auto" },
          left: { style: BorderStyle.NONE, size: 0, color: "auto" },
          right: { style: BorderStyle.NONE, size: 0, color: "auto" },
          insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "auto" },
          insideVertical: { style: BorderStyle.NONE, size: 0, color: "auto" },
        },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                borders: cellBorders,
                children: block(`For ${companyName}`),
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                borders: cellBorders,
                children: block("For the Client"),
              }),
            ],
          }),
        ],
      }),
    ];
  }

  // ─── Closing Page ────────────────────────────────────────────────────────────
  private createClosingPage(): Paragraph[] {
    const tagline = this.settings?.company_tagline || "Let's Work Together";
    const phonePM = this.settings?.company_phone_pm;
    const phoneBA = this.settings?.company_phone_analyst;
    const email   = this.settings?.company_email;
    const website = this.settings?.company_website;

    const rows: Paragraph[] = [
      new Paragraph({
        children: [this.run({ text: " ", size: 4 })],
        shading: { fill: this.coverDark, type: ShadingType.CLEAR },
        spacing: { before: 0, after: 80 },
      }),
      new Paragraph({
        children: [this.run({ text: " ", size: 4 })],
        shading: { fill: this.gold, type: ShadingType.CLEAR },
        spacing: { before: 0, after: 400 },
      }),

      new Paragraph({
        children: [this.run({ text: tagline, bold: true, size: 40, color: this.navy })],
        alignment: AlignmentType.LEFT,
        spacing: { after: 100 },
      }),
      new Paragraph({
        children: [this.run({ text: "Contact Us", size: 24, color: this.gold, bold: true })],
        spacing: { after: 400 },
      }),
    ];

    if (phonePM) {
      rows.push(
        new Paragraph({
          children: [
            this.run({ text: `${phonePM}`, size: 22, color: this.textBody }),
            this.run({ text: "  — Project Manager", size: 20, color: this.textMuted }),
          ],
          spacing: { after: 100 },
        })
      );
    }
    if (phoneBA) {
      rows.push(
        new Paragraph({
          children: [
            this.run({ text: `${phoneBA}`, size: 22, color: this.textBody }),
            this.run({ text: "  — Business Product Analyst", size: 20, color: this.textMuted }),
          ],
          spacing: { after: 100 },
        })
      );
    }
    if (email) {
      rows.push(
        new Paragraph({
          children: [this.run({ text: email, size: 22, color: this.textBody })],
          spacing: { after: 100 },
        })
      );
    }
    if (website) {
      rows.push(
        new Paragraph({
          children: [this.run({ text: website, size: 22, color: this.gold })],
          spacing: { after: 400 },
        })
      );
    }

    rows.push(
      new Paragraph({ text: "" }),
      new Paragraph({ text: "" }),
      new Paragraph({
        children: [
          this.run({ text: "T H A N K   Y O U .", bold: true, size: 36, color: this.navy, characterSpacing: 100 }),
        ],
        alignment: AlignmentType.LEFT,
      })
    );

    return rows;
  }

  // ─── Main build method ──────────────────────────────────────────────────────
  public build(): Document {
    const companyName = this.settings?.company_name || "Our Company";
    
    const coverParagraphs = this.createCoverPage();
    const tocParagraphs = this.createTOCPage();
    const sectionParagraphs: Array<Paragraph | Table> = [];

    for (const section of this.proposal.sections) {
      const isAgreement =
        section.type === "agreement" ||
        section.title.toLowerCase().includes("agreement");

      sectionParagraphs.push(
        ...this.sectionHeader(section.title),
        ...this.markdownToParagraphs(section.content)
      );

      if (isAgreement) {
        sectionParagraphs.push(...this.createSignatureBlock());
      }

      sectionParagraphs.push(new Paragraph({ text: "" }));
    }

    const closingParagraphs = this.createClosingPage();

    return new Document({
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
                    this.run({
                      text: companyName + "  ·  ",
                      size: 18,
                      color: this.navy,
                      bold: true,
                    }),
                    this.run({
                      text: this.proposal.analysis.project_title || "Proposal",
                      size: 18,
                      color: this.textMuted,
                    }),
                  ],
                  alignment: AlignmentType.RIGHT,
                  border: {
                    bottom: { color: this.gold, size: 6, style: BorderStyle.SINGLE, space: 4 },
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
                    this.run({ text: "Page ", size: 16, color: this.textMuted }),
                    new TextRun({ children: [PageNumber.CURRENT], size: 16, color: this.textMuted, font: this.fontFamily }),
                    this.run({ text: " of ", size: 16, color: this.textMuted }),
                    new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: this.textMuted, font: this.fontFamily }),
                  ],
                  alignment: AlignmentType.CENTER,
                  border: {
                    top: { color: this.goldLight.replace("40", ""), size: 4, style: BorderStyle.SINGLE, space: 4 },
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
  }
}

export async function generateDocx(proposal: Proposal, settings?: AppSettings): Promise<Buffer> {
  const styleProfile = proposal.template_id ? await getStyleProfile(proposal.template_id) : null;
  const generator = new DocxGenerator(proposal, settings, styleProfile);
  const doc = generator.build();
  const buffer = await Packer.toBuffer(doc);
  return Buffer.from(buffer);
}
