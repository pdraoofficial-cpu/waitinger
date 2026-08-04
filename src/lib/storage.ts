import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";

const UPLOAD_ROOT = path.join(process.cwd(), "uploads");

export interface StoredFile {
  key: string;
  url: string;
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9.\-_]/g, "_").slice(-100);
}

interface SaveFileInput {
  candidateId: string;
  kind: "resume" | "photo" | "gov-id";
  buffer: Buffer;
  originalName: string;
}

// "local" is the only driver wired up in this pass — writes to disk under
// /uploads outside the Next.js public dir (files are served through the
// authenticated /api/files route, not statically, since resumes and
// government IDs are sensitive PII). Swap in an S3 implementation here
// when STORAGE_DRIVER=s3 is actually needed.
export async function saveUploadedFile(input: SaveFileInput): Promise<StoredFile> {
  const driver = process.env.STORAGE_DRIVER ?? "local";
  if (driver !== "local") {
    throw new Error(
      `STORAGE_DRIVER=${driver} is not implemented. Only "local" is wired up — ` +
        `implement an S3 driver in src/lib/storage.ts before enabling it.`
    );
  }

  const fileName = `${Date.now()}-${randomUUID().slice(0, 8)}-${sanitizeFileName(input.originalName)}`;
  const dir = path.join(UPLOAD_ROOT, input.candidateId);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, fileName), input.buffer);

  const key = `${input.candidateId}/${fileName}`;
  return { key, url: `/api/files/${key}` };
}

export async function readStoredFile(key: string): Promise<Buffer> {
  const normalized = path.normalize(key).replace(/^(\.\.[/\\])+/, "");
  const fullPath = path.join(UPLOAD_ROOT, normalized);
  if (!fullPath.startsWith(UPLOAD_ROOT)) throw new Error("Invalid file key.");
  return fs.readFile(fullPath);
}

const CONTENT_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export function contentTypeForKey(key: string): string {
  const ext = path.extname(key).toLowerCase();
  return CONTENT_TYPES[ext] ?? "application/octet-stream";
}
