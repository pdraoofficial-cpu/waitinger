import { z } from "zod";

export const registerSchema = z.object({
  companySlug: z.string().min(1, "companySlug is required"),
  email: z.string().email(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain an uppercase letter")
    .regex(/[0-9]/, "Password must contain a number"),
  fullName: z.string().min(2).max(120),
  phone: z.string().min(7).max(20).optional(),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const verifyOtpSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
  purpose: z.enum(["EMAIL_VERIFICATION", "PHONE_VERIFICATION"]),
});
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;

export const resendOtpSchema = z.object({
  email: z.string().email(),
  purpose: z.enum(["EMAIL_VERIFICATION", "PHONE_VERIFICATION"]),
});
export type ResendOtpInput = z.infer<typeof resendOtpSchema>;
