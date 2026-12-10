import { z, type ZodType } from "zod";
import { AppError } from "./app-error.js";

export const idParamSchema = z.object({
  id: z.string().min(1),
});

export function parseInput<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);

  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue?.path.join(".");
    const message = issue?.message ?? "Invalid request";

    throw new AppError(
      400,
      path ? `${path}: ${message}` : message,
      "VALIDATION_ERROR",
    );
  }

  return result.data;
}
