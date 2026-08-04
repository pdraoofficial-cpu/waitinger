import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth/current-user";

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
