import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

interface AuditEntry {
  actorId?: string | null;
  companyId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}

export async function writeAuditLog(entry: AuditEntry): Promise<void> {
  await db.auditLog.create({
    data: {
      actorId: entry.actorId ?? null,
      companyId: entry.companyId ?? null,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      metadata: (entry.metadata as Prisma.InputJsonValue) ?? undefined,
      ipAddress: entry.ipAddress ?? null,
    },
  });
}
