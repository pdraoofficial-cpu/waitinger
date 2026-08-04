import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError, zodError } from "@/lib/api-response";
import { updateQuestionSchema } from "@/lib/validation/assessment";
import { writeAuditLog } from "@/lib/audit";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("ADMIN", "SUPER_ADMIN");
    const { id } = await params;
    const parsed = updateQuestionSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodError(parsed.error);

    const existing = await db.question.findUnique({ where: { id } });
    if (!existing) return apiError(404, "Question not found.");
    if (existing.companyId && existing.companyId !== user.companyId) {
      return apiError(403, "You do not have access to this question.");
    }

    const updated = await db.question.update({ where: { id }, data: parsed.data });

    await writeAuditLog({
      actorId: user.id,
      companyId: user.companyId,
      action: "admin.question.update",
      entityType: "Question",
      entityId: id,
    });

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("ADMIN", "SUPER_ADMIN");
    const { id } = await params;

    const existing = await db.question.findUnique({ where: { id } });
    if (!existing) return apiError(404, "Question not found.");
    if (existing.companyId && existing.companyId !== user.companyId) {
      return apiError(403, "You do not have access to this question.");
    }

    // Soft delete — questions may be referenced by past attempts.
    await db.question.update({ where: { id }, data: { isActive: false } });

    await writeAuditLog({
      actorId: user.id,
      companyId: user.companyId,
      action: "admin.question.deactivate",
      entityType: "Question",
      entityId: id,
    });

    return NextResponse.json({ message: "Question deactivated." });
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
