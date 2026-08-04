import { randomInt } from "crypto";
import { db } from "@/lib/db";
import type { QuestionCategory } from "@/generated/prisma/enums";

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface SectionConfig {
  id: string;
  category: QuestionCategory;
  questionCount: number;
  easyCount: number;
  mediumCount: number;
  hardCount: number;
}

interface SelectedQuestion {
  sectionId: string;
  questionId: string;
}

// Randomly assigns questions per section so no two candidates see the same
// set. When a section specifies an easy/medium/hard split, questions are
// drawn separately per difficulty bucket; otherwise questionCount is drawn
// from the combined pool regardless of difficulty.
export async function selectQuestionsForAssessment(
  sections: SectionConfig[],
  roleId: string,
  companyId: string
): Promise<SelectedQuestion[]> {
  const selected: SelectedQuestion[] = [];

  for (const section of sections) {
    const baseWhere = {
      category: section.category,
      isActive: true,
      OR: [{ companyId: null }, { companyId }],
      AND: [{ OR: [{ roleId: null }, { roleId }] }],
    };

    const hasDifficultySplit = section.easyCount + section.mediumCount + section.hardCount > 0;

    if (!hasDifficultySplit) {
      const pool = await db.question.findMany({ where: baseWhere, select: { id: true } });
      const picked = shuffle(pool).slice(0, section.questionCount);
      if (picked.length < section.questionCount) {
        throw new AssessmentPoolError(section.category, section.questionCount, picked.length);
      }
      selected.push(...picked.map((q) => ({ sectionId: section.id, questionId: q.id })));
      continue;
    }

    const buckets: { difficulty: "EASY" | "MEDIUM" | "HARD"; count: number }[] = [
      { difficulty: "EASY", count: section.easyCount },
      { difficulty: "MEDIUM", count: section.mediumCount },
      { difficulty: "HARD", count: section.hardCount },
    ];

    for (const bucket of buckets) {
      if (bucket.count === 0) continue;
      const pool = await db.question.findMany({
        where: { ...baseWhere, difficulty: bucket.difficulty },
        select: { id: true },
      });
      const picked = shuffle(pool).slice(0, bucket.count);
      if (picked.length < bucket.count) {
        throw new AssessmentPoolError(`${section.category}/${bucket.difficulty}`, bucket.count, picked.length);
      }
      selected.push(...picked.map((q) => ({ sectionId: section.id, questionId: q.id })));
    }
  }

  return selected;
}

export class AssessmentPoolError extends Error {
  constructor(pool: string, needed: number, available: number) {
    super(`Not enough active questions for ${pool}: need ${needed}, have ${available}.`);
  }
}
