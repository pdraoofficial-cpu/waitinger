import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError, zodError } from "@/lib/api-response";
import { candidateProfileSchema } from "@/lib/validation/candidate";

export async function GET() {
  try {
    const user = await requireRole("CANDIDATE");
    const candidate = await db.candidate.findUnique({
      where: { userId: user.id },
      include: { resumeData: true, preferredRole: true },
    });
    if (!candidate) return apiError(404, "Candidate profile not found.");
    return NextResponse.json(candidate);
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireRole("CANDIDATE");
    const parsed = candidateProfileSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodError(parsed.error);

    const candidate = await db.candidate.findUnique({ where: { userId: user.id } });
    if (!candidate) return apiError(404, "Candidate profile not found.");

    const updated = await db.candidate.update({
      where: { id: candidate.id },
      data: parsed.data,
    });

    if (updated.status === "APPLIED" && updated.declarationAccepted && updated.consentAccepted) {
      await db.candidate.update({ where: { id: candidate.id }, data: { status: "IN_ASSESSMENT" } });
    }

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
