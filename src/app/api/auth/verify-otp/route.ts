import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, zodError } from "@/lib/api-response";
import { verifyOtpSchema } from "@/lib/validation/auth";
import { hashOtpCode } from "@/lib/auth/otp";
import { createUserSession } from "@/lib/auth/session";
import { setAuthCookies } from "@/lib/auth/cookies";
import { rateLimit, requestIp } from "@/lib/rate-limit";
import { OTP_MAX_ATTEMPTS } from "@/lib/auth/constants";
import { writeAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const ip = requestIp(req.headers);
  const limit = rateLimit(`verify-otp:${ip}`, 20, 15 * 60 * 1000);
  if (!limit.allowed) return apiError(429, "Too many attempts. Please try again later.");

  const parsed = verifyOtpSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  const { email, code, purpose } = parsed.data;

  const user = await db.user.findUnique({ where: { email } });
  if (!user) return apiError(400, "Invalid code.");

  const otp = await db.otpCode.findFirst({
    where: { userId: user.id, purpose, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });

  if (!otp || otp.expiresAt < new Date()) {
    return apiError(400, "Code expired. Please request a new one.");
  }
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    return apiError(429, "Too many incorrect attempts. Please request a new code.");
  }
  if (otp.codeHash !== hashOtpCode(code)) {
    await db.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
    return apiError(400, "Incorrect code.");
  }

  await db.otpCode.update({ where: { id: otp.id }, data: { consumedAt: new Date() } });

  const updatedUser = await db.user.update({
    where: { id: user.id },
    data:
      purpose === "EMAIL_VERIFICATION"
        ? { emailVerifiedAt: new Date() }
        : { phoneVerifiedAt: new Date() },
  });

  const tokens = await createUserSession(
    {
      id: updatedUser.id,
      role: updatedUser.role,
      companyId: updatedUser.companyId,
      email: updatedUser.email,
    },
    { userAgent: req.headers.get("user-agent"), ipAddress: ip }
  );

  await writeAuditLog({
    actorId: user.id,
    companyId: user.companyId,
    action: "auth.verify_otp",
    entityType: "User",
    entityId: user.id,
    metadata: { purpose },
    ipAddress: ip,
  });

  const response = NextResponse.json({
    message: "Verified.",
    user: { id: updatedUser.id, email: updatedUser.email, role: updatedUser.role },
  });
  setAuthCookies(response, tokens);
  return response;
}
