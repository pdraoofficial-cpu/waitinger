import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken } from "@/lib/auth/jwt";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth/constants";
import type { UserRole } from "@/generated/prisma/enums";

const ROLE_PREFIXES: Record<string, UserRole[]> = {
  "/candidate": ["CANDIDATE"],
  "/hr": ["HR", "ADMIN", "SUPER_ADMIN"],
  "/interviewer": ["INTERVIEWER", "ADMIN", "SUPER_ADMIN"],
  "/admin": ["ADMIN", "SUPER_ADMIN"],
};

function matchProtectedPrefix(pathname: string): UserRole[] | null {
  for (const [prefix, roles] of Object.entries(ROLE_PREFIXES)) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return roles;
  }
  return null;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const allowedRoles = matchProtectedPrefix(pathname);
  if (!allowedRoles) return NextResponse.next();

  const token = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const signInUrl = new URL("/login", req.url);
  signInUrl.searchParams.set("next", pathname);

  if (!token) return NextResponse.redirect(signInUrl);

  try {
    const claims = await verifyAccessToken(token);
    if (!allowedRoles.includes(claims.role)) {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  } catch {
    return NextResponse.redirect(signInUrl);
  }
}

export const config = {
  matcher: ["/candidate/:path*", "/hr/:path*", "/interviewer/:path*", "/admin/:path*"],
};
