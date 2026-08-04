import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null | undefined;

// Returns null when no API key is configured — callers fall back to the
// heuristic (non-AI) code path rather than throwing.
export function getAnthropicClient(): Anthropic | null {
  if (client !== undefined) return client;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  client = apiKey ? new Anthropic({ apiKey }) : null;
  return client;
}

// Cheap/fast model for background structured-extraction and summary
// generation. Override via env for higher-quality output.
export const AI_MODEL = process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5";
