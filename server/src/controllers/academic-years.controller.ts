import type { Request, Response } from "express";
import { z } from "zod";
import {
  createAcademicYear,
  listAcademicYears,
  setCurrentAcademicYear,
} from "../services/academic-years.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { getAuthUser } from "../utils/get-auth-user.js";
import { idParamSchema, parseInput } from "../utils/validation.js";

const createAcademicYearSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(100),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must be on or after start date",
    path: ["endDate"],
  });

export const listAcademicYearsHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const academicYears = await listAcademicYears(schoolId);
    res.json({ data: academicYears });
  },
);

export const createAcademicYearHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const input = parseInput(createAcademicYearSchema, req.body);
    const academicYear = await createAcademicYear(schoolId, input);
    res.status(201).json({ data: academicYear });
  },
);

export const setCurrentAcademicYearHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const { id } = parseInput(idParamSchema, req.params);
    const academicYear = await setCurrentAcademicYear(schoolId, id);
    res.json({ data: academicYear });
  },
);
