import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/current-user";
import { apiError } from "@/lib/api-response";

export async function GET() {
  const current = await getCurrentUser();
  if (!current) return apiError(401, "Not signed in.");

  const user = await db.user.findUnique({
    where: { id: current.id },
    include: { candidate: true, company: { select: { id: true, name: true, slug: true } } },
  });
  if (!user) return apiError(401, "Not signed in.");

  return NextResponse.json({
    id: user.id,
    email: user.email,
    role: user.role,
    company: user.company,
    candidate: user.candidate
      ? { id: user.candidate.id, fullName: user.candidate.fullName, status: user.candidate.status }
      : null,
  });
}
