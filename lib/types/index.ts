// ============================================================
// Core Types for AI Proposal Generation System
// ============================================================

export interface ProjectAnalysis {
  project_type: string;
  project_title: string;
  industry: string;
  modules: string[];
  platform: string[];
  technologies: string[];
  estimated_users: number;
  business_goals: string[];
  functional_requirements: string[];
  non_functional_requirements: string[];
  estimated_timeline: string;
  estimated_budget: string;
  deliverables: string[];
  client_name?: string;
  company_name?: string;
  missing_fields: string[];
  confidence_score: number;
  additional_context?: string;
  locked_sections?: {
    who_we_are?: string;
    project_overview?: string;
  };
}

export interface ProposalSection {
  id: string;
  title: string;
  content: string;
  order: number;
  type:
    | "who_we_are"
    | "the_solution"
    | "investment_ownership"
    | "payment_milestones"
    | "api_usage"
    | "project_execution_flow"
    | "agreement"
    | "project_overview"
    // Legacy types kept for compatibility
    | "executive_summary"
    | "problem_statement"
    | "proposed_solution"
    | "features"
    | "technical_architecture"
    | "timeline"
    | "budget"
    | "deliverables"
    | "maintenance"
    | "conclusion"
    | "custom";
}


export type ProposalType = "business" | "technical" | "project";
export type ProposalStatus = "draft" | "generating" | "complete" | "error";

export interface Proposal {
  id: string;
  created_at: string;
  updated_at: string;
  input_description: string;
  additional_notes?: string;
  analysis: ProjectAnalysis;
  template_id: string;
  template_name: string;
  proposal_type: ProposalType;
  sections: ProposalSection[];
  status: ProposalStatus;
  followup_answers?: Record<string, string>;
  export_paths?: {
    docx?: string;
    pdf?: string;
  };
  versions?: ProposalVersion[];
}

export interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  file_path: string;
  preview_sections: string[];
  suitable_for: string[];
  icon?: string;
}

export interface FollowUpQuestion {
  id: string;
  question: string;
  field: string;
  type: "text" | "number" | "boolean" | "select";
  options?: string[];
  required: boolean;
  hint?: string;
}

export interface RuleCondition {
  field: string;
  operator:
    | "equals"
    | "not_equals"
    | "contains"
    | "not_contains"
    | "lt"
    | "gt"
    | "lte"
    | "gte"
    | "in_list"
    | "not_in_list";
  value: string | number | string[];
}

export interface RuleAction {
  type:
    | "set_template"
    | "include_section"
    | "exclude_section"
    | "add_context"
    | "set_deployment";
  payload: string;
}

export interface Rule {
  id: string;
  name: string;
  priority: number;
  conditions: RuleCondition[];
  logic: "AND" | "OR";
  actions: RuleAction[];
}

export interface TemplateRecommendation {
  template: Template;
  confidence: number;
  reason: string;
  matched_rules: string[];
}

export interface AnalyzeResponse {
  analysis: ProjectAnalysis;
  recommended_templates: TemplateRecommendation[];
  follow_up_questions: FollowUpQuestion[];
  needs_followup: boolean;
}

export interface GenerateRequest {
  analysis: ProjectAnalysis;
  template_id: string;
  proposal_type: ProposalType;
  followup_answers?: Record<string, string>;
  company_branding?: {
    company_name: string;
    logo_url?: string;
  };
}

export interface ExportRequest {
  proposal_id: string;
  format: "docx" | "pdf";
}

export interface AppSettings {
  ai_provider: "gemini" | "ollama" | "openai";
  gemini_api_key?: string;
  openai_api_key?: string;
  ollama_model?: string;
  ollama_host?: string;
  default_proposal_type: ProposalType;
  theme: "dark" | "light" | "system";

  // Company profile
  company_name?: string;
  company_logo?: string;
  company_registration?: string;
  company_tagline?: string;
  company_who_we_are?: string; // Default "Who We Are?" text used across all proposals

  // Contact details
  company_phone_pm?: string;       // Project Manager phone
  company_phone_analyst?: string;  // Business Product Analyst phone
  company_email?: string;
  company_website?: string;

  // Banking / payment details
  bank_account_name?: string;
  bank_name?: string;
  bank_branch?: string;
  bank_account_number?: string;
  bank_contact_phone?: string;
}

export interface StreamEvent {
  type: "section_start" | "section_chunk" | "section_end" | "done" | "error";
  section_id?: string;
  section_title?: string;
  chunk?: string;
  proposal_id?: string;
  error?: string;
}

export interface StyleProfile {
  id: string;
  name: string;
  description: string;
  primary_color: string;
  secondary_color: string;
  font_family: string;
  header_style: string;
  footer_style: string;
  margins: string;
  is_learned: boolean;
  rules: string[];
  created_at: string;
}

export interface KnowledgeBaseEntry {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface ProposalVersion {
  version_id: string;
  timestamp: string;
  created_by: string;
  sections: ProposalSection[];
}

