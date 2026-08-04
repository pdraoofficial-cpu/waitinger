import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError, zodError } from "@/lib/api-response";
import { z } from "zod";
import { selectQuestionsForAssessment, AssessmentPoolError } from "@/lib/assessment/select-questions";

const startAttemptSchema = z.object({ assessmentId: z.string().min(1) });

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("CANDIDATE");
    const parsed = startAttemptSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodError(parsed.error);

    const candidate = await db.candidate.findUnique({ where: { userId: user.id } });
    if (!candidate) return apiError(404, "Candidate profile not found.");
    if (!candidate.declarationAccepted || !candidate.consentAccepted) {
      return apiError(403, "Please complete your profile declaration and consent before starting an assessment.");
    }

    const assessment = await db.assessment.findUnique({
      where: { id: parsed.data.assessmentId },
      include: { sections: true },
    });
    if (!assessment || !assessment.isActive || assessment.companyId !== candidate.companyId) {
      return apiError(404, "Assessment not found.");
    }

    const existing = await db.testAttempt.findFirst({
      where: { candidateId: candidate.id, assessmentId: assessment.id, status: "IN_PROGRESS" },
    });
    if (existing) return NextResponse.json({ id: existing.id }, { status: 200 });

    const selections = await selectQuestionsForAssessment(
      assessment.sections,
      assessment.roleId,
      assessment.companyId
    );

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + assessment.durationMinutes * 60 * 1000);

    const attempt = await db.testAttempt.create({
      data: {
        candidateId: candidate.id,
        assessmentId: assessment.id,
        status: "IN_PROGRESS",
        startedAt,
        expiresAt,
        attemptQuestions: {
          create: selections.map((s, index) => ({
            sectionId: s.sectionId,
            questionId: s.questionId,
            order: index,
          })),
        },
      },
    });

    await db.candidate.update({ where: { id: candidate.id }, data: { status: "IN_ASSESSMENT" } });

    return NextResponse.json({ id: attempt.id }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    if (error instanceof AssessmentPoolError) return apiError(422, error.message);
    throw error;
  }
}
