import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { getAnthropicClient, AI_MODEL } from "./client";

const ResumeAnalysisSchema = z.object({
  skills: z.array(z.string()),
  education: z.array(
    z.object({
      institution: z.string(),
      degree: z.string(),
      field: z.string(),
      endYear: z.string(),
    })
  ),
  experience: z.array(
    z.object({
      company: z.string(),
      title: z.string(),
      duration: z.string(),
      summary: z.string(),
    })
  ),
  projects: z.array(
    z.object({
      name: z.string(),
      description: z.string(),
      technologies: z.array(z.string()),
    })
  ),
  certificates: z.array(z.string()),
  languages: z.array(z.string()),
  achievements: z.array(z.string()),
  atsScore: z.number(),
  aiSummary: z.string(),
  strongAreas: z.array(z.string()),
  weakAreas: z.array(z.string()),
});

export type ResumeAnalysis = z.infer<typeof ResumeAnalysisSchema>;

// Returns null when no ANTHROPIC_API_KEY is configured, or on any API
// failure — callers fall back to the deterministic heuristic parser.
export async function analyzeResumeWithAI(
  rawText: string,
  preferredRole?: string
): Promise<ResumeAnalysis | null> {
  const client = getAnthropicClient();
  if (!client) return null;

  try {
    const response = await client.messages.parse({
      model: AI_MODEL,
      max_tokens: 4096,
      system:
        "You are an ATS resume analyzer for a recruitment platform. Extract structured " +
        "data from the candidate's resume text and assess it objectively. atsScore is 0-100 " +
        "based on completeness, keyword relevance, and formatting clarity. strongAreas and " +
        "weakAreas should be short, specific phrases, not generic praise.",
      messages: [
        {
          role: "user",
          content:
            (preferredRole ? `Target role: ${preferredRole}\n\n` : "") +
            `Resume text:\n${rawText.slice(0, 15000)}`,
        },
      ],
      output_config: { format: zodOutputFormat(ResumeAnalysisSchema) },
    });

    return response.parsed_output;
  } catch (error) {
    console.error("[ai/resume-analysis] falling back to heuristic parser:", error);
    return null;
  }
}
