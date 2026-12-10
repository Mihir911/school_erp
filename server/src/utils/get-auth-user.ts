import type { Request } from "express";
import type { AuthUser } from "../types/auth.js";
import { AppError } from "./app-error.js";

export function getAuthUser(req: Request): AuthUser {
  if (!req.user) {
    throw new AppError(401, "Unauthorized", "UNAUTHORIZED");
  }

  return req.user;
}
