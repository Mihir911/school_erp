import { Router } from "express";
import { listClassesHandler } from "../controllers/classes.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/require-role.js";

export const classesRouter = Router();

classesRouter.use(requireAuth);

classesRouter.get(
  "/",
  requireRole("ADMIN", "TEACHER", "ACCOUNTANT"),
  listClassesHandler,
);
