import type { Request, Response } from "express";
import { z } from "zod";
import {
  createFeeHead,
  createFeePayment,
  deleteFeeHead,
  getFeeReceipt,
  getFeeStructure,
  listDues,
  listFeeHeads,
  listFeePayments,
  saveFeeStructure,
  updateFeeHead,
} from "../services/fees.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { getAuthUser } from "../utils/get-auth-user.js";
import { idParamSchema, parseInput } from "../utils/validation.js";

const dateOnlyValueSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Invalid date");

const queryDateSchema = z
  .preprocess(
    (value) => (value === "" ? undefined : value),
    dateOnlyValueSchema
      .transform((value) => new Date(`${value}T00:00:00.000Z`))
      .optional(),
  );

const inputDateSchema = z
  .union([dateOnlyValueSchema, z.null()])
  .optional()
  .transform((value) =>
    value ? new Date(`${value}T00:00:00.000Z`) : null,
  );

const moneySchema = z
  .union([z.string(), z.number().finite()])
  .transform((value) =>
    typeof value === "number" ? String(value) : value.trim(),
  )
  .refine(
    (value) => /^\d{1,10}(\.\d{1,2})?$/.test(value),
    "Amount must be a number with up to 2 decimals",
  );

const optionalText = (max: number) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? null : value,
    z.string().trim().max(max).nullable(),
  );

const paymentModeSchema = z.enum(["CASH", "UPI", "CHEQUE"]);

const createFeeHeadSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  description: optionalText(500).optional(),
});

const updateFeeHeadSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100).optional(),
  description: optionalText(500).optional(),
});

const feeStructureQuerySchema = z.object({
  classId: z.string().min(1, "Class is required"),
  academicYearId: z.string().min(1, "Academic year is required"),
});

const feeStructureItemSchema = z.object({
  feeHeadId: z.string().min(1, "Fee head is required"),
  amount: moneySchema,
  dueDate: inputDateSchema,
});

const saveFeeStructureSchema = z.object({
  classId: z.string().min(1, "Class is required"),
  academicYearId: z.string().min(1, "Academic year is required"),
  items: z
    .array(feeStructureItemSchema)
    .max(100)
    .superRefine((items, ctx) => {
      const seen = new Set<string>();

      items.forEach((item, index) => {
        if (seen.has(item.feeHeadId)) {
          ctx.addIssue({
            code: "custom",
            message: "Duplicate fee head in fee structure",
            path: [index, "feeHeadId"],
          });
        }
        seen.add(item.feeHeadId);
      });
    }),
});

const duesQuerySchema = z.object({
  classId: z.string().min(1).optional(),
  sectionId: z.string().min(1).optional(),
  search: z.string().trim().max(100).optional(),
});

const createFeePaymentSchema = z.object({
  enrollmentId: z.string().min(1, "Enrollment is required"),
  amount: moneySchema,
  mode: paymentModeSchema,
  remarks: optionalText(500).optional(),
});

const listFeePaymentsQuerySchema = z.object({
  from: queryDateSchema,
  to: queryDateSchema,
  mode: paymentModeSchema.optional(),
  classId: z.string().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const listFeeHeadsHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const feeHeads = await listFeeHeads(schoolId);
    res.json({ data: feeHeads });
  },
);

export const createFeeHeadHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const input = parseInput(createFeeHeadSchema, req.body);
    const feeHead = await createFeeHead(schoolId, input);
    res.status(201).json({ data: feeHead });
  },
);

export const updateFeeHeadHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const { id } = parseInput(idParamSchema, req.params);
    const input = parseInput(updateFeeHeadSchema, req.body);
    const feeHead = await updateFeeHead(schoolId, id, input);
    res.json({ data: feeHead });
  },
);

export const deleteFeeHeadHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const { id } = parseInput(idParamSchema, req.params);
    const result = await deleteFeeHead(schoolId, id);
    res.json({ data: result });
  },
);

export const getFeeStructureHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const { classId, academicYearId } = parseInput(
      feeStructureQuerySchema,
      req.query,
    );
    const structure = await getFeeStructure(
      schoolId,
      classId,
      academicYearId,
    );
    res.json({ data: structure });
  },
);

export const saveFeeStructureHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const input = parseInput(saveFeeStructureSchema, req.body);
    const structure = await saveFeeStructure(schoolId, input);
    res.json({ data: structure });
  },
);

export const listDuesHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const filters = parseInput(duesQuerySchema, req.query);
    const dues = await listDues(schoolId, filters);
    res.json({ data: dues });
  },
);

export const createFeePaymentHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const user = getAuthUser(req);
    const input = parseInput(createFeePaymentSchema, req.body);
    const payment = await createFeePayment(
      user.schoolId,
      user.id,
      input,
    );
    res.status(201).json({ data: payment });
  },
);

export const listFeePaymentsHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const filters = parseInput(listFeePaymentsQuerySchema, req.query);
    const payments = await listFeePayments(schoolId, filters);
    res.json({ data: payments });
  },
);

export const getFeeReceiptHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { schoolId } = getAuthUser(req);
    const { id } = parseInput(idParamSchema, req.params);
    const receipt = await getFeeReceipt(schoolId, id);
    res.json({ data: receipt });
  },
);
