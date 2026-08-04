import { db } from "@/lib/db";
import { extractResumeText } from "./extract-text";
import { parseResumeHeuristically } from "./heuristic-parser";
import { analyzeResumeWithAI } from "@/lib/ai/resume-analysis";

interface ParseAndSaveInput {
  candidateId: string;
  buffer: Buffer;
  contentType: string;
  fileUrl: string;
  preferredRole?: string;
}

export async function parseAndSaveResume(input: ParseAndSaveInput) {
  const rawText = await extractResumeText(input.buffer, input.contentType);

  if (!rawText) {
    return db.resumeData.upsert({
      where: { candidateId: input.candidateId },
      create: {
        candidateId: input.candidateId,
        fileUrl: input.fileUrl,
        rawText: null,
        skills: [],
        languages: [],
        parsedByAI: false,
      },
      update: { fileUrl: input.fileUrl },
    });
  }

  const aiResult = await analyzeResumeWithAI(rawText, input.preferredRole);
  const parsed = aiResult ?? parseResumeHeuristically(rawText, input.preferredRole);

  return db.resumeData.upsert({
    where: { candidateId: input.candidateId },
    create: {
      candidateId: input.candidateId,
      fileUrl: input.fileUrl,
      rawText: rawText.slice(0, 50000),
      skills: parsed.skills,
      education: parsed.education,
      experience: parsed.experience,
      projects: parsed.projects,
      certificates: parsed.certificates,
      languages: parsed.languages,
      achievements: parsed.achievements,
      atsScore: parsed.atsScore,
      aiSummary: parsed.aiSummary,
      strongAreas: parsed.strongAreas,
      weakAreas: parsed.weakAreas,
      parsedByAI: aiResult !== null,
    },
    update: {
      fileUrl: input.fileUrl,
      rawText: rawText.slice(0, 50000),
      skills: parsed.skills,
      education: parsed.education,
      experience: parsed.experience,
      projects: parsed.projects,
      certificates: parsed.certificates,
      languages: parsed.languages,
      achievements: parsed.achievements,
      atsScore: parsed.atsScore,
      aiSummary: parsed.aiSummary,
      strongAreas: parsed.strongAreas,
      weakAreas: parsed.weakAreas,
      parsedByAI: aiResult !== null,
    },
  });
}
