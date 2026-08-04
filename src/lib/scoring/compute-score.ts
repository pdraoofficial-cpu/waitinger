import { db } from "@/lib/db";
import type { QuestionCategory } from "@/generated/prisma/enums";

export interface ComputedSectionScore {
  sectionId: string;
  category: QuestionCategory;
  correctCount: number;
  totalCount: number;
  rawScorePercent: number;
  weightPercent: number;
  weightedScore: number;
}

export async function computeAndPersistScore(attemptId: string): Promise<{
  overallScore: number;
  sections: ComputedSectionScore[];
}> {
  const attemptQuestions = await db.attemptQuestion.findMany({
    where: { attemptId },
    include: {
      question: { select: { correctOptionId: true } },
      answer: { select: { selectedOptionId: true } },
      section: { select: { id: true, category: true, weightPercent: true } },
    },
  });

  const bySection = new Map<
    string,
    { category: QuestionCategory; weightPercent: number; correct: number; total: number }
  >();

  for (const aq of attemptQuestions) {
    const key = aq.section.id;
    const bucket = bySection.get(key) ?? {
      category: aq.section.category,
      weightPercent: aq.section.weightPercent,
      correct: 0,
      total: 0,
    };
    bucket.total += 1;
    const isCorrect =
      aq.answer?.selectedOptionId != null && aq.answer.selectedOptionId === aq.question.correctOptionId;
    if (isCorrect) bucket.correct += 1;
    bySection.set(key, bucket);
  }

  const sections: ComputedSectionScore[] = [];
  let overallScore = 0;

  for (const [sectionId, bucket] of bySection) {
    const rawScorePercent = bucket.total > 0 ? (bucket.correct / bucket.total) * 100 : 0;
    const weightedScore = (rawScorePercent * bucket.weightPercent) / 100;
    overallScore += weightedScore;

    sections.push({
      sectionId,
      category: bucket.category,
      correctCount: bucket.correct,
      totalCount: bucket.total,
      rawScorePercent: Math.round(rawScorePercent * 100) / 100,
      weightPercent: bucket.weightPercent,
      weightedScore: Math.round(weightedScore * 100) / 100,
    });
  }

  await db.$transaction([
    db.sectionScore.deleteMany({ where: { attemptId } }),
    ...sections.map((s) =>
      db.sectionScore.create({
        data: {
          attemptId,
          sectionId: s.sectionId,
          category: s.category,
          correctCount: s.correctCount,
          totalCount: s.totalCount,
          rawScorePercent: s.rawScorePercent,
          weightPercent: s.weightPercent,
          weightedScore: s.weightedScore,
        },
      })
    ),
    db.testAttempt.update({
      where: { id: attemptId },
      data: { overallScore: Math.round(overallScore * 100) / 100 },
    }),
  ]);

  // Also mark each Answer's isCorrect for review/analytics.
  await Promise.all(
    attemptQuestions
      .filter((aq) => aq.answer)
      .map((aq) =>
        db.answer.update({
          where: { attemptQuestionId: aq.id },
          data: {
            isCorrect: aq.answer!.selectedOptionId != null && aq.answer!.selectedOptionId === aq.question.correctOptionId,
          },
        })
      )
  );

  return { overallScore: Math.round(overallScore * 100) / 100, sections };
}
