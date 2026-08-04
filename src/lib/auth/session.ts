import { randomUUID, createHash } from "crypto";
import { db } from "@/lib/db";
import type { UserRole } from "@/generated/prisma/enums";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "./jwt";
import { REFRESH_TOKEN_TTL_SECONDS } from "./constants";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

interface SessionUser {
  id: string;
  role: UserRole;
  companyId: string | null;
  email: string;
}

interface SessionMeta {
  userAgent?: string | null;
  ipAddress?: string | null;
}

export async function issueAccessToken(user: SessionUser) {
  return signAccessToken({
    sub: user.id,
    role: user.role,
    companyId: user.companyId,
    email: user.email,
  });
}

export async function createUserSession(user: SessionUser, meta: SessionMeta = {}) {
  const sessionId = randomUUID();
  const refreshToken = await signRefreshToken({ sub: user.id, sid: sessionId });
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000);

  await db.session.create({
    data: {
      id: sessionId,
      userId: user.id,
      refreshTokenHash: hashToken(refreshToken),
      userAgent: meta.userAgent ?? null,
      ipAddress: meta.ipAddress ?? null,
      expiresAt,
    },
  });

  const accessToken = await issueAccessToken(user);
  return { accessToken, refreshToken, sessionId };
}

// Validates the presented refresh token against the DB-stored hash,
// rejects reused/revoked/expired sessions, then rotates to a new token
// pair (refresh-token rotation limits the blast radius of a stolen token).
export async function rotateSession(refreshToken: string, meta: SessionMeta = {}) {
  const claims = await verifyRefreshToken(refreshToken);
  const session = await db.session.findUnique({ where: { id: claims.sid } });

  if (!session || session.revokedAt || session.expiresAt < new Date()) {
    return null;
  }
  if (session.refreshTokenHash !== hashToken(refreshToken)) {
    // Token reuse / mismatch — revoke the session defensively.
    await db.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
    return null;
  }

  const user = await db.user.findUnique({ where: { id: session.userId } });
  if (!user || !user.isActive) return null;

  const newRefreshToken = await signRefreshToken({ sub: user.id, sid: session.id });
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000);

  await db.session.update({
    where: { id: session.id },
    data: {
      refreshTokenHash: hashToken(newRefreshToken),
      expiresAt,
      userAgent: meta.userAgent ?? session.userAgent,
      ipAddress: meta.ipAddress ?? session.ipAddress,
    },
  });

  const accessToken = await issueAccessToken({
    id: user.id,
    role: user.role,
    companyId: user.companyId,
    email: user.email,
  });

  return { accessToken, refreshToken: newRefreshToken, sessionId: session.id };
}

export async function revokeSession(sessionIdOrToken: string, isToken = false) {
  if (!isToken) {
    await db.session.update({
      where: { id: sessionIdOrToken },
      data: { revokedAt: new Date() },
    }).catch(() => undefined);
    return;
  }
  try {
    const claims = await verifyRefreshToken(sessionIdOrToken);
    await db.session.update({
      where: { id: claims.sid },
      data: { revokedAt: new Date() },
    });
  } catch {
    // Already invalid/expired — nothing to revoke.
  }
}
