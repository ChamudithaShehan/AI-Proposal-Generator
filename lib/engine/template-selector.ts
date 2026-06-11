import { runRuleEngine } from "./rule-engine";
import { loadRules, listTemplates } from "../storage/file-store";
import { PATHS } from "../storage/paths";
import type { Rule, ProjectAnalysis, TemplateRecommendation, Template } from "../types";

// Keyword-based scoring for template matching
const TEMPLATE_KEYWORDS: Record<string, string[]> = {
  erp_proposal: [
    "erp", "enterprise resource", "hr", "payroll", "accounting", "procurement",
    "supply chain", "manufacturing", "asset management", "enterprise"
  ],
  pos_proposal: [
    "pos", "point of sale", "cashier", "retail", "restaurant", "cafe",
    "shop", "store", "checkout", "receipt", "transaction", "payment terminal"
  ],
  mobile_app_proposal: [
    "mobile", "ios", "android", "app store", "react native", "flutter",
    "smartphone", "tablet", "native app", "mobile application"
  ],
  web_app_proposal: [
    "web", "website", "portal", "dashboard", "browser", "saas",
    "web application", "online platform", "cloud app", "progressive web"
  ],
  inventory_proposal: [
    "inventory", "warehouse", "stock", "barcode", "sku", "logistics",
    "supply", "goods", "shipment", "tracking", "stock management"
  ],
  crm_proposal: [
    "crm", "customer relationship", "sales pipeline", "lead management",
    "contact management", "customer service", "support ticket", "client management"
  ],
  ai_solution_proposal: [
    "ai", "artificial intelligence", "machine learning", "ml", "deep learning",
    "nlp", "chatbot", "prediction", "automation", "neural network", "computer vision"
  ],
  academic_proposal: [
    "academic", "university", "school", "student", "course", "thesis",
    "research", "education", "learning management", "lms", "e-learning"
  ],
  software_quotation: [
    "quotation", "quote", "estimate", "pricing", "proposal budget",
    "cost estimate", "service quote", "software cost"
  ],
};

function scoreTemplate(
  template: Template,
  analysis: ProjectAnalysis
): number {
  let keywords = TEMPLATE_KEYWORDS[template.id] || [];
  if (keywords.length === 0) {
    // Dynamically derive keywords for imported templates
    keywords = [
      ...template.tags,
      ...template.suitable_for,
      ...template.name.split(/\s+/),
      ...template.category.split(/\s+/),
    ].map(k => k.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim()).filter(Boolean);
  }

  const text = [
    analysis.project_type,
    analysis.industry,
    ...analysis.modules,
    analysis.project_title,
    ...(analysis.functional_requirements || []),
  ]
    .join(" ")
    .toLowerCase();

  let score = 0;
  for (const kw of keywords) {
    if (text.includes(kw.toLowerCase())) {
      score += kw.split(" ").length; // multi-word keywords score higher
    }
  }
  return score;
}

export async function selectTemplate(
  analysis: ProjectAnalysis
): Promise<{
  recommended_templates: TemplateRecommendation[];
  rule_result: ReturnType<typeof runRuleEngine>;
}> {
  // 1. Run rule engine
  const rules = await loadRules<Rule>(PATHS.templateRules);
  const ruleResult = runRuleEngine(rules, analysis);

  // 2. Load all templates
  const allTemplates = await listTemplates();

  // 3. Score templates by keyword matching
  const scored = allTemplates.map((template) => ({
    template,
    keywordScore: scoreTemplate(template, analysis),
    isRuleSelected: template.id === ruleResult.template_id,
  }));

  // 4. Rank templates
  const ranked = scored
    .sort((a, b) => {
      if (a.isRuleSelected && !b.isRuleSelected) return -1;
      if (!a.isRuleSelected && b.isRuleSelected) return 1;
      return b.keywordScore - a.keywordScore;
    })
    .slice(0, 3);

  const totalScore =
    ranked.reduce((s, r) => s + r.keywordScore, 0) || 1;

  const recommendations: TemplateRecommendation[] = ranked.map((r) => ({
    template: r.template,
    confidence: r.isRuleSelected
      ? 0.95
      : Math.min(0.9, r.keywordScore / totalScore),
    reason: r.isRuleSelected
      ? `Best match based on project type rules: ${ruleResult.matched_rules.join(", ")}`
      : `Keyword match score: ${r.keywordScore} — matches project context`,
    matched_rules: r.isRuleSelected ? ruleResult.matched_rules : [],
  }));

  return { recommended_templates: recommendations, rule_result: ruleResult };
}
