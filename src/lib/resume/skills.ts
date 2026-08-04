// Curated keyword list for heuristic skill extraction (used when AI parsing
// is unavailable). Matched case-insensitively on word boundaries.
export const KNOWN_SKILLS = [
  "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "C", "Go", "Rust", "Ruby", "PHP", "Kotlin", "Swift",
  "React", "Next.js", "Vue", "Angular", "Node.js", "Express", "Redux", "Tailwind CSS", "HTML", "CSS", "SASS",
  "REST API", "GraphQL", "gRPC", "WebSockets", "Microservices",
  "PostgreSQL", "MySQL", "MongoDB", "Redis", "SQLite", "SQL", "NoSQL", "Prisma", "TypeORM", "Elasticsearch",
  "AWS", "Azure", "GCP", "Docker", "Kubernetes", "CI/CD", "Jenkins", "GitHub Actions", "Terraform",
  "Git", "GitHub", "GitLab", "Linux", "Bash", "Agile", "Scrum", "JIRA",
  "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "Pandas", "NumPy", "Data Analysis",
  "Figma", "Adobe XD", "Photoshop", "Illustrator", "Canva", "UI Design", "UX Research", "Wireframing", "Prototyping",
  "SEO", "SEM", "Google Ads", "Meta Ads", "Google Analytics", "GA4", "Content Marketing", "Email Marketing",
  "Excel", "Power BI", "Tableau", "Financial Modelling", "Accounting", "GST", "Income Tax", "Budgeting",
  "Sales", "CRM", "Negotiation", "Lead Generation", "Cold Calling",
  "Recruitment", "Payroll", "Employee Engagement", "Labour Law",
  "Project Management", "Risk Management", "Stakeholder Management", "Requirement Gathering",
  "OOP", "Data Structures", "Algorithms", "System Design", "Unit Testing", "Jest", "Cypress", "Playwright",
] as const;

export function extractSkills(text: string): string[] {
  const lower = text.toLowerCase();
  const found = new Set<string>();
  for (const skill of KNOWN_SKILLS) {
    const pattern = new RegExp(`(?<![a-z0-9])${skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`, "i");
    if (pattern.test(lower)) found.add(skill);
  }
  return Array.from(found);
}
