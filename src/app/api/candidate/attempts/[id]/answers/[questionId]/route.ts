import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError, zodError } from "@/lib/api-response";
import { answerSubmitSchema } from "@/lib/validation/assessment";
import { finalizeIfExpired } from "@/lib/assessment/finalize-attempt";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  try {
    const user = await requireRole("CANDIDATE");
    const { id: attemptId, questionId } = await params;

    const parsed = answerSubmitSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodError(parsed.error);

    const candidate = await db.candidate.findUnique({ where: { userId: user.id } });
    if (!candidate) return apiError(404, "Candidate profile not found.");

    const attempt = await db.testAttempt.findUnique({ where: { id: attemptId } });
    if (!attempt || attempt.candidateId !== candidate.id) return apiError(404, "Attempt not found.");

    if (await finalizeIfExpired(attempt)) {
      return apiError(410, "This assessment has expired and was auto-submitted.");
    }
    if (attempt.status !== "IN_PROGRESS") {
      return apiError(409, "This attempt is no longer in progress.");
    }

    const attemptQuestion = await db.attemptQuestion.findUnique({
      where: { attemptId_questionId: { attemptId, questionId } },
    });
    if (!attemptQuestion) return apiError(404, "Question not part of this attempt.");

    const answer = await db.answer.upsert({
      where: { attemptQuestionId: attemptQuestion.id },
      create: {
        attemptId,
        attemptQuestionId: attemptQuestion.id,
        selectedOptionId: parsed.data.selectedOptionId,
        freeTextResponse: parsed.data.freeTextResponse,
        timeTakenSeconds: parsed.data.timeTakenSeconds,
        answeredAt: new Date(),
      },
      update: {
        selectedOptionId: parsed.data.selectedOptionId,
        freeTextResponse: parsed.data.freeTextResponse,
        timeTakenSeconds: parsed.data.timeTakenSeconds,
        answeredAt: new Date(),
      },
    });

    return NextResponse.json({ saved: true, selectedOptionId: answer.selectedOptionId });
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
