import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function apiError(status: number, message: string, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

export function zodError(error: ZodError) {
  return apiError(400, "Validation failed", error.flatten());
}
