import { Router } from "express";
import { getDashboardHandler } from "../controllers/dashboard.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/require-role.js";

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth, requireRole("ADMIN", "TEACHER", "ACCOUNTANT"));

dashboardRouter.get("/", getDashboardHandler);
