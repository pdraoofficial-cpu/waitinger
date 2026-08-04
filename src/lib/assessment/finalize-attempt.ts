import { db } from "@/lib/db";
import { computeAndPersistScore } from "@/lib/scoring/compute-score";
import { generateReportForAttempt } from "@/lib/scoring/generate-report";

// If a candidate lets the timer run out without submitting, the next
// request that touches the attempt finalizes it server-side (status,
// score, and AI report) instead of leaving it stuck IN_PROGRESS forever.
export async function finalizeIfExpired(attempt: {
  id: string;
  status: string;
  expiresAt: Date | null;
}): Promise<boolean> {
  if (attempt.status !== "IN_PROGRESS") return false;
  if (!attempt.expiresAt || attempt.expiresAt >= new Date()) return false;

  await db.testAttempt.update({
    where: { id: attempt.id },
    data: { status: "EXPIRED", submittedAt: new Date() },
  });
  const { overallScore, sections } = await computeAndPersistScore(attempt.id);
  await generateReportForAttempt(attempt.id, sections, overallScore);
  return true;
}
