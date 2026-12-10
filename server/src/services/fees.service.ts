import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import { amountInIndianWords } from "../utils/amount-in-words.js";
import { AppError } from "../utils/app-error.js";
import { todayInSchoolTimeZone } from "../utils/date-only.js";
import { isUniqueConstraintError } from "../utils/prisma-errors.js";

export type FeeHeadInput = {
  name: string;
  description?: string | null;
};

export type UpdateFeeHeadInput = {
  name?: string;
  description?: string | null;
};

export type FeeStructureItemInput = {
  feeHeadId: string;
  amount: string;
  dueDate?: Date | null;
};

export type SaveFeeStructureInput = {
  classId: string;
  academicYearId: string;
  items: FeeStructureItemInput[];
};

export type ListDuesFilters = {
  classId?: string;
  sectionId?: string;
  search?: string;
};

export type CreateFeePaymentInput = {
  enrollmentId: string;
  amount: string;
  mode: "CASH" | "UPI" | "CHEQUE";
  remarks?: string | null;
};

export type ListFeePaymentsFilters = {
  from?: Date;
  to?: Date;
  mode?: "CASH" | "UPI" | "CHEQUE";
  classId?: string;
  page: number;
  pageSize: number;
};

const ZERO = new Prisma.Decimal("0");

const feeHeadSelect = {
  id: true,
  name: true,
  description: true,
  createdAt: true,
} as const;

const structureHeadSelect = {
  id: true,
  name: true,
  description: true,
} as const;

const paymentEnrollmentSelect = {
  id: true,
  rollNo: true,
  student: {
    select: {
      id: true,
      admissionNo: true,
      firstName: true,
      lastName: true,
      status: true,
    },
  },
  section: {
    select: {
      id: true,
      name: true,
      class: { select: { id: true, name: true } },
    },
  },
  academicYear: { select: { id: true, name: true } },
} as const;

const paymentSelect = {
  id: true,
  amount: true,
  paidOn: true,
  mode: true,
  receiptNo: true,
  remarks: true,
  collectedById: true,
  enrollment: { select: paymentEnrollmentSelect },
  collectedBy: { select: { id: true, name: true } },
} as const;

type PaymentRow = Prisma.FeePaymentGetPayload<{
  select: typeof paymentSelect;
}>;

type PaymentEnrollment = Prisma.EnrollmentGetPayload<{
  select: typeof paymentEnrollmentSelect;
}>;

function money(value: string): Prisma.Decimal {
  return new Prisma.Decimal(value).toDecimalPlaces(2);
}

