import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError, zodError } from "@/lib/api-response";
import { createAssessmentSchema } from "@/lib/validation/assessment";
import { writeAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    const user = await requireRole("ADMIN", "SUPER_ADMIN", "HR");
    const assessments = await db.assessment.findMany({
      where: { companyId: user.companyId! },
      include: { role: true, sections: true, _count: { select: { attempts: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(assessments);
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("ADMIN", "SUPER_ADMIN");
    const parsed = createAssessmentSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodError(parsed.error);
    const { sections, roleId, ...rest } = parsed.data;

    const role = await db.role.findUnique({ where: { id: roleId } });
    if (!role || role.companyId !== user.companyId) return apiError(404, "Role not found.");

    const totalWeight = sections.reduce((sum, s) => sum + s.weightPercent, 0);
    if (totalWeight > 100) {
      return apiError(400, `Section weights sum to ${totalWeight}%, which exceeds 100%.`);
    }

    const assessment = await db.assessment.create({
      data: {
        ...rest,
        roleId,
        companyId: user.companyId!,
        createdById: user.id,
        sections: { create: sections },
      },
      include: { sections: true, role: true },
    });

    await writeAuditLog({
      actorId: user.id,
      companyId: user.companyId,
      action: "admin.assessment.create",
      entityType: "Assessment",
      entityId: assessment.id,
    });

    return NextResponse.json(assessment, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
