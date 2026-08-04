import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const user = await requireRole("HR", "ADMIN", "SUPER_ADMIN", "INTERVIEWER");
    const status = req.nextUrl.searchParams.get("status") ?? undefined;
    const roleId = req.nextUrl.searchParams.get("roleId") ?? undefined;

    const candidates = await db.candidate.findMany({
      where: {
        companyId: user.companyId!,
        ...(status ? { status: status as never } : {}),
        ...(roleId ? { preferredRoleId: roleId } : {}),
      },
      include: {
        preferredRole: { select: { title: true } },
        resumeData: { select: { atsScore: true } },
        attempts: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { id: true, status: true, overallScore: true, submittedAt: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(candidates);
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
