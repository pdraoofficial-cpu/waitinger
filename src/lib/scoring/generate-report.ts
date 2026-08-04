import { db } from "@/lib/db";
import { generateExecutiveSummaryWithAI } from "@/lib/ai/report-summary";
import type { ComputedSectionScore } from "./compute-score";
import type { RecommendationVerdict, RiskLevel } from "@/generated/prisma/enums";

export function recommendationFor(overallScore: number): RecommendationVerdict {
  if (overallScore >= 80) return "STRONG_HIRE";
  if (overallScore >= 65) return "HIRE";
  if (overallScore >= 50) return "HOLD";
  return "REJECT";
}

export function riskLevelFor(overallScore: number, tabSwitchCount: number): RiskLevel {
  if (tabSwitchCount >= 5 || overallScore < 40) return "HIGH";
  if (tabSwitchCount >= 2 || overallScore < 60) return "MEDIUM";
  return "LOW";
}

function humanizeCategory(category: string): string {
  return category
    .toLowerCase()
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

function templatedSummary(params: {
  candidateName: string;
  roleTitle: string;
  overallScore: number;
  recommendation: RecommendationVerdict;
  strengths: string[];
  weaknesses: string[];
}): string {
  const { candidateName, roleTitle, overallScore, recommendation, strengths, weaknesses } = params;
  const strengthText = strengths.length ? `Strongest in ${strengths.join(", ")}.` : "";
  const weaknessText = weaknesses.length ? `Needs improvement in ${weaknesses.join(", ")}.` : "";
  const verdictText = recommendation.replaceAll("_", " ").toLowerCase();

  return (
    `${candidateName} scored ${overallScore}/100 on the ${roleTitle} assessment. ${strengthText} ${weaknessText} ` +
    `Overall recommendation: ${verdictText}.`
  ).trim();
}

export async function generateReportForAttempt(
  attemptId: string,
  sections: ComputedSectionScore[],
  overallScore: number
) {
  const attempt = await db.testAttempt.findUniqueOrThrow({
    where: { id: attemptId },
    include: {
      candidate: true,
      assessment: { include: { role: true } },
    },
  });

  const sortedByScore = [...sections].sort((a, b) => b.rawScorePercent - a.rawScorePercent);
  const strengths = sortedByScore
    .filter((s) => s.rawScorePercent >= 60)
    .slice(0, 2)
    .map((s) => humanizeCategory(s.category));
  const weaknesses = sortedByScore
    .filter((s) => s.rawScorePercent < 60)
    .slice(-2)
    .map((s) => humanizeCategory(s.category));

  const recommendation = recommendationFor(overallScore);
  const riskLevel = riskLevelFor(overallScore, attempt.tabSwitchCount);

  const aiSummary = await generateExecutiveSummaryWithAI({
    candidateName: attempt.candidate.fullName,
    roleTitle: attempt.assessment.role.title,
    overallScore,
    sectionScores: sections.map((s) => ({ category: s.category, rawScorePercent: s.rawScorePercent })),
    recommendation,
  });

  const executiveSummary =
    aiSummary ??
    templatedSummary({
      candidateName: attempt.candidate.fullName,
      roleTitle: attempt.assessment.role.title,
      overallScore,
      recommendation,
      strengths,
      weaknesses,
    });

  const report = await db.aIReport.upsert({
    where: { attemptId },
    create: {
      candidateId: attempt.candidateId,
      attemptId,
      overallScore,
      sectionBreakdown: sections as unknown as object,
      strengths,
      weaknesses,
      executiveSummary,
      recommendation,
      riskLevel,
      generatedByAI: aiSummary !== null,
    },
    update: {
      overallScore,
      sectionBreakdown: sections as unknown as object,
      strengths,
      weaknesses,
      executiveSummary,
      recommendation,
      riskLevel,
      generatedByAI: aiSummary !== null,
    },
  });

  await db.candidate.update({
    where: { id: attempt.candidateId },
    data: { status: "ASSESSED" },
  });

  return report;
}
