import { extractSkills } from "./skills";

export interface HeuristicResumeResult {
  skills: string[];
  education: { institution: string; degree: string; field: string; endYear: string }[];
  experience: { company: string; title: string; duration: string; summary: string }[];
  projects: { name: string; description: string; technologies: string[] }[];
  certificates: string[];
  languages: string[];
  achievements: string[];
  atsScore: number;
  aiSummary: string;
  strongAreas: string[];
  weakAreas: string[];
}

const SECTION_HEADERS = [
  "education",
  "experience",
  "work experience",
  "projects",
  "certifications",
  "certificates",
  "languages",
  "achievements",
  "skills",
];

const DEGREE_KEYWORDS =
  /\b(b\.?tech|m\.?tech|b\.?e\.?|m\.?e\.?|bachelor|master|phd|mba|bca|mca|b\.?sc|m\.?sc|diploma)\b/i;

function splitSections(text: string): Record<string, string[]> {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const sections: Record<string, string[]> = {};
  let current = "general";
  sections[current] = [];

  for (const line of lines) {
    const normalized = line.toLowerCase().replace(/[:\-–]+$/, "").trim();
    const matchedHeader = SECTION_HEADERS.find(
      (h) => normalized === h || normalized === h + "s"
    );
    if (matchedHeader && line.length < 40) {
      current = matchedHeader;
      sections[current] = sections[current] ?? [];
      continue;
    }
    if (line) sections[current].push(line);
  }
  return sections;
}

function bulletLines(lines: string[], max = 15): string[] {
  return lines
    .filter((l) => l.length > 2 && l.length < 200 && !/^--\s*\d+ of \d+\s*--$/.test(l))
    .slice(0, max);
}

export function parseResumeHeuristically(rawText: string, preferredRole?: string): HeuristicResumeResult {
  const sections = splitSections(rawText);
  const skills = extractSkills(rawText);

  const educationLines = (sections["education"] ?? []).filter((l) => DEGREE_KEYWORDS.test(l) || /\b(19|20)\d{2}\b/.test(l));
  const education = educationLines.slice(0, 5).map((line) => {
    const degreeMatch = line.match(DEGREE_KEYWORDS);
    const yearMatch = line.match(/\b(19|20)\d{2}\b/);
    return {
      institution: line.replace(DEGREE_KEYWORDS, "").replace(/\b(19|20)\d{2}\b/, "").trim().slice(0, 120) || "Not specified",
      degree: degreeMatch?.[0]?.toUpperCase() ?? "Not specified",
      field: "",
      endYear: yearMatch?.[0] ?? "",
    };
  });

  const experienceLines = bulletLines(sections["experience"] ?? sections["work experience"] ?? []);
  const experience = experienceLines.slice(0, 8).map((line) => ({
    company: "",
    title: "",
    duration: (line.match(/\b(19|20)\d{2}\b.*?(\b(19|20)\d{2}\b|present)/i) ?? [""])[0],
    summary: line,
  }));

  const projectLines = bulletLines(sections["projects"] ?? []);
  const projects = projectLines.slice(0, 8).map((line) => ({
    name: line.split(/[-:–]/)[0].trim().slice(0, 80),
    description: line,
    technologies: extractSkills(line),
  }));

  const certificates = bulletLines(sections["certifications"] ?? sections["certificates"] ?? [], 10);
  const languages = bulletLines(sections["languages"] ?? [], 10);
  const achievements = bulletLines(sections["achievements"] ?? [], 10);

  const wordCount = rawText.split(/\s+/).filter(Boolean).length;
  const hasEmail = /[\w.+-]+@[\w-]+\.[\w.-]+/.test(rawText);
  const hasPhone = /(\+?\d[\d\s\-()]{8,}\d)/.test(rawText);

  let atsScore = 0;
  atsScore += hasEmail ? 15 : 0;
  atsScore += hasPhone ? 10 : 0;
  atsScore += Math.min(skills.length * 3, 30);
  atsScore += education.length > 0 ? 15 : 0;
  atsScore += experience.length > 0 ? 15 : 0;
  atsScore += wordCount > 150 && wordCount < 1200 ? 15 : 5;
  atsScore = Math.min(Math.round(atsScore), 100);

  const strongAreas = skills.slice(0, 6);
  const weakAreas: string[] = [];
  if (!hasEmail) weakAreas.push("Missing contact email");
  if (education.length === 0) weakAreas.push("Education section not clearly detected");
  if (experience.length === 0) weakAreas.push("Experience section not clearly detected");
  if (skills.length < 5) weakAreas.push("Few recognizable technical/professional skills listed");

  const aiSummary =
    `Candidate resume covers ${skills.length} recognizable skill(s)` +
    (preferredRole ? ` relevant to a ${preferredRole} role` : "") +
    `, ${education.length} education entr${education.length === 1 ? "y" : "ies"}, and ` +
    `${experience.length} experience entr${experience.length === 1 ? "y" : "ies"}. ` +
    `Heuristic ATS completeness score: ${atsScore}/100.`;

  return {
    skills,
    education,
    experience,
    projects,
    certificates,
    languages,
    achievements,
    atsScore,
    aiSummary,
    strongAreas,
    weakAreas,
  };
}
