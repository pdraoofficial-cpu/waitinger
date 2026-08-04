import { z } from "zod";

const questionCategoryEnum = z.enum([
  "APTITUDE",
  "LOGICAL_REASONING",
  "VERBAL_ABILITY",
  "TECHNICAL",
  "CODING",
  "BEHAVIOUR",
  "LOYALTY",
  "INTEGRITY",
  "EMOTIONAL_INTELLIGENCE",
  "PERSONALITY",
  "CULTURAL_FIT",
  "COMMUNICATION",
]);

const difficultyEnum = z.enum(["EASY", "MEDIUM", "HARD"]);

export const questionOptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});

export const createQuestionSchema = z.object({
  roleId: z.string().optional(),
  category: questionCategoryEnum,
  type: z.enum(["MCQ", "SCENARIO", "CODING"]).default("MCQ"),
  difficulty: difficultyEnum.default("MEDIUM"),
  text: z.string().min(5),
  options: z.array(questionOptionSchema).min(2).max(8),
  correctOptionId: z.string().min(1),
  explanation: z.string().optional(),
  tags: z.array(z.string()).default([]),
});
export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;

export const updateQuestionSchema = createQuestionSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const createRoleSchema = z.object({
  title: z.string().min(2).max(120),
  slug: z
    .string()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "slug must be lowercase letters, numbers, and hyphens"),
  department: z.string().optional(),
  description: z.string().optional(),
});

export const assessmentSectionSchema = z.object({
  category: questionCategoryEnum,
  order: z.number().int().min(0).default(0),
  questionCount: z.number().int().min(1).max(100),
  weightPercent: z.number().min(0).max(100),
  easyCount: z.number().int().min(0).default(0),
  mediumCount: z.number().int().min(0).default(0),
  hardCount: z.number().int().min(0).default(0),
});

export const createAssessmentSchema = z.object({
  roleId: z.string().min(1),
  title: z.string().min(3).max(160),
  description: z.string().optional(),
  durationMinutes: z.number().int().min(5).max(300).default(60),
  isPublic: z.boolean().default(false),
  sections: z.array(assessmentSectionSchema).min(1),
});
export type CreateAssessmentInput = z.infer<typeof createAssessmentSchema>;

export const answerSubmitSchema = z.object({
  selectedOptionId: z.string().min(1).optional(),
  freeTextResponse: z.string().optional(),
  timeTakenSeconds: z.number().int().min(0).optional(),
});
