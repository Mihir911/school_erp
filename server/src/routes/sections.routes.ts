import { Router } from "express";
import {
  createSectionHandler,
  listSectionsHandler,
  updateSectionHandler,
} from "../controllers/sections.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/require-role.js";

export const sectionsRouter = Router();

sectionsRouter.use(requireAuth);

sectionsRouter.get(
  "/",
  requireRole("ADMIN", "TEACHER", "ACCOUNTANT"),
  listSectionsHandler,
);
sectionsRouter.post("/", requireRole("ADMIN"), createSectionHandler);
sectionsRouter.patch("/:id", requireRole("ADMIN"), updateSectionHandler);
