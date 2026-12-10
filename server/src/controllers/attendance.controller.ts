import type { Request, Response } from "express";
import { z } from "zod";
import {
  getAttendanceSheet,
  getMonthlyAttendanceReport,
  saveAttendanceSheet,
} from "../services/attendance.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { getAuthUser } from "../utils/get-auth-user.js";
import { parseInput } from "../utils/validation.js";

const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Invalid date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

const monthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Month must use YYYY-MM format");

const attendanceStatusSchema = z.enum([
  "PRESENT",
  "ABSENT",
  "LEAVE",
  "HALF_DAY",
]);

const attendanceSheetQuerySchema = z.object({
  sectionId: z.string().min(1, "Section is required"),
  date: dateOnlySchema,
});

const attendanceReportQuerySchema = z.object({
  sectionId: z.string().min(1, "Section is required"),
  month: monthSchema,
});

const attendanceRecordSchema = z.object({
  enrollmentId: z.string().min(1, "Enrollment is required"),
  status: attendanceStatusSchema,
});

const saveAttendanceSchema = z.object({
  sectionId: z.string().min(1, "Section is required"),
  date: dateOnlySchema,
  records: z
    .array(attendanceRecordSchema)
    .min(1, "Mark at least one student")
    .max(500)
    .superRefine((records, ctx) => {
      const seen = new Set<string>();

      records.forEach((record, index) => {
        if (seen.has(record.enrollmentId)) {
          ctx.addIssue({
            code: "custom",
            message: "Duplicate enrollment in attendance records",
            path: [index, "enrollmentId"],
          });
        }
        seen.add(record.enrollmentId);
      });
    }),
});

export const getAttendanceSheetHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const user = getAuthUser(req);
    const { sectionId, date } = parseInput(
      attendanceSheetQuerySchema,
      req.query,
    );
    const sheet = await getAttendanceSheet(
      user.schoolId,
      user,
      sectionId,
      date,
    );
    res.json({ data: sheet });
  },
);

export const saveAttendanceHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const user = getAuthUser(req);
    const input = parseInput(saveAttendanceSchema, req.body);
    const result = await saveAttendanceSheet(user.schoolId, user, input);
    res.json({ data: result });
  },
);

export const getAttendanceReportHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const user = getAuthUser(req);
    const { sectionId, month } = parseInput(
      attendanceReportQuerySchema,
      req.query,
    );
    const report = await getMonthlyAttendanceReport(
      user.schoolId,
      user,
      sectionId,
      month,
    );
    res.json({ data: report });
  },
);
