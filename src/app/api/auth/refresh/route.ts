import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { rotateSession } from "@/lib/auth/session";
import { setAuthCookies, clearAuthCookies } from "@/lib/auth/cookies";
import { REFRESH_TOKEN_COOKIE } from "@/lib/auth/constants";
import { requestIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (!refreshToken) return apiError(401, "Not signed in.");

  let rotated;
  try {
    rotated = await rotateSession(refreshToken, {
      userAgent: req.headers.get("user-agent"),
      ipAddress: requestIp(req.headers),
    });
  } catch {
    rotated = null;
  }

  if (!rotated) {
    const response = apiError(401, "Session expired. Please sign in again.");
    clearAuthCookies(response);
    return response;
  }

  const response = NextResponse.json({ message: "Refreshed." });
  setAuthCookies(response, rotated);
  return response;
}
