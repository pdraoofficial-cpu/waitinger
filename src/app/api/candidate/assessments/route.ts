import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError } from "@/lib/api-response";

export async function GET() {
  try {
    const user = await requireRole("CANDIDATE");
    const candidate = await db.candidate.findUnique({ where: { userId: user.id } });
    if (!candidate) return apiError(404, "Candidate profile not found.");

    const assessments = await db.assessment.findMany({
      where: {
        companyId: candidate.companyId,
        isActive: true,
        ...(candidate.preferredRoleId ? { roleId: candidate.preferredRoleId } : {}),
      },
      include: { role: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(assessments);
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
