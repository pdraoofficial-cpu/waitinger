import { NextRequest, NextResponse } from "next/server";
import { revokeSession } from "@/lib/auth/session";
import { clearAuthCookies } from "@/lib/auth/cookies";
import { REFRESH_TOKEN_COOKIE } from "@/lib/auth/constants";

export async function POST(req: NextRequest) {
  const refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (refreshToken) {
    await revokeSession(refreshToken, true);
  }

  const response = NextResponse.json({ message: "Signed out." });
  clearAuthCookies(response);
  return response;
}