function normalizeDescription(value: string | null | undefined) {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

function toPaymentSummary(row: PaymentRow) {
  return {
    id: row.id,
    amount: row.amount.toFixed(2),
    paidOn: row.paidOn,
    mode: row.mode,
    receiptNo: row.receiptNo,
    remarks: row.remarks,
    collectedById: row.collectedById,
    collectedBy: row.collectedBy,
    enrollmentId: row.enrollment.id,
    student: row.enrollment.student,
    class: row.enrollment.section.class,
    section: {
      id: row.enrollment.section.id,
      name: row.enrollment.section.name,
    },
    rollNo: row.enrollment.rollNo,
    academicYear: row.enrollment.academicYear,
  };
}

function throwFeeHeadWriteError(error: unknown): never {
  if (isUniqueConstraintError(error)) {
    throw new AppError(
      409,
      "A fee head with this name already exists",
      "FEE_HEAD_EXISTS",
    );
  }

  throw error;
}

async function ensureFeeHeadExists(schoolId: string, id: string) {
  const feeHead = await prisma.feeHead.findFirst({
    where: { id, schoolId },
    select: { id: true },
  });

  if (!feeHead) {
    throw new AppError(404, "Fee head not found", "FEE_HEAD_NOT_FOUND");
  }
}

async function ensureClassAndYear(
  schoolId: string,
  classId: string,
  academicYearId: string,
) {
  const [schoolClass, academicYear] = await Promise.all([
    prisma.class.findFirst({
      where: { id: classId, schoolId },
      select: { id: true, name: true },
    }),
    prisma.academicYear.findFirst({
      where: { id: academicYearId, schoolId },
      select: { id: true, name: true },
    }),
  ]);

  if (!schoolClass) {
    throw new AppError(400, "Selected class does not exist", "INVALID_CLASS");
  }

  if (!academicYear) {
    throw new AppError(
      400,
      "Selected academic year does not exist",
      "INVALID_ACADEMIC_YEAR",
    );
  }

  return { schoolClass, academicYear };
}

export function listFeeHeads(schoolId: string) {
  return prisma.feeHead.findMany({
    where: { schoolId },
    select: feeHeadSelect,
    orderBy: { name: "asc" },
  });
}

export async function createFeeHead(
  schoolId: string,
  input: FeeHeadInput,
) {
  try {
    return await prisma.feeHead.create({
      data: {
        schoolId,
        name: input.name,
        description: normalizeDescription(input.description),
      },
      select: feeHeadSelect,
    });
  } catch (error) {
    throwFeeHeadWriteError(error);
  }
}

export async function updateFeeHead(
  schoolId: string,
  id: string,
  input: UpdateFeeHeadInput,
) {
  await ensureFeeHeadExists(schoolId, id);

  const data: { name?: string; description?: string | null } = {};

  if (input.name !== undefined) data.name = input.name;
  if (input.description !== undefined) {
    data.description = normalizeDescription(input.description);
  }

  try {
    return await prisma.feeHead.update({
      where: { id },
      data,
      select: feeHeadSelect,
    });
  } catch (error) {
    throwFeeHeadWriteError(error);
  }
}

export async function deleteFeeHead(schoolId: string, id: string) {
  await ensureFeeHeadExists(schoolId, id);

  const structureCount = await prisma.feeStructure.count({
    where: { schoolId, feeHeadId: id },
  });

  if (structureCount > 0) {
    throw new AppError(
      409,
      "This fee head is used in a fee structure and cannot be deleted",
      "FEE_HEAD_IN_USE",
    );
  }

  await prisma.feeHead.delete({ where: { id } });

  return { success: true };
}

export async function getFeeStructure(
  schoolId: string,
  classId: string,
  academicYearId: string,
) {
  const { schoolClass, academicYear } = await ensureClassAndYear(
    schoolId,
    classId,
    academicYearId,
  );

  const [heads, structures] = await Promise.all([
    prisma.feeHead.findMany({
      where: { schoolId },
      select: structureHeadSelect,
      orderBy: { name: "asc" },
    }),
    prisma.feeStructure.findMany({
      where: { schoolId, classId, academicYearId },
      select: {
        id: true,
        feeHeadId: true,
        amount: true,
        dueDate: true,
      },
    }),
  ]);

  const structureByHead = new Map(
    structures.map((row) => [row.feeHeadId, row]),
  );

  let total = ZERO;

  const items = heads.map((head) => {
    const row = structureByHead.get(head.id);

    if (row) total = total.plus(row.amount);

    return {
      feeHeadId: head.id,
      name: head.name,
      description: head.description,
      amount: row?.amount.toFixed(2) ?? "0.00",
      dueDate: row?.dueDate ?? null,
      structureId: row?.id ?? null,
    };
  });

  return {
    class: schoolClass,
    academicYear,
    items,
    total: total.toFixed(2),
  };
}

export async function saveFeeStructure(
  schoolId: string,
  input: SaveFeeStructureInput,
) {
  await ensureClassAndYear(schoolId, input.classId, input.academicYearId);

  const seen = new Set<string>();

  for (const item of input.items) {
    if (seen.has(item.feeHeadId)) {
      throw new AppError(
        400,
        "Fee structure contains a duplicate fee head",
        "DUPLICATE_FEE_HEAD",
      );
    }
    seen.add(item.feeHeadId);
  }

  if (input.items.length > 0) {
    const heads = await prisma.feeHead.findMany({
      where: {
        schoolId,
        id: { in: input.items.map((item) => item.feeHeadId) },
      },
      select: { id: true },
    });

    if (heads.length !== input.items.length) {
      throw new AppError(
        400,
        "One or more fee heads do not exist",
        "INVALID_FEE_HEAD",
      );
    }
  }

  const activeItems = input.items.map((item) => {
    const amount = money(item.amount);

    if (amount.isNegative()) {
      throw new AppError(400, "Fee amount cannot be negative", "INVALID_AMOUNT");
    }

    if (amount.gt(0) && !item.dueDate) {
      throw new AppError(
        400,
        `Due date is required for fee head ${item.feeHeadId}`,
        "DUE_DATE_REQUIRED",
      );
    }

    return { ...item, amount };
  });

  const activeStructureItems = activeItems.filter((item) => item.amount.gt(0));

  await prisma.$transaction(async (tx) => {
    await tx.feeStructure.deleteMany({
      where: {
        schoolId,
        classId: input.classId,
        academicYearId: input.academicYearId,
        ...(activeStructureItems.length > 0
          ? {
              feeHeadId: {
                notIn: activeStructureItems.map((item) => item.feeHeadId),
              },
            }
          : {}),
      },
    });

    for (const item of activeStructureItems) {
      await tx.feeStructure.upsert({
        where: {
          classId_academicYearId_feeHeadId: {
            classId: input.classId,
            academicYearId: input.academicYearId,
            feeHeadId: item.feeHeadId,
          },
        },
        update: {
          amount: item.amount,
          dueDate: item.dueDate as Date,
        },
        create: {
          schoolId,
          classId: input.classId,
          academicYearId: input.academicYearId,
          feeHeadId: item.feeHeadId,
          amount: item.amount,
          dueDate: item.dueDate as Date,
        },
      });
    }
  });

  return getFeeStructure(schoolId, input.classId, input.academicYearId);
}

export async function listDues(
  schoolId: string,
  filters: ListDuesFilters,
) {
  const currentYear = await prisma.academicYear.findFirst({
    where: { schoolId, isActive: true },
    select: { id: true, name: true },
    orderBy: { startDate: "desc" },
  });

  if (!currentYear) {
    return {
      academicYear: null,
      pendingTotal: "0.00",
      students: [],
    };
  }

  const where: Prisma.EnrollmentWhereInput = {
    schoolId,
    academicYearId: currentYear.id,
  };

  if (filters.sectionId) where.sectionId = filters.sectionId;
  if (filters.classId) where.section = { classId: filters.classId };

  if (filters.search) {
    where.student = {
      OR: [
        {
          firstName: {
            contains: filters.search,
            mode: "insensitive",
          },
        },
        {
          lastName: {
            contains: filters.search,
            mode: "insensitive",
          },
        },
        {
          admissionNo: {
            contains: filters.search,
            mode: "insensitive",
          },
        },
      ],
    };
  }

  const enrollments = await prisma.enrollment.findMany({
    where,
    select: {
      id: true,
      rollNo: true,
      student: {
        select: {
          id: true,
          admissionNo: true,
          firstName: true,
          lastName: true,
          status: true,
        },
      },
      section: {
        select: {
          id: true,
          name: true,
          class: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: [
      { section: { class: { name: "asc" } } },
      { section: { name: "asc" } },
      { rollNo: "asc" },
      { student: { admissionNo: "asc" } },
    ],
  });

  if (enrollments.length === 0) {
    return {
      academicYear: currentYear,
      pendingTotal: "0.00",
      students: [],
    };
  }

  const classIds = [
    ...new Set(enrollments.map((row) => row.section.class.id)),
  ];
  const enrollmentIds = enrollments.map((row) => row.id);

  const [feeGroups, paymentGroups] = await Promise.all([
    prisma.feeStructure.groupBy({
      by: ["classId"],
      where: {
        schoolId,
        academicYearId: currentYear.id,
        classId: { in: classIds },
      },
      _sum: { amount: true },
    }),
    prisma.feePayment.groupBy({
      by: ["enrollmentId"],
      where: { schoolId, enrollmentId: { in: enrollmentIds } },
      _sum: { amount: true },
    }),
  ]);

  const feeByClass = new Map(
    feeGroups.map((row) => [
      row.classId,
      row._sum.amount ?? ZERO,
    ]),
  );
  const paidByEnrollment = new Map(
    paymentGroups.map((row) => [
      row.enrollmentId,
      row._sum.amount ?? ZERO,
    ]),
  );

  let pendingTotal = ZERO;

  const students = enrollments.map((row) => {
    const totalFee = feeByClass.get(row.section.class.id) ?? ZERO;
    const totalPaid = paidByEnrollment.get(row.id) ?? ZERO;
    const outstanding = totalFee.minus(totalPaid);
    const due = outstanding.isNegative() ? ZERO : outstanding;

    pendingTotal = pendingTotal.plus(due);

    return {
      enrollmentId: row.id,
      rollNo: row.rollNo,
      student: row.student,
      class: row.section.class,
      section: { id: row.section.id, name: row.section.name },
      totalFee: totalFee.toFixed(2),
      totalPaid: totalPaid.toFixed(2),
      due: due.toFixed(2),
    };
  });

  return {
    academicYear: currentYear,
    pendingTotal: pendingTotal.toFixed(2),
    students,
  };
}

export async function createFeePayment(
  schoolId: string,
  collectedById: string,
  input: CreateFeePaymentInput,
) {
  const amount = money(input.amount);

  if (amount.lte(0)) {
    throw new AppError(
      400,
      "Payment amount must be greater than zero",
      "INVALID_AMOUNT",
    );
  }

  return prisma.$transaction(async (tx) => {
    const currentYear = await tx.academicYear.findFirst({
      where: { schoolId, isActive: true },
      select: { id: true, name: true, startDate: true },
      orderBy: { startDate: "desc" },
    });

    if (!currentYear) {
      throw new AppError(
        400,
        "Set a current academic year before collecting fees",
        "NO_CURRENT_ACADEMIC_YEAR",
      );
    }

    const enrollment = await tx.enrollment.findFirst({
      where: {
        id: input.enrollmentId,
        schoolId,
        academicYearId: currentYear.id,
      },
      select: paymentEnrollmentSelect,
    });

    if (!enrollment) {
      throw new AppError(
        400,
        "Select a valid student enrollment for the current academic year",
        "INVALID_ENROLLMENT",
      );
    }

    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`fee-enrollment:${schoolId}:${enrollment.id}`}, 0))`;

    const feeSum = await tx.feeStructure.aggregate({
      where: {
        schoolId,
        classId: enrollment.section.class.id,
        academicYearId: currentYear.id,
      },
      _sum: { amount: true },
    });
    const paymentSum = await tx.feePayment.aggregate({
      where: { schoolId, enrollmentId: enrollment.id },
      _sum: { amount: true },
    });

    const totalFee = feeSum._sum.amount ?? ZERO;
    const totalPaid = paymentSum._sum.amount ?? ZERO;
    const outstanding = totalFee.minus(totalPaid);
    const due = outstanding.isNegative() ? ZERO : outstanding;

    if (amount.gt(due)) {
      throw new AppError(
        400,
        `Payment exceeds the pending due of Rs. ${due.toFixed(2)}`,
        "AMOUNT_EXCEEDS_DUE",
      );
    }

    const receiptPrefix = `RCPT-${currentYear.startDate.getUTCFullYear()}-`;

    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`fee-receipt:${schoolId}:${receiptPrefix}`}, 0))`;

    const latestPayment = await tx.feePayment.findFirst({
      where: {
        schoolId,
        receiptNo: { startsWith: receiptPrefix },
      },
      select: { receiptNo: true },
      orderBy: { receiptNo: "desc" },
    });

    const lastSequence = latestPayment
      ? Number(latestPayment.receiptNo.slice(receiptPrefix.length))
      : 0;
    const nextSequence = Number.isInteger(lastSequence)
      ? lastSequence + 1
      : 1;

    if (nextSequence > 9999) {
      throw new AppError(
        409,
        "Receipt number sequence is exhausted for this year",
        "RECEIPT_SEQUENCE_EXHAUSTED",
      );
    }

    const receiptNo = `${receiptPrefix}${String(nextSequence).padStart(4, "0")}`;

    const payment = await tx.feePayment.create({
      data: {
        schoolId,
        enrollmentId: enrollment.id,
        amount,
        paidOn: todayInSchoolTimeZone(),
        mode: input.mode,
        receiptNo,
        collectedById,
        remarks: normalizeDescription(input.remarks),
      },
      select: {
        id: true,
        amount: true,
        paidOn: true,
        mode: true,
        receiptNo: true,
        remarks: true,
        collectedById: true,
      },
    });

    return {
      ...payment,
      amount: payment.amount.toFixed(2),
      enrollmentId: enrollment.id,
      student: enrollment.student,
      class: enrollment.section.class,
      section: {
        id: enrollment.section.id,
        name: enrollment.section.name,
      },
      rollNo: enrollment.rollNo,
      academicYear: enrollment.academicYear,
    };
  });
}

export async function listFeePayments(
  schoolId: string,
  filters: ListFeePaymentsFilters,
) {
  if (filters.from && filters.to && filters.from > filters.to) {
    throw new AppError(
      400,
      "Start date must be on or before end date",
      "INVALID_DATE_RANGE",
    );
  }

  const where: Prisma.FeePaymentWhereInput = { schoolId };

  if (filters.from || filters.to) {
    where.paidOn = {
      ...(filters.from ? { gte: filters.from } : {}),
      ...(filters.to ? { lte: filters.to } : {}),
    };
  }

  if (filters.mode) where.mode = filters.mode;

  if (filters.classId) {
    where.enrollment = { section: { classId: filters.classId } };
  }

  const [rows, total] = await Promise.all([
    prisma.feePayment.findMany({
      where,
      select: paymentSelect,
      orderBy: [{ paidOn: "desc" }, { createdAt: "desc" }],
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.feePayment.count({ where }),
  ]);

  return {
    payments: rows.map(toPaymentSummary),
    pagination: {
      page: filters.page,
      pageSize: filters.pageSize,
      total,
      totalPages: Math.ceil(total / filters.pageSize),
    },
  };
}

export async function getFeeReceipt(schoolId: string, id: string) {
  const payment = await prisma.feePayment.findFirst({
    where: { id, schoolId },
    select: {
      ...paymentSelect,
      school: { select: { name: true } },
    },
  });

  if (!payment) {
    throw new AppError(404, "Payment not found", "PAYMENT_NOT_FOUND");
  }

  return {
    ...toPaymentSummary(payment),
    school: payment.school,
    amountInWords: amountInIndianWords(payment.amount),
  };
}
