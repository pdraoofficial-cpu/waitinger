import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError } from "@/lib/api-response";

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export async function GET() {
  try {
    const user = await requireRole("HR", "ADMIN", "SUPER_ADMIN");

    const candidates = await db.candidate.findMany({
      where: { companyId: user.companyId! },
      include: {
        preferredRole: { select: { title: true } },
        attempts: { orderBy: { createdAt: "desc" }, take: 1, select: { overallScore: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const header = [
      "Full Name",
      "Email",
      "Phone",
      "Preferred Role",
      "Status",
      "Latest Attempt Status",
      "Latest Score",
      "Applied At",
    ];

    const users = await db.user.findMany({
      where: { id: { in: candidates.map((c) => c.userId) } },
      select: { id: true, email: true },
    });
    const emailByUserId = new Map(users.map((u) => [u.id, u.email]));

    const rows = candidates.map((c) => {
      const latest = c.attempts[0];
      return [
        c.fullName,
        emailByUserId.get(c.userId) ?? "",
        c.phone ?? "",
        c.preferredRole?.title ?? "",
        c.status,
        latest?.status ?? "",
        latest?.overallScore?.toString() ?? "",
        c.createdAt.toISOString(),
      ];
    });

    const csv = [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="candidates-${Date.now()}.csv"`,
      },
    });
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
