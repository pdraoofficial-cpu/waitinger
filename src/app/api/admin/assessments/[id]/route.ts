import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError, zodError } from "@/lib/api-response";
import { z } from "zod";
import { writeAuditLog } from "@/lib/audit";

const updateAssessmentSchema = z.object({
  title: z.string().min(3).max(160).optional(),
  description: z.string().optional(),
  durationMinutes: z.number().int().min(5).max(300).optional(),
  isActive: z.boolean().optional(),
  isPublic: z.boolean().optional(),
});

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("ADMIN", "SUPER_ADMIN", "HR");
    const { id } = await params;
    const assessment = await db.assessment.findUnique({
      where: { id },
      include: { sections: true, role: true },
    });
    if (!assessment || assessment.companyId !== user.companyId) return apiError(404, "Assessment not found.");
    return NextResponse.json(assessment);
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("ADMIN", "SUPER_ADMIN");
    const { id } = await params;
    const parsed = updateAssessmentSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodError(parsed.error);

    const existing = await db.assessment.findUnique({ where: { id } });
    if (!existing || existing.companyId !== user.companyId) return apiError(404, "Assessment not found.");

    const updated = await db.assessment.update({ where: { id }, data: parsed.data });

    await writeAuditLog({
      actorId: user.id,
      companyId: user.companyId,
      action: "admin.assessment.update",
      entityType: "Assessment",
      entityId: id,
    });

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
