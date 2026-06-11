import fs from "fs/promises";
import path from "path";
import { PATHS } from "./paths";
import type { Proposal, AppSettings, Template, StyleProfile } from "../types";

// ─── Ensure directory structure exists ────────────────────────────────────────

export async function ensureDataDirectories(): Promise<void> {
  const dirs = [
    PATHS.templates,
    PATHS.rules,
    PATHS.generated,
    PATHS.prompts,
    PATHS.exports,
    PATHS.styles,
    PATHS.kb,
    PATHS.assets,
  ];
  await Promise.all(dirs.map((d) => fs.mkdir(d, { recursive: true })));
}

// ─── Proposals ─────────────────────────────────────────────────────────────────

export async function saveProposal(proposal: Proposal): Promise<void> {
  await ensureDataDirectories();
  const filePath = path.join(PATHS.generated, `${proposal.id}.json`);
  await fs.writeFile(filePath, JSON.stringify(proposal, null, 2), "utf-8");
}

export async function getProposal(id: string): Promise<Proposal | null> {
  try {
    const filePath = path.join(PATHS.generated, `${id}.json`);
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as Proposal;
  } catch {
    return null;
  }
}

export async function listProposals(): Promise<Proposal[]> {
  await ensureDataDirectories();
  try {
    const files = await fs.readdir(PATHS.generated);
    const jsonFiles = files.filter((f) => f.endsWith(".json"));
    const proposals = await Promise.all(
      jsonFiles.map(async (file) => {
        const raw = await fs.readFile(
          path.join(PATHS.generated, file),
          "utf-8"
        );
        return JSON.parse(raw) as Proposal;
      })
    );
    return proposals.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  } catch {
    return [];
  }
}

export async function deleteProposal(id: string): Promise<boolean> {
  try {
    const filePath = path.join(PATHS.generated, `${id}.json`);
    await fs.unlink(filePath);
    return true;
  } catch {
    return false;
  }
}

// ─── Templates ─────────────────────────────────────────────────────────────────

export async function listTemplates(): Promise<Template[]> {
  await ensureDataDirectories();
  try {
    // Load from the combined index file
    const indexPath = path.join(PATHS.templates, "templates-index.json");
    const raw = await fs.readFile(indexPath, "utf-8");
    return JSON.parse(raw) as Template[];
  } catch {
    return [];
  }
}

export async function getTemplate(id: string): Promise<Template | null> {
  const templates = await listTemplates();
  return templates.find((t) => t.id === id) || null;
}

// ─── Rules ─────────────────────────────────────────────────────────────────────

export async function loadRules<T>(rulePath: string): Promise<T[]> {
  try {
    const raw = await fs.readFile(rulePath, "utf-8");
    return JSON.parse(raw) as T[];
  } catch {
    return [];
  }
}

// ─── Settings ──────────────────────────────────────────────────────────────────

export async function loadSettings(): Promise<AppSettings> {
  const defaults: AppSettings = {
    ai_provider: "gemini",
    ollama_model: "llama3",
    ollama_host: "http://localhost:11434",
    default_proposal_type: "business",
    theme: "dark",
  };
  try {
    const raw = await fs.readFile(PATHS.settings, "utf-8");
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await ensureDataDirectories();
  await fs.writeFile(PATHS.settings, JSON.stringify(settings, null, 2), "utf-8");
}

// ─── Exports ───────────────────────────────────────────────────────────────────

export async function saveExport(
  proposalId: string,
  format: "docx" | "pdf",
  buffer: Buffer
): Promise<string> {
  await ensureDataDirectories();
  const ext = format === "docx" ? ".docx" : ".pdf";
  const fileName = `${proposalId}_${Date.now()}${ext}`;
  const filePath = path.join(PATHS.exports, fileName);
  await fs.writeFile(filePath, buffer);
  return filePath;
}

export async function readExport(filePath: string): Promise<Buffer> {
  return fs.readFile(filePath);
}

// ─── Style Profiles ───────────────────────────────────────────────────────────

export async function saveStyleProfile(profile: StyleProfile): Promise<void> {
  await ensureDataDirectories();
  const filePath = path.join(PATHS.styles, `${profile.id}.json`);
  await fs.writeFile(filePath, JSON.stringify(profile, null, 2), "utf-8");
}

export async function getStyleProfile(id: string): Promise<StyleProfile | null> {
  try {
    const filePath = path.join(PATHS.styles, `${id}.json`);
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as StyleProfile;
  } catch {
    return null;
  }
}

export async function listStyleProfiles(): Promise<StyleProfile[]> {
  await ensureDataDirectories();
  try {
    const files = await fs.readdir(PATHS.styles);
    const jsonFiles = files.filter((f) => f.endsWith(".json"));
    const profiles = await Promise.all(
      jsonFiles.map(async (file) => {
        const raw = await fs.readFile(path.join(PATHS.styles, file), "utf-8");
        return JSON.parse(raw) as StyleProfile;
      })
    );
    return profiles.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  } catch {
    return [];
  }
}

// ─── Templates Write ───────────────────────────────────────────────────────────

export async function saveTemplate(template: Template): Promise<void> {
  await ensureDataDirectories();
  const templates = await listTemplates();
  const index = templates.findIndex((t) => t.id === template.id);
  if (index !== -1) {
    templates[index] = template;
  } else {
    templates.push(template);
  }
  const indexPath = path.join(PATHS.templates, "templates-index.json");
  await fs.writeFile(indexPath, JSON.stringify(templates, null, 2), "utf-8");
}
