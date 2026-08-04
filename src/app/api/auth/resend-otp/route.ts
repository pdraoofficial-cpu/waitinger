import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, zodError } from "@/lib/api-response";
import { resendOtpSchema } from "@/lib/validation/auth";
import { generateOtpCode, hashOtpCode, otpExpiryDate } from "@/lib/auth/otp";
import { sendEmail } from "@/lib/mailer";
import { rateLimit, requestIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const ip = requestIp(req.headers);
  const limit = rateLimit(`resend-otp:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) return apiError(429, "Too many requests. Please try again later.");

  const parsed = resendOtpSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  const { email, purpose } = parsed.data;

  const user = await db.user.findUnique({ where: { email } });
  // Always return 200 even if the user doesn't exist, to avoid leaking
  // account existence via this endpoint.
  if (!user) {
    return NextResponse.json({ message: "If the account exists, a new code was sent." });
  }

  if (purpose === "EMAIL_VERIFICATION" && user.emailVerifiedAt) {
    return apiError(400, "Email is already verified.");
  }

  await db.otpCode.updateMany({
    where: { userId: user.id, purpose, consumedAt: null },
    data: { consumedAt: new Date() },
  });

  const code = generateOtpCode();
  await db.otpCode.create({
    data: {
      userId: user.id,
      codeHash: hashOtpCode(code),
      purpose,
      channel: purpose === "PHONE_VERIFICATION" ? "PHONE" : "EMAIL",
      expiresAt: otpExpiryDate(),
    },
  });

  if (purpose === "EMAIL_VERIFICATION") {
    await sendEmail({
      to: email,
      subject: "Your new verification code",
      text: `Your verification code is ${code}. It expires in 10 minutes.`,
      html: `<p>Your verification code is <strong>${code}</strong>. It expires in 10 minutes.</p>`,
    });
  }
  // Phone OTP delivery (SMS gateway) is not wired up in this pass; the
  // code is still issued/stored so the verify endpoint works end-to-end
  // once an SMS provider is plugged into a `sendSms` helper.

  return NextResponse.json({ message: "If the account exists, a new code was sent." });
}
