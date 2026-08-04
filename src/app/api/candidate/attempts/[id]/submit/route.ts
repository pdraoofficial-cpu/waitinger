import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError } from "@/lib/api-response";
import { finalizeIfExpired } from "@/lib/assessment/finalize-attempt";
import { computeAndPersistScore } from "@/lib/scoring/compute-score";
import { generateReportForAttempt } from "@/lib/scoring/generate-report";
import { writeAuditLog } from "@/lib/audit";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("CANDIDATE");
    const { id: attemptId } = await params;

    const candidate = await db.candidate.findUnique({ where: { userId: user.id } });
    if (!candidate) return apiError(404, "Candidate profile not found.");

    const attempt = await db.testAttempt.findUnique({ where: { id: attemptId } });
    if (!attempt || attempt.candidateId !== candidate.id) return apiError(404, "Attempt not found.");

    if (await finalizeIfExpired(attempt)) {
      return NextResponse.json({ message: "Assessment had already expired and was auto-submitted." });
    }
    if (attempt.status !== "IN_PROGRESS") {
      return apiError(409, "This attempt has already been submitted.");
    }

    await db.testAttempt.update({
      where: { id: attemptId },
      data: { status: "SUBMITTED", submittedAt: new Date() },
    });

    const { overallScore, sections } = await computeAndPersistScore(attemptId);
    const report = await generateReportForAttempt(attemptId, sections, overallScore);

    await writeAuditLog({
      actorId: user.id,
      companyId: user.companyId,
      action: "candidate.attempt.submit",
      entityType: "TestAttempt",
      entityId: attemptId,
      metadata: { overallScore },
    });

    return NextResponse.json({ overallScore, recommendation: report.recommendation });
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
