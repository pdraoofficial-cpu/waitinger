import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, zodError } from "@/lib/api-response";
import { getCurrentUser, requireRole, AuthError } from "@/lib/auth/current-user";
import { createRoleSchema } from "@/lib/validation/assessment";
import { writeAuditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const companySlug = req.nextUrl.searchParams.get("companySlug");

  let companyId: string | null = null;
  if (companySlug) {
    const company = await db.company.findUnique({ where: { slug: companySlug } });
    if (!company) return apiError(404, "Unknown organization.");
    companyId = company.id;
  } else {
    const user = await getCurrentUser();
    if (!user?.companyId) return apiError(400, "companySlug is required.");
    companyId = user.companyId;
  }

  const roles = await db.role.findMany({
    where: { companyId, isActive: true },
    orderBy: { title: "asc" },
    select: { id: true, title: true, department: true },
  });

  return NextResponse.json(roles);
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("ADMIN", "SUPER_ADMIN");
    const parsed = createRoleSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodError(parsed.error);

    const existing = await db.role.findUnique({
      where: { companyId_slug: { companyId: user.companyId!, slug: parsed.data.slug } },
    });
    if (existing) return apiError(409, "A role with this slug already exists.");

    const role = await db.role.create({
      data: { ...parsed.data, companyId: user.companyId! },
    });

    await writeAuditLog({
      actorId: user.id,
      companyId: user.companyId,
      action: "admin.role.create",
      entityType: "Role",
      entityId: role.id,
    });

    return NextResponse.json(role, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
