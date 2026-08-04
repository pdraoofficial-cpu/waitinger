import { z } from "zod";

export const candidateProfileSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  phone: z.string().min(7).max(20).optional(),
  college: z.string().max(200).optional(),
  university: z.string().max(200).optional(),
  degree: z.string().max(120).optional(),
  branch: z.string().max(120).optional(),
  gradYear: z.number().int().min(1980).max(2100).optional(),
  cgpa: z.number().min(0).max(10).optional(),
  experienceYears: z.number().min(0).max(60).optional(),
  linkedinUrl: z.string().url().optional().or(z.literal("")),
  githubUrl: z.string().url().optional().or(z.literal("")),
  portfolioUrl: z.string().url().optional().or(z.literal("")),
  addressLine: z.string().max(300).optional(),
  currentLocation: z.string().max(120).optional(),
  preferredRoleId: z.string().optional(),
  expectedSalary: z.number().int().min(0).optional(),
  joiningAvailability: z.string().max(60).optional(),
  declarationAccepted: z.boolean().optional(),
  consentAccepted: z.boolean().optional(),
});
export type CandidateProfileInput = z.infer<typeof candidateProfileSchema>;

export const UPLOAD_KINDS = ["resume", "photo", "gov-id"] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB

export const ALLOWED_CONTENT_TYPES: Record<UploadKind, string[]> = {
  resume: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  photo: ["image/jpeg", "image/png"],
  "gov-id": ["image/jpeg", "image/png", "application/pdf"],
};
