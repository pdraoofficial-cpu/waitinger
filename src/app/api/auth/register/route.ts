import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, zodError } from "@/lib/api-response";
import { registerSchema } from "@/lib/validation/auth";
import { hashPassword } from "@/lib/auth/password";
import { generateOtpCode, hashOtpCode, otpExpiryDate } from "@/lib/auth/otp";
import { sendEmail } from "@/lib/mailer";
import { rateLimit, requestIp } from "@/lib/rate-limit";
import { writeAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const ip = requestIp(req.headers);
  const limit = rateLimit(`register:${ip}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) {
    return apiError(429, "Too many registration attempts. Please try again later.");
  }

  const parsed = registerSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  const { companySlug, email, password, fullName, phone } = parsed.data;

  const company = await db.company.findUnique({ where: { slug: companySlug } });
  if (!company) return apiError(404, "Unknown organization.");

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) return apiError(409, "An account with this email already exists.");

  const passwordHash = await hashPassword(password);

  const user = await db.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email,
        passwordHash,
        role: "CANDIDATE",
        companyId: company.id,
      },
    });
    await tx.candidate.create({
      data: {
        userId: created.id,
        companyId: company.id,
        fullName,
        phone,
      },
    });
    return created;
  });

  const code = generateOtpCode();
  await db.otpCode.create({
    data: {
      userId: user.id,
      codeHash: hashOtpCode(code),
      purpose: "EMAIL_VERIFICATION",
      channel: "EMAIL",
      expiresAt: otpExpiryDate(),
    },
  });

  await sendEmail({
    to: email,
    subject: "Verify your email",
    text: `Your verification code is ${code}. It expires in 10 minutes.`,
    html: `<p>Your verification code is <strong>${code}</strong>. It expires in 10 minutes.</p>`,
  });

  await writeAuditLog({
    actorId: user.id,
    companyId: company.id,
    action: "auth.register",
    entityType: "User",
    entityId: user.id,
    ipAddress: ip,
  });

  return NextResponse.json(
    { message: "Registered. Check your email for a verification code.", email },
    { status: 201 }
  );
}
