import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError } from "@/lib/api-response";
import { finalizeIfExpired } from "@/lib/assessment/finalize-attempt";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("CANDIDATE");
    const { id } = await params;

    const candidate = await db.candidate.findUnique({ where: { userId: user.id } });
    if (!candidate) return apiError(404, "Candidate profile not found.");

    let attempt = await db.testAttempt.findUnique({
      where: { id },
      include: { assessment: { select: { title: true, durationMinutes: true } } },
    });
    if (!attempt || attempt.candidateId !== candidate.id) return apiError(404, "Attempt not found.");

    const finalized = await finalizeIfExpired(attempt);
    if (finalized) {
      attempt = await db.testAttempt.findUniqueOrThrow({
        where: { id },
        include: { assessment: { select: { title: true, durationMinutes: true } } },
      });
    }

    const attemptQuestions = await db.attemptQuestion.findMany({
      where: { attemptId: id },
      orderBy: { order: "asc" },
      include: {
        question: { select: { id: true, text: true, options: true, category: true, difficulty: true } },
        answer: { select: { selectedOptionId: true } },
      },
    });

    const isFinished = attempt.status === "SUBMITTED" || attempt.status === "EXPIRED";
    const [sectionScores, aiReport] = isFinished
      ? await Promise.all([
          db.sectionScore.findMany({ where: { attemptId: id } }),
          db.aIReport.findUnique({ where: { attemptId: id } }),
        ])
      : [null, null];

    return NextResponse.json({
      id: attempt.id,
      status: attempt.status,
      startedAt: attempt.startedAt,
      expiresAt: attempt.expiresAt,
      overallScore: attempt.overallScore,
      assessment: attempt.assessment,
      questions: attemptQuestions.map((aq) => ({
        attemptQuestionId: aq.id,
        questionId: aq.question.id,
        text: aq.question.text,
        options: aq.question.options,
        category: aq.question.category,
        difficulty: aq.question.difficulty,
        selectedOptionId: aq.answer?.selectedOptionId ?? null,
      })),
      sectionScores,
      aiReport,
    });
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
