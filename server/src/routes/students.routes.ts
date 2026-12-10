import { Router } from "express";
import {
  createStudentHandler,
  getStudentProfileHandler,
  listStudentsHandler,
  updateStudentHandler,
  updateStudentStatusHandler,
} from "../controllers/students.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/require-role.js";

export const studentsRouter = Router();

studentsRouter.use(requireAuth);

studentsRouter.get(
  "/",
  requireRole("ADMIN", "TEACHER", "ACCOUNTANT"),
  listStudentsHandler,
);
studentsRouter.get(
  "/:id",
  requireRole("ADMIN", "TEACHER", "ACCOUNTANT"),
  getStudentProfileHandler,
);
studentsRouter.post("/", requireRole("ADMIN"), createStudentHandler);
studentsRouter.put("/:id", requireRole("ADMIN"), updateStudentHandler);
studentsRouter.patch(
  "/:id/status",
  requireRole("ADMIN"),
  updateStudentStatusHandler,
);
