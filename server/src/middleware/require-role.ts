import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { Role } from "../types/auth.js";
import { AppError } from "../utils/app-error.js";

export function requireRole(...roles: Role[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new AppError(401, "Unauthorized", "UNAUTHORIZED"));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new AppError(403, "Forbidden", "FORBIDDEN"));
      return;
    }

    next();
  };
}
