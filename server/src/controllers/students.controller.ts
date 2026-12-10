import type { Request, Response } from "express";
import { z } from "zod";
import {
  createStudent,
  getStudentProfile,
  listStudents,
  setStudentStatus,
  updateStudent,
} from "../services/students.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { getAuthUser } from "../utils/get-auth-user.js";
import { idParamSchema, parseInput } from "../utils/validation.js";

const studentStatusSchema = z.enum(["ACTIVE", "LEFT", "TRANSFERRED"]);

const optionalDate = z
  .preprocess(
    (value) => (value === "" || value === null ? null : value),
    z.coerce.date().nullable(),
  )
  .optional();

const optionalText = (max: number) =>
  z
    .preprocess(
      (value) =>
        typeof value === "string" && value.trim() === "" ? null : value,
      z.string().trim().max(max).nullable(),
    )
    .optional();

const optionalRollNo = z
  .preprocess(
    (value) => (value === "" || value === null ? null : value),
    z.coerce.number().int().min(1).max(10000).nullable(),
  )
  .optional();

const listStudentsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  classId: z.string().min(1).optional(),
  sectionId: z.string().min(1).optional(),
  status: studentStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

const createStudentSchema = z.object({
  admissionNo: z
    .string()
    .trim()
    .min(1, "Admission number is required")
    .max(50),
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  dateOfBirth: optionalDate,
  guardianName: optionalText(120),
  guardianPhone: optionalText(30),
  address: optionalText(500),
  sectionId: z.string().min(1, "Section is required"),
  rollNo: optionalRollNo,
});

const updateStudentSchema = z.object({
  admissionNo: z
    .string()
    .trim()
    .min(1, "Admission number is required")
    .max(50)
    .optional(),
  firstName: z
    .string()
    .trim()
    .min(1, "First name is required")
    .max(100)
    .optional(),
  lastName: z
    .string()
    .trim()
    .min(1, "Last name is required")
    .max(100)
    .optional(),
  dateOfBirth: optionalDate,
  guardianName: optionalText(120),
  guardianPhone: optionalText(30),
  address: optionalText(500),
  sectionId: z.string().min(1).optional(),
  rollNo: optionalRollNo,
});

const updateStudentStatusSchema = z.object({
  status: studentStatusSchema,
});

export const listStudentsHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const filters = parseInput(listStudentsQuerySchema, req.query);
    const result = await listStudents(schoolId, filters);
    res.json({ data: result });
  },
);

export const getStudentProfileHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const { id } = parseInput(idParamSchema, req.params);
    const student = await getStudentProfile(schoolId, id);
    res.json({ data: student });
  },
);

export const createStudentHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const input = parseInput(createStudentSchema, req.body);
    const student = await createStudent(schoolId, input);
    res.status(201).json({ data: student });
  },
);

export const updateStudentHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const { id } = parseInput(idParamSchema, req.params);
    const input = parseInput(updateStudentSchema, req.body);
    await updateStudent(schoolId, id, input);
    res.json({ data: { success: true } });
  },
);

export const updateStudentStatusHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const { id } = parseInput(idParamSchema, req.params);
    const { status } = parseInput(updateStudentStatusSchema, req.body);
    const student = await setStudentStatus(schoolId, id, status);
    res.json({ data: student });
  },
);
