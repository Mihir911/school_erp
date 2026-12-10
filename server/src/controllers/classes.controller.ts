import type { Request, Response } from "express";
import { listClasses } from "../services/classes.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { getAuthUser } from "../utils/get-auth-user.js";

export const listClassesHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const classes = await listClasses(schoolId);
    res.json({ data: classes });
  },
);
