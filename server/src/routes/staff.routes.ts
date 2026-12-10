import { Router } from "express";
import {
  createStaffHandler,
  listStaffHandler,
  resetStaffPasswordHandler,
  setStaffStatusHandler,
  updateStaffHandler,
} from "../controllers/staff.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/require-role.js";

export const staffRouter = Router();

staffRouter.use(requireAuth, requireRole("ADMIN"));

staffRouter.get("/", listStaffHandler);
staffRouter.post("/", createStaffHandler);
staffRouter.patch("/:id", updateStaffHandler);
staffRouter.patch("/:id/status", setStaffStatusHandler);
staffRouter.post("/:id/reset-password", resetStaffPasswordHandler);
