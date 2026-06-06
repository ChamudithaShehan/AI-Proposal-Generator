import type { Rule, RuleCondition, RuleAction, ProjectAnalysis } from "../types";

// ─── Condition evaluator ─────────────────────────────────────────────────────

function evaluateCondition(
  condition: RuleCondition,
  analysis: ProjectAnalysis
): boolean {
  const raw = (analysis as unknown as Record<string, unknown>)[condition.field];
  const fieldValue = raw;

  switch (condition.operator) {
    case "equals":
      return (
        String(fieldValue).toLowerCase() ===
        String(condition.value).toLowerCase()
      );

    case "not_equals":
      return (
        String(fieldValue).toLowerCase() !==
        String(condition.value).toLowerCase()
      );

    case "contains":
      if (Array.isArray(fieldValue)) {
        return fieldValue.some(
          (v: unknown) =>
            String(v).toLowerCase().includes(String(condition.value).toLowerCase())
        );
      }
      return String(fieldValue)
        .toLowerCase()
        .includes(String(condition.value).toLowerCase());

    case "not_contains":
      if (Array.isArray(fieldValue)) {
        return !fieldValue.some(
          (v: unknown) =>
            String(v).toLowerCase().includes(String(condition.value).toLowerCase())
        );
      }
      return !String(fieldValue)
        .toLowerCase()
        .includes(String(condition.value).toLowerCase());

    case "lt":
      return Number(fieldValue) < Number(condition.value);

    case "lte":
      return Number(fieldValue) <= Number(condition.value);

    case "gt":
      return Number(fieldValue) > Number(condition.value);

    case "gte":
      return Number(fieldValue) >= Number(condition.value);

    case "in_list":
      if (!Array.isArray(condition.value)) return false;
      return condition.value
        .map((v) => String(v).toLowerCase())
        .includes(String(fieldValue).toLowerCase());

    case "not_in_list":
      if (!Array.isArray(condition.value)) return false;
      return !condition.value
        .map((v) => String(v).toLowerCase())
        .includes(String(fieldValue).toLowerCase());

    default:
      return false;
  }
}

// ─── Rule evaluator ──────────────────────────────────────────────────────────

export function evaluateRule(rule: Rule, analysis: ProjectAnalysis): boolean {
  if (!rule.conditions || rule.conditions.length === 0) return false;

  if (rule.logic === "OR") {
    return rule.conditions.some((c) => evaluateCondition(c, analysis));
  }
  // Default: AND
  return rule.conditions.every((c) => evaluateCondition(c, analysis));
}

// ─── Run all rules and collect actions ──────────────────────────────────────

export interface RuleEngineResult {
  matched_rules: string[];
  actions: RuleAction[];
  template_id?: string;
  include_sections: string[];
  exclude_sections: string[];
  extra_context: string[];
}

export function runRuleEngine(
  rules: Rule[],
  analysis: ProjectAnalysis
): RuleEngineResult {
  // Sort rules by priority (lower number = higher priority)
  const sorted = [...rules].sort((a, b) => (a.priority || 99) - (b.priority || 99));

  const result: RuleEngineResult = {
    matched_rules: [],
    actions: [],
    include_sections: [],
    exclude_sections: [],
    extra_context: [],
  };

  for (const rule of sorted) {
    if (evaluateRule(rule, analysis)) {
      result.matched_rules.push(rule.id);
      result.actions.push(...rule.actions);

      for (const action of rule.actions) {
        switch (action.type) {
          case "set_template":
            if (!result.template_id) {
              result.template_id = action.payload;
            }
            break;
          case "include_section":
            if (!result.include_sections.includes(action.payload)) {
              result.include_sections.push(action.payload);
            }
            break;
          case "exclude_section":
            if (!result.exclude_sections.includes(action.payload)) {
              result.exclude_sections.push(action.payload);
            }
            break;
          case "add_context":
            result.extra_context.push(action.payload);
            break;
        }
      }
    }
  }

  return result;
}
