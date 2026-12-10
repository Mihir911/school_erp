import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/app-error.js";

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: {
      message: `Route ${req.method} ${req.originalUrl} not found`,
      code: "NOT_FOUND",
    },
  });
}

function isJsonParseError(err: unknown): boolean {
  if (!(err instanceof SyntaxError)) {
    return false;
  }

  return (err as unknown as { status?: number }).status === 400;
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    res.status(err.status).json({
      error: { message: err.message, code: err.code },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: { message: "Invalid request", code: "VALIDATION_ERROR" },
    });
    return;
  }

  if (isJsonParseError(err)) {
    res.status(400).json({
      error: { message: "Invalid JSON body", code: "INVALID_JSON" },
    });
    return;
  }

  console.error(err);
  res.status(500).json({
    error: { message: "Internal server error", code: "INTERNAL_ERROR" },
  });
}
