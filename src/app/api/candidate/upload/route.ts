import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, AuthError } from "@/lib/auth/current-user";
import { apiError } from "@/lib/api-response";
import {
  ALLOWED_CONTENT_TYPES,
  MAX_UPLOAD_BYTES,
  UPLOAD_KINDS,
  type UploadKind,
} from "@/lib/validation/candidate";
import { saveUploadedFile } from "@/lib/storage";
import { parseAndSaveResume } from "@/lib/resume/parse-and-save";
import { writeAuditLog } from "@/lib/audit";

const CANDIDATE_FIELD: Record<UploadKind, "resumeUrl" | "photoUrl" | "govIdUrl"> = {
  resume: "resumeUrl",
  photo: "photoUrl",
  "gov-id": "govIdUrl",
};

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("CANDIDATE");

    const formData = await req.formData().catch(() => null);
    if (!formData) return apiError(400, "Expected multipart/form-data.");

    const kind = formData.get("type");
    const file = formData.get("file");

    if (typeof kind !== "string" || !UPLOAD_KINDS.includes(kind as UploadKind)) {
      return apiError(400, `"type" must be one of: ${UPLOAD_KINDS.join(", ")}`);
    }
    if (!(file instanceof File)) return apiError(400, "Missing file.");
    if (file.size === 0) return apiError(400, "Uploaded file is empty.");
    if (file.size > MAX_UPLOAD_BYTES) return apiError(413, "File exceeds the 10MB limit.");

    const uploadKind = kind as UploadKind;
    if (!ALLOWED_CONTENT_TYPES[uploadKind].includes(file.type)) {
      return apiError(415, `Unsupported file type for ${uploadKind}: ${file.type}`);
    }

    const candidate = await db.candidate.findUnique({
      where: { userId: user.id },
      include: { preferredRole: true },
    });
    if (!candidate) return apiError(404, "Candidate profile not found.");

    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await saveUploadedFile({
      candidateId: candidate.id,
      kind: uploadKind,
      buffer,
      originalName: file.name,
    });

    await db.candidate.update({
      where: { id: candidate.id },
      data: { [CANDIDATE_FIELD[uploadKind]]: stored.url },
    });

    if (uploadKind === "resume") {
      await parseAndSaveResume({
        candidateId: candidate.id,
        buffer,
        contentType: file.type,
        fileUrl: stored.url,
        preferredRole: candidate.preferredRole?.title,
      });
    }

    await writeAuditLog({
      actorId: user.id,
      companyId: user.companyId,
      action: "candidate.upload_file",
      entityType: "Candidate",
      entityId: candidate.id,
      metadata: { kind: uploadKind },
    });

    return NextResponse.json({ url: stored.url });
  } catch (error) {
    if (error instanceof AuthError) return apiError(error.code === "FORBIDDEN" ? 403 : 401, error.message);
    throw error;
  }
}
