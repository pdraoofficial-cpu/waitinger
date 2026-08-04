import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/current-user";
import { apiError } from "@/lib/api-response";
import { readStoredFile, contentTypeForKey } from "@/lib/storage";

const STAFF_ROLES = ["HR", "INTERVIEWER", "ADMIN", "SUPER_ADMIN"];

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: pathSegments } = await params;
  const key = pathSegments.join("/");
  const candidateId = pathSegments[0];
  if (!candidateId) return apiError(400, "Invalid file path.");

  const user = await getCurrentUser();
  if (!user) return apiError(401, "Not signed in.");

  const candidate = await db.candidate.findUnique({ where: { id: candidateId } });
  if (!candidate) return apiError(404, "Not found.");

  const isOwner = user.role === "CANDIDATE" && candidate.userId === user.id;
  const isCompanyStaff = STAFF_ROLES.includes(user.role) && candidate.companyId === user.companyId;
  if (!isOwner && !isCompanyStaff) return apiError(403, "You do not have access to this file.");

  try {
    const buffer = await readStoredFile(key);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": contentTypeForKey(key),
        "Content-Disposition": "inline",
        "Cache-Control": "private, max-age=0, must-revalidate",
      },
    });
  } catch {
    return apiError(404, "File not found.");
  }
}
