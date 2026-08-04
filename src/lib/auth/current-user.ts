import { cookies } from "next/headers";
import type { UserRole } from "@/generated/prisma/enums";
import { ACCESS_TOKEN_COOKIE } from "./constants";
import { verifyAccessToken, type AccessTokenClaims } from "./jwt";

export interface CurrentUser {
  id: string;
  role: UserRole;
  companyId: string | null;
  email: string;
}

function claimsToUser(claims: AccessTokenClaims): CurrentUser {
  return {
    id: claims.sub,
    role: claims.role,
    companyId: claims.companyId,
    email: claims.email,
  };
}

// Server Components / Route Handlers only (reads the httpOnly cookie via
// next/headers). Returns null when there's no valid access token — callers
// needing a fresh token should hit POST /api/auth/refresh from the client.
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const store = await cookies();
  const token = store.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!token) return null;

  try {
    const claims = await verifyAccessToken(token);
    return claimsToUser(claims);
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("UNAUTHENTICATED", "Sign in required.");
  return user;
}

export async function requireRole(...roles: UserRole[]): Promise<CurrentUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    throw new AuthError("FORBIDDEN", "You do not have access to this resource.");
  }
  return user;
}

export class AuthError extends Error {
  code: "UNAUTHENTICATED" | "FORBIDDEN";
  constructor(code: "UNAUTHENTICATED" | "FORBIDDEN", message: string) {
    super(message);
    this.code = code;
  }
}
