import type { CookieOptions } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { AuthUser, Role } from "../types/auth.js";

export const AUTH_COOKIE_NAME = "school_erp_token";
export const AUTH_TOKEN_TTL_MS = 8 * 60 * 60 * 1000;

type AuthTokenPayload = jwt.JwtPayload & {
  role?: unknown;
  schoolId?: unknown;
};

function isRole(value: unknown): value is Role {
  return value === "ADMIN" || value === "TEACHER" || value === "ACCOUNTANT";
}

export function signAuthToken(user: AuthUser): string {
  return jwt.sign(
    { role: user.role, schoolId: user.schoolId },
    env.JWT_SECRET,
    {
      subject: user.id,
      expiresIn: AUTH_TOKEN_TTL_MS / 1000,
    },
  );
}

export function verifyAuthToken(token: string): AuthUser {
  const decoded = jwt.verify(token, env.JWT_SECRET);

  if (typeof decoded === "string") {
    throw new Error("Invalid token payload");
  }

  const payload = decoded as AuthTokenPayload;

  if (
    typeof payload.sub !== "string" ||
    !isRole(payload.role) ||
    typeof payload.schoolId !== "string"
  ) {
    throw new Error("Invalid token payload");
  }

  return {
    id: payload.sub,
    role: payload.role,
    schoolId: payload.schoolId,
  };
}

export function authCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    maxAge: AUTH_TOKEN_TTL_MS,
    path: "/",
  };
}
