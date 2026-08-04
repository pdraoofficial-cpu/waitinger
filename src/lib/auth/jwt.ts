import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import type { UserRole } from "@/generated/prisma/enums";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
} from "./constants";

function requireSecret(name: "JWT_ACCESS_SECRET" | "JWT_REFRESH_SECRET") {
  const value = process.env[name];
  if (!value || value.length < 16) {
    throw new Error(`${name} must be set to a strong secret (>=16 chars).`);
  }
  return new TextEncoder().encode(value);
}

export interface AccessTokenClaims extends JWTPayload {
  sub: string;
  role: UserRole;
  companyId: string | null;
  email: string;
}

export interface RefreshTokenClaims extends JWTPayload {
  sub: string;
  sid: string;
}

export async function signAccessToken(claims: Omit<AccessTokenClaims, "sub"> & { sub: string }) {
  return new SignJWT({ ...claims })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(requireSecret("JWT_ACCESS_SECRET"));
}

export async function verifyAccessToken(token: string): Promise<AccessTokenClaims> {
  const { payload } = await jwtVerify(token, requireSecret("JWT_ACCESS_SECRET"));
  return payload as AccessTokenClaims;
}

export async function signRefreshToken(claims: { sub: string; sid: string }) {
  return new SignJWT({ ...claims })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${REFRESH_TOKEN_TTL_SECONDS}s`)
    .sign(requireSecret("JWT_REFRESH_SECRET"));
}

export async function verifyRefreshToken(token: string): Promise<RefreshTokenClaims> {
  const { payload } = await jwtVerify(token, requireSecret("JWT_REFRESH_SECRET"));
  return payload as RefreshTokenClaims;
}
