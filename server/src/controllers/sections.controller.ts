import type { Request, Response } from "express";
import { z } from "zod";
import {
  createSection,
  listSections,
  updateSection,
} from "../services/classes.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { getAuthUser } from "../utils/get-auth-user.js";
import { idParamSchema, parseInput } from "../utils/validation.js";

const createSectionSchema = z.object({
  classId: z.string().min(1, "Class is required"),
  name: z.string().trim().min(1, "Section name is required").max(20),
  classTeacherId: z.string().min(1).nullable().optional(),
});

const updateSectionSchema = z.object({
  classId: z.string().min(1).optional(),
  name: z.string().trim().min(1, "Section name is required").max(20).optional(),
  classTeacherId: z.string().min(1).nullable().optional(),
});

export const listSectionsHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const sections = await listSections(schoolId);
    res.json({ data: sections });
  },
);

export const createSectionHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const input = parseInput(createSectionSchema, req.body);
    const section = await createSection(schoolId, input);
    res.status(201).json({ data: section });
  },
);

export const updateSectionHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const { id } = parseInput(idParamSchema, req.params);
    const input = parseInput(updateSectionSchema, req.body);
    const section = await updateSection(schoolId, id, input);
    res.json({ data: section });
  },
);
