import type { Request, Response } from "express";
import { z } from "zod";
import {
  createStaff,
  listStaff,
  resetStaffPassword,
  setStaffStatus,
  updateStaff,
} from "../services/staff.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { getAuthUser } from "../utils/get-auth-user.js";
import { idParamSchema, parseInput } from "../utils/validation.js";

const staffRoleSchema = z.enum(["TEACHER", "ACCOUNTANT"]);

const createStaffSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Enter a valid email address")
    .max(200),
  role: staffRoleSchema,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72),
});

const updateStaffSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120).optional(),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .max(200)
    .optional(),
  role: staffRoleSchema.optional(),
});

const staffStatusSchema = z.object({
  isActive: z.boolean(),
});

const resetPasswordSchema = z.object({
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72),
});

export const listStaffHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const staff = await listStaff(schoolId);
    res.json({ data: staff });
  },
);

export const createStaffHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const input = parseInput(createStaffSchema, req.body);
    const staff = await createStaff(schoolId, input);
    res.status(201).json({ data: staff });
  },
);

export const updateStaffHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const { id } = parseInput(idParamSchema, req.params);
    const input = parseInput(updateStaffSchema, req.body);
    const staff = await updateStaff(schoolId, id, input);
    res.json({ data: staff });
  },
);

export const setStaffStatusHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const { id } = parseInput(idParamSchema, req.params);
    const { isActive } = parseInput(staffStatusSchema, req.body);
    const staff = await setStaffStatus(schoolId, id, isActive);
    res.json({ data: staff });
  },
);

export const resetStaffPasswordHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const { id } = parseInput(idParamSchema, req.params);
    const { password } = parseInput(resetPasswordSchema, req.body);
    await resetStaffPassword(schoolId, id, password);
    res.json({ data: { success: true } });
  },
);
