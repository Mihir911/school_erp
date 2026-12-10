import type { NextFunction, Request, Response } from "express";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "../utils/auth-token.js";
import { AppError } from "../utils/app-error.js";

export function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const token = req.cookies?.[AUTH_COOKIE_NAME];

  if (!token || typeof token !== "string") {
    next(new AppError(401, "Unauthorized", "UNAUTHORIZED"));
    return;
  }

  try {
    req.user = verifyAuthToken(token);
    next();
  } catch {
    next(new AppError(401, "Unauthorized", "UNAUTHORIZED"));
  }
}
