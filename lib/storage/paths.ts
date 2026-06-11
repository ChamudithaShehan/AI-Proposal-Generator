import path from "path";

// Root data directory — file-based storage
export const DATA_ROOT = path.join(process.cwd(), "data");

export const PATHS = {
  templates: path.join(DATA_ROOT, "templates"),
  rules: path.join(DATA_ROOT, "rules"),
  generated: path.join(DATA_ROOT, "generated"),
  prompts: path.join(DATA_ROOT, "prompts"),
  exports: path.join(DATA_ROOT, "exports"),
  settings: path.join(DATA_ROOT, "settings.json"),
  templateRules: path.join(DATA_ROOT, "rules", "template-rules.json"),
  sectionRules: path.join(DATA_ROOT, "rules", "section-rules.json"),
  fewShotExamples: path.join(DATA_ROOT, "prompts", "few-shot-examples.json"),
  styles: path.join(DATA_ROOT, "styles"),
  kb: path.join(DATA_ROOT, "kb"),
  assets: path.join(DATA_ROOT, "assets"),
} as const;
