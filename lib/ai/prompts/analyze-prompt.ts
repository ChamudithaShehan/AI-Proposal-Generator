export const ANALYZE_PROMPT = `Analyze the following project description and extract structured information as a JSON object.

## Instructions
- Extract as much information as possible from the description
- If a field cannot be determined, use reasonable defaults based on context
- List any fields that are critically missing in the "missing_fields" array
- Set confidence_score between 0.0 and 1.0 based on how complete the description is
- Infer technologies based on project type and industry if not specified
- Generate a professional project_title from the description

## Required JSON Schema
Return ONLY this JSON object with no additional text or markdown:

{
  "project_type": "string (e.g., POS, ERP, CRM, Mobile App, Web Application, Inventory System, AI Solution, Academic Project, Software Quotation)",
  "project_title": "string (professional title, e.g., 'Restaurant Management & POS System')",
  "industry": "string (e.g., Restaurant, Healthcare, Retail, Education, Finance, Manufacturing)",
  "modules": ["array of specific modules/features mentioned"],
  "platform": ["array: Web, Mobile (iOS), Mobile (Android), Desktop, Cloud, Hybrid"],
  "technologies": ["array of relevant technologies based on context"],
  "estimated_users": number (integer, estimate if not stated),
  "business_goals": ["array of business objectives"],
  "functional_requirements": ["array of specific functional requirements"],
  "non_functional_requirements": ["Performance", "Security", "Scalability", etc.],
  "estimated_timeline": "string (e.g., '3–4 months', '6 months')",
  "estimated_budget": "string (e.g., '$15,000–$25,000 USD', 'Not specified')",
  "deliverables": ["array of project deliverables"],
  "client_name": "string or null",
  "company_name": "string or null",
  "missing_fields": ["list of important fields not provided, e.g., 'budget', 'deadline', 'user_count'"],
  "confidence_score": number (0.0–1.0),
  "additional_context": "string (any other relevant notes)"
}

## Few-Shot Examples

### Example 1
Input: "I need a restaurant POS system with inventory management, cashier management, reporting, and supplier tracking. 15 staff members, 3 branches."

Output:
{
  "project_type": "POS",
  "project_title": "Multi-Branch Restaurant POS & Management System",
  "industry": "Restaurant",
  "modules": ["Point of Sale", "Inventory Management", "Cashier Management", "Sales Reporting", "Supplier Tracking", "Branch Management"],
  "platform": ["Web"],
  "technologies": ["React", "Node.js", "PostgreSQL", "REST API", "Thermal Printer Integration"],
  "estimated_users": 15,
  "business_goals": ["Streamline restaurant operations", "Track inventory in real-time", "Manage multi-branch operations", "Generate accurate sales reports"],
  "functional_requirements": ["Process sales transactions", "Track inventory levels", "Manage cashier shifts", "Generate daily/monthly reports", "Track supplier orders", "Support 3 branch locations"],
  "non_functional_requirements": ["High availability (99.9% uptime)", "Fast transaction processing (<2s)", "Data backup and recovery", "Role-based access control"],
  "estimated_timeline": "3–4 months",
  "estimated_budget": "Not specified",
  "deliverables": ["Web application", "Admin dashboard", "POS terminal interface", "Reporting module", "User training", "Technical documentation"],
  "client_name": null,
  "company_name": null,
  "missing_fields": ["budget", "deployment_preference", "existing_system_integration"],
  "confidence_score": 0.82,
  "additional_context": "Multi-branch setup requires centralized data management and branch-level reporting."
}

### Example 2
Input: "Build a mobile app for hospital patient management. Doctors need to view patient records, schedule appointments, and get medication reminders."

Output:
{
  "project_type": "Mobile App",
  "project_title": "Hospital Patient Management Mobile Application",
  "industry": "Healthcare",
  "modules": ["Patient Records", "Appointment Scheduling", "Medication Reminders", "Doctor Dashboard", "Notification System"],
  "platform": ["Mobile (iOS)", "Mobile (Android)"],
  "technologies": ["React Native", "Node.js", "MongoDB", "Firebase Cloud Messaging", "HL7 FHIR (optional)"],
  "estimated_users": 50,
  "business_goals": ["Improve patient care coordination", "Reduce appointment no-shows", "Streamline medication management"],
  "functional_requirements": ["View and update patient records", "Schedule and manage appointments", "Send medication reminder notifications", "Doctor authentication and access control"],
  "non_functional_requirements": ["HIPAA compliance", "Data encryption at rest and in transit", "High availability", "Offline functionality for critical features"],
  "estimated_timeline": "4–6 months",
  "estimated_budget": "Not specified",
  "deliverables": ["iOS application", "Android application", "Backend API", "Admin panel", "Technical documentation", "User training materials"],
  "client_name": null,
  "company_name": null,
  "missing_fields": ["budget", "hospital_size", "integration_with_existing_systems", "regulatory_requirements"],
  "confidence_score": 0.75,
  "additional_context": "Healthcare application requires strict compliance with data privacy regulations."
}

## User Description to Analyze:
`;

export function buildAnalyzePrompt(
  description: string,
  additionalNotes?: string
): string {
  let prompt = ANALYZE_PROMPT + description;
  if (additionalNotes?.trim()) {
    prompt += `\n\n## Additional Notes from User:\n${additionalNotes}`;
  }
  prompt += "\n\nReturn ONLY the JSON object:";
  return prompt;
}
