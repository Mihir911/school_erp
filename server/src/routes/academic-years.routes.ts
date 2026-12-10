import { Router } from "express";
import {
  createAcademicYearHandler,
  listAcademicYearsHandler,
  setCurrentAcademicYearHandler,
} from "../controllers/academic-years.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/require-role.js";

export const academicYearsRouter = Router();

academicYearsRouter.use(requireAuth, requireRole("ADMIN"));

academicYearsRouter.get("/", listAcademicYearsHandler);
academicYearsRouter.post("/", createAcademicYearHandler);
academicYearsRouter.patch("/:id/current", setCurrentAcademicYearHandler);
