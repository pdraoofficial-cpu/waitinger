import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError } from "@/lib/api-response";

export async function GET() {
  try {
    const user = await requireRole("HR", "ADMIN", "SUPER_ADMIN");
    const companyId = user.companyId!;

    const [totalCandidates, statusCounts, roleCounts, avgScoreResult] = await Promise.all([
      db.candidate.count({ where: { companyId } }),
      db.candidate.groupBy({ by: ["status"], where: { companyId }, _count: { _all: true } }),
      db.candidate.groupBy({
        by: ["preferredRoleId"],
        where: { companyId, preferredRoleId: { not: null } },
        _count: { _all: true },
      }),
      db.testAttempt.aggregate({
        where: { candidate: { companyId }, status: "SUBMITTED" },
        _avg: { overallScore: true },
      }),
    ]);

    const roleIds = roleCounts.map((r) => r.preferredRoleId).filter((id): id is string => id !== null);
    const roles = await db.role.findMany({ where: { id: { in: roleIds } }, select: { id: true, title: true } });
    const roleTitleById = new Map(roles.map((r) => [r.id, r.title]));

    return NextResponse.json({
      totalCandidates,
      statusCounts: statusCounts.map((s) => ({ status: s.status, count: s._count._all })),
      roleCounts: roleCounts.map((r) => ({
        roleTitle: roleTitleById.get(r.preferredRoleId!) ?? "Unspecified",
        count: r._count._all,
      })),
      averageScore: avgScoreResult._avg.overallScore ?? null,
    });
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
