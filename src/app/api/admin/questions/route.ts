import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError, zodError } from "@/lib/api-response";
import { createQuestionSchema } from "@/lib/validation/assessment";
import { writeAuditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  try {
    const user = await requireRole("ADMIN", "SUPER_ADMIN");
    const category = req.nextUrl.searchParams.get("category") ?? undefined;
    const roleId = req.nextUrl.searchParams.get("roleId") ?? undefined;

    const questions = await db.question.findMany({
      where: {
        OR: [{ companyId: null }, { companyId: user.companyId }],
        ...(category ? { category: category as never } : {}),
        ...(roleId ? { roleId } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return NextResponse.json(questions);
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("ADMIN", "SUPER_ADMIN");
    const parsed = createQuestionSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodError(parsed.error);
    const { options, correctOptionId, ...rest } = parsed.data;

    if (!options.some((o) => o.id === correctOptionId)) {
      return apiError(400, "correctOptionId must match one of the provided option ids.");
    }

    const question = await db.question.create({
      data: {
        ...rest,
        options,
        correctOptionId,
        companyId: user.companyId,
        createdById: user.id,
      },
    });

    await writeAuditLog({
      actorId: user.id,
      companyId: user.companyId,
      action: "admin.question.create",
      entityType: "Question",
      entityId: question.id,
    });

    return NextResponse.json(question, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
