import { getAnthropicClient, AI_MODEL } from "./client";

interface ReportSummaryInput {
  candidateName: string;
  roleTitle: string;
  overallScore: number;
  sectionScores: { category: string; rawScorePercent: number }[];
  recommendation: string;
}

// Returns null when no ANTHROPIC_API_KEY is configured, or on any API
// failure — callers fall back to a deterministic templated summary.
export async function generateExecutiveSummaryWithAI(
  input: ReportSummaryInput
): Promise<string | null> {
  const client = getAnthropicClient();
  if (!client) return null;

  try {
    const response = await client.messages.create({
      model: AI_MODEL,
      max_tokens: 512,
      system:
        "You write concise, objective executive summaries for candidate assessment reports " +
        "used by HR teams. Two to four sentences. No headers, no bullet points, no praise " +
        "beyond what the scores support.",
      messages: [
        {
          role: "user",
          content: JSON.stringify(input),
        },
      ],
    });

    const textBlock = response.content.find((b) => b.type === "text");
    return textBlock?.text ?? null;
  } catch (error) {
    console.error("[ai/report-summary] falling back to templated summary:", error);
    return null;
  }
}
