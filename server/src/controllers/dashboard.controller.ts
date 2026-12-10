import type { Request, Response } from "express";
import { getDashboard } from "../services/dashboard.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { getAuthUser } from "../utils/get-auth-user.js";

export const getDashboardHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const user = getAuthUser(req);
    const dashboard = await getDashboard(user.schoolId);
    res.json({ data: dashboard });
  },
);
