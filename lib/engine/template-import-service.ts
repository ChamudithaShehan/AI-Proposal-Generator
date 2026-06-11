import { getAIClient } from "../ai/ai-client-factory";
import { saveTemplate, saveStyleProfile } from "../storage/file-store";
import { PATHS } from "../storage/paths";
import type { Template, StyleProfile } from "../types";
import { AppError } from "../utils/errors";
import { logger } from "../utils/logger";
import { v4 as uuidv4 } from "uuid";
import fs from "fs/promises";
import path from "path";

export interface ImportedTemplateDetails {
  style_profile: Omit<StyleProfile, "id" | "created_at">;
  detected_sections: {
    title: string;
    description: string;
    type: string;
    key_phrases: string[];
  }[];
  template_metadata: {
    name: string;
    description: string;
    category: string;
    tags: string[];
    suitable_for: string[];
  };
}

export async function importTemplateFromText(
  documentText: string,
  originalFilename: string
): Promise<{ template: Template; styleProfile: StyleProfile }> {
  try {
    const aiClient = await getAIClient();
    
    const prompt = `
You are an expert Document Analysis and Design AI.
Analyze the following raw text extracted from a company's proposal document.
Your task is to:
1. Understand the visual styling mentioned or implied (e.g., color schemes, fonts, header/footer content).
2. Detect the structural sections of the proposal (e.g., executive summary, solution architecture, financial cost).
3. Identify formatting guidelines or business rules used in the proposal (e.g., "always include payment terms of 50% upfront", "pricing must be broken down by milestone").

Raw Extracted Text:
"""
${documentText}
"""

Return a valid JSON object matching the following structure:
{
  "style_profile": {
    "name": "e.g., Modern Enterprise, Sleek Tech, Creative Agency",
    "primary_color": "Hex color code (e.g., #0A1628) or default styling inferred from the company theme",
    "secondary_color": "Hex color code (e.g., #D4AF37)",
    "font_family": "e.g., Arial, Georgia, Inter, Calibri",
    "header_style": "e.g., Left-aligned, company logo on right, dark accent line",
    "footer_style": "e.g., Page X of Y, Confidentiality notice",
    "margins": "e.g., Normal (1 inch), Compact (0.75 inch)",
    "rules": [
      "Rule 1 extracted from document style or content",
      "Rule 2 extracted..."
    ]
  },
  "detected_sections": [
    {
      "title": "Title of the section (e.g. Executive Summary)",
      "description": "What this section is about and what kind of details it contains in the template",
      "type": "Select closest fit from: 'who_we_are', 'the_solution', 'investment_ownership', 'payment_milestones', 'api_usage', 'project_execution_flow', 'agreement', 'project_overview', or 'custom'",
      "key_phrases": ["important keywords or phrases often found in this section"]
    }
  ],
  "template_metadata": {
    "name": "Suggest a name for this template",
    "description": "Suggest a description for this template",
    "category": "e.g., Software Development, Consulting, Marketing, General",
    "tags": ["tag1", "tag2", "tag3"],
    "suitable_for": ["Industry 1", "Industry 2"]
  }
}

CRITICAL: Return ONLY valid raw JSON. No explanation, no markdown wrap.
`;

    logger.info("Sending template text to LLM for design and structure learning...");
    const analysis = await aiClient.generateJSON<ImportedTemplateDetails>(prompt);
    
    if (!analysis.template_metadata || !analysis.style_profile || !analysis.detected_sections) {
      throw new AppError("Failed to extract structural template metadata from document.", 422, "EXTRACTION_FAILED");
    }

    const templateId = `tpl_${uuidv4().replace(/-/g, "").slice(0, 12)}`;
    const styleProfileId = templateId;
    
    // Save the text file for template reference
    const relativeTextPath = path.join(PATHS.templates, `${templateId}_text.txt`);
    await fs.writeFile(relativeTextPath, documentText, "utf-8");

    const template: Template = {
      id: templateId,
      name: analysis.template_metadata.name || originalFilename.replace(/\.[^/.]+$/, ""),
      description: analysis.template_metadata.description || "Custom imported template",
      category: analysis.template_metadata.category || "General",
      tags: analysis.template_metadata.tags || [],
      file_path: relativeTextPath,
      preview_sections: analysis.detected_sections.map(s => s.title),
      suitable_for: analysis.template_metadata.suitable_for || ["General"],
      icon: "📋"
    };

    const styleProfile: StyleProfile = {
      id: styleProfileId,
      name: analysis.style_profile.name || `${template.name} Style Profile`,
      description: `Automatically learned from ${originalFilename}`,
      primary_color: analysis.style_profile.primary_color || "#0A1628",
      secondary_color: analysis.style_profile.secondary_color || "#D4AF37",
      font_family: analysis.style_profile.font_family || "Inter",
      header_style: analysis.style_profile.header_style || "Simple Header",
      footer_style: analysis.style_profile.footer_style || "Simple Footer",
      margins: analysis.style_profile.margins || "Normal",
      is_learned: true,
      rules: analysis.style_profile.rules || [],
      created_at: new Date().toISOString()
    };

    // Store in filesystem
    await saveTemplate(template);
    await saveStyleProfile(styleProfile);

    // Save template custom section descriptions/rules if we want
    const sectionsRulesPath = path.join(PATHS.rules, `template-${templateId}-sections.json`);
    await fs.writeFile(sectionsRulesPath, JSON.stringify(analysis.detected_sections, null, 2), "utf-8");

    logger.info(`Successfully imported template ${template.name} with Style Profile ${styleProfile.name}`);

    return { template, styleProfile };
  } catch (error) {
    logger.error("Template import service failed", error);
    if (error instanceof AppError) throw error;
    throw new AppError(
      `Failed to import template: ${error instanceof Error ? error.message : "Unknown error"}`,
      500,
      "IMPORT_FAILED"
    );
  }
}
