import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, zodError } from "@/lib/api-response";
import { loginSchema } from "@/lib/validation/auth";
import { verifyPassword } from "@/lib/auth/password";
import { createUserSession } from "@/lib/auth/session";
import { setAuthCookies } from "@/lib/auth/cookies";
import { rateLimit, requestIp } from "@/lib/rate-limit";
import { writeAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const ip = requestIp(req.headers);
  const limit = rateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) return apiError(429, "Too many login attempts. Please try again later.");

  const parsed = loginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  const { email, password } = parsed.data;

  const user = await db.user.findUnique({ where: { email } });
  const genericError = () => apiError(401, "Invalid email or password.");

  if (!user) return genericError();
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return genericError();
  if (!user.isActive) return apiError(403, "This account has been deactivated.");
  if (!user.emailVerifiedAt) return apiError(403, "Please verify your email before signing in.");

  const tokens = await createUserSession(
    { id: user.id, role: user.role, companyId: user.companyId, email: user.email },
    { userAgent: req.headers.get("user-agent"), ipAddress: ip }
  );

  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await writeAuditLog({
    actorId: user.id,
    companyId: user.companyId,
    action: "auth.login",
    entityType: "User",
    entityId: user.id,
    ipAddress: ip,
  });

  const response = NextResponse.json({
    user: { id: user.id, email: user.email, role: user.role, companyId: user.companyId },
  });
  setAuthCookies(response, tokens);
  return response;
}
