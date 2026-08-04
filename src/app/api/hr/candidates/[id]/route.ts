import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError } from "@/lib/api-response";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("HR", "ADMIN", "SUPER_ADMIN", "INTERVIEWER");
    const { id } = await params;

    const candidate = await db.candidate.findUnique({
      where: { id },
      include: {
        preferredRole: { select: { title: true } },
        resumeData: true,
        attempts: {
          orderBy: { createdAt: "desc" },
          include: {
            assessment: { select: { title: true } },
            sectionScores: true,
            aiReport: true,
          },
        },
      },
    });

    if (!candidate || candidate.companyId !== user.companyId) return apiError(404, "Candidate not found.");

    return NextResponse.json(candidate);
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
