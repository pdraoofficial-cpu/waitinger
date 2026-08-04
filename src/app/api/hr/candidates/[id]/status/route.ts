import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError, zodError } from "@/lib/api-response";
import { writeAuditLog } from "@/lib/audit";

const bodySchema = z.object({
  status: z.enum(["APPLIED", "IN_ASSESSMENT", "ASSESSED", "SHORTLISTED", "ON_HOLD", "REJECTED", "HIRED"]),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("HR", "ADMIN", "SUPER_ADMIN");
    const { id } = await params;
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodError(parsed.error);

    const candidate = await db.candidate.findUnique({ where: { id } });
    if (!candidate || candidate.companyId !== user.companyId) return apiError(404, "Candidate not found.");

    const updated = await db.candidate.update({
      where: { id },
      data: { status: parsed.data.status },
    });

    await writeAuditLog({
      actorId: user.id,
      companyId: user.companyId,
      action: "hr.candidate.status_change",
      entityType: "Candidate",
      entityId: id,
      metadata: { from: candidate.status, to: parsed.data.status },
    });

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
