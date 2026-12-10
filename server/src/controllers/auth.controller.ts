import type { Request, Response } from "express";
import { z } from "zod";
import { authenticate, getUserById } from "../services/auth.service.js";
import { AppError } from "../utils/app-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import {
  AUTH_COOKIE_NAME,
  authCookieOptions,
  signAuthToken,
} from "../utils/auth-token.js";

const loginSchema = z.object({
  email: z.string().trim().min(1).email(),
  password: z.string().min(1),
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new AppError(400, "Invalid credentials", "INVALID_CREDENTIALS");
  }

  const user = await authenticate(parsed.data.email, parsed.data.password);
  const token = signAuthToken({
    id: user.id,
    role: user.role,
    schoolId: user.schoolId,
  });

  res.cookie(AUTH_COOKIE_NAME, token, authCookieOptions());
  res.json({ data: { user } });
});

export function logout(_req: Request, res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, authCookieOptions());
  res.json({ data: { success: true } });
}

export const me = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized", "UNAUTHORIZED");
  }

  const user = await getUserById(req.user.id, req.user.schoolId);
  res.json({ data: { user } });
});
