import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/app-error.js";
import { isUniqueConstraintError } from "../utils/prisma-errors.js";

export type StudentStatus = "ACTIVE" | "LEFT" | "TRANSFERRED";

export type ListStudentsFilters = {
  search?: string;
  classId?: string;
  sectionId?: string;
  status?: StudentStatus;
  page: number;
  pageSize: number;
};

export type CreateStudentInput = {
  admissionNo: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: Date | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  address?: string | null;
  sectionId: string;
  rollNo?: number | null;
};

export type UpdateStudentInput = {
  admissionNo?: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: Date | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  address?: string | null;
  sectionId?: string;
  rollNo?: number | null;
};

const listSelect = {
  id: true,
  rollNo: true,
  academicYear: { select: { id: true, name: true } },
  student: {
    select: {
      id: true,
      admissionNo: true,
      firstName: true,
      lastName: true,
      dateOfBirth: true,
      guardianName: true,
      guardianPhone: true,
      address: true,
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
} as const;

const profileSelect = {
  id: true,
  admissionNo: true,
  firstName: true,
  lastName: true,
  dateOfBirth: true,
  guardianName: true,
  guardianPhone: true,
  address: true,
  status: true,
} as const;

const currentEnrollmentSelect = {
  id: true,
  rollNo: true,
  academicYear: { select: { id: true, name: true } },
  section: {
    select: {
      id: true,
      name: true,
      class: { select: { id: true, name: true } },
    },
  },
} as const;

type ListRow = Prisma.EnrollmentGetPayload<{ select: typeof listSelect }>;
type CurrentEnrollmentRow = Prisma.EnrollmentGetPayload<{
  select: typeof currentEnrollmentSelect;
}>;

function getCurrentAcademicYear(schoolId: string) {
  return prisma.academicYear.findFirst({
    where: { schoolId, isActive: true },
    select: { id: true, name: true },
    orderBy: { startDate: "desc" },
  });
}

function toListStudent(row: ListRow) {
  return {
    id: row.student.id,
    admissionNo: row.student.admissionNo,
    firstName: row.student.firstName,
    lastName: row.student.lastName,
    dateOfBirth: row.student.dateOfBirth,
    guardianName: row.student.guardianName,
    guardianPhone: row.student.guardianPhone,
    address: row.student.address,
    status: row.student.status,
    currentEnrollment: {
      id: row.id,
      rollNo: row.rollNo,
      academicYear: row.academicYear,
      class: row.section.class,
      section: { id: row.section.id, name: row.section.name },
    },
  };
}

function toEnrollmentSummary(row: CurrentEnrollmentRow) {
  return {
    id: row.id,
    rollNo: row.rollNo,
    academicYear: row.academicYear,
    class: row.section.class,
    section: { id: row.section.id, name: row.section.name },
  };
}

function uniqueConstraintFields(error: unknown): string[] {
  if (!isUniqueConstraintError(error)) return [];

  const meta = (error as { meta?: unknown }).meta;
  const fields: string[] = [];

  const push = (value: unknown) => {
    if (typeof value === "string") {
      fields.push(value);
      return;
    }

    if (Array.isArray(value)) {
      for (const item of value) push(item);
    }
  };

  if (typeof meta === "object" && meta !== null) {
    const record = meta as {
      target?: unknown;
      driverAdapterError?: {
        cause?: {
          originalMessage?: unknown;
          constraint?: { index?: unknown; fields?: unknown };
        };
      };
    };

    push(record.target);

    const cause = record.driverAdapterError?.cause;
    push(cause?.constraint?.index);
    push(cause?.constraint?.fields);
    push(cause?.originalMessage);
  }

  return fields;
}

function throwStudentWriteError(error: unknown): never {
  if (!isUniqueConstraintError(error)) throw error;

  const constraint = uniqueConstraintFields(error).join(" ").toLowerCase();

  if (constraint.includes("admissionno")) {
    throw new AppError(
      409,
      "A student with this admission number already exists",
      "ADMISSION_NO_EXISTS",
    );
  }

  if (constraint.includes("rollno")) {
    throw new AppError(
      409,
      "This roll number is already used in the selected section",
      "ROLL_NO_TAKEN",
    );
  }

  throw new AppError(
    409,
    "Student details conflict with an existing record",
    "STUDENT_CONFLICT",
  );
}

async function ensureSectionBelongsToSchool(
  schoolId: string,
  sectionId: string,
) {
  const section = await prisma.section.findFirst({
    where: { id: sectionId, schoolId },
    select: { id: true },
  });

  if (!section) {
    throw new AppError(
      400,
      "Selected section does not exist",
      "INVALID_SECTION",
    );
  }
}

async function ensureStudentExists(schoolId: string, id: string) {
  const student = await prisma.student.findFirst({
    where: { id, schoolId },
    select: { id: true },
  });

  if (!student) {
    throw new AppError(404, "Student not found", "STUDENT_NOT_FOUND");
  }
}

export async function listStudents(
  schoolId: string,
  filters: ListStudentsFilters,
) {
  const currentYear = await getCurrentAcademicYear(schoolId);

  if (!currentYear) {
    return {
      academicYear: null,
      students: [],
      pagination: {
        page: filters.page,
        pageSize: filters.pageSize,
        total: 0,
        totalPages: 0,
      },
    };
  }

  const where: Prisma.EnrollmentWhereInput = {
    schoolId,
    academicYearId: currentYear.id,
  };

  if (filters.sectionId) where.sectionId = filters.sectionId;
  if (filters.classId) where.section = { classId: filters.classId };

  const studentWhere: Prisma.StudentWhereInput = {};

  if (filters.status) studentWhere.status = filters.status;

  if (filters.search) {
    studentWhere.OR = [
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
    ];
  }

  if (Object.keys(studentWhere).length > 0) {
    where.student = studentWhere;
  }

  const [rows, total] = await Promise.all([
    prisma.enrollment.findMany({
      where,
      select: listSelect,
      orderBy: { student: { admissionNo: "asc" } },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.enrollment.count({ where }),
  ]);

  return {
    academicYear: currentYear,
    students: rows.map(toListStudent),
    pagination: {
      page: filters.page,
      pageSize: filters.pageSize,
      total,
      totalPages: Math.ceil(total / filters.pageSize),
    },
  };
}

export async function getStudentProfile(schoolId: string, id: string) {
  const student = await prisma.student.findFirst({
    where: { id, schoolId },
    select: profileSelect,
  });

  if (!student) {
    throw new AppError(404, "Student not found", "STUDENT_NOT_FOUND");
  }

  const currentYear = await getCurrentAcademicYear(schoolId);
  const enrollment =
    currentYear === null
      ? null
      : await prisma.enrollment.findFirst({
          where: {
            schoolId,
            studentId: id,
            academicYearId: currentYear.id,
          },
          select: currentEnrollmentSelect,
        });

  if (!currentYear || !enrollment) {
    return {
      ...student,
      currentEnrollment: null,
      attendance: {
        totalDays: 0,
        present: 0,
        absent: 0,
        leave: 0,
        halfDay: 0,
        presentPercentage: 0,
        records: [],
      },
      fees: {
        total: "0.00",
        paid: "0.00",
        due: "0.00",
        paymentCount: 0,
        structure: [],
        payments: [],
      },
    };
  }

  const [
    attendanceGroups,
    attendanceRecords,
    feeStructureRows,
    feeStructureSum,
    paymentRows,
    paymentSum,
  ] = await Promise.all([
    prisma.attendance.groupBy({
      by: ["status"],
      where: { schoolId, enrollmentId: enrollment.id },
      _count: { _all: true },
    }),
    prisma.attendance.findMany({
      where: { schoolId, enrollmentId: enrollment.id },
      select: {
        id: true,
        date: true,
        status: true,
        remarks: true,
      },
      orderBy: { date: "desc" },
      take: 10,
    }),
    prisma.feeStructure.findMany({
      where: {
        schoolId,
        classId: enrollment.section.class.id,
        academicYearId: currentYear.id,
      },
      select: {
        id: true,
        amount: true,
        dueDate: true,
        feeHead: { select: { name: true } },
      },
      orderBy: { feeHead: { name: "asc" } },
    }),
    prisma.feeStructure.aggregate({
      where: {
        schoolId,
        classId: enrollment.section.class.id,
        academicYearId: currentYear.id,
      },
      _sum: { amount: true },
    }),
    prisma.feePayment.findMany({
      where: { schoolId, enrollmentId: enrollment.id },
      select: {
        id: true,
        amount: true,
        paidOn: true,
        mode: true,
        receiptNo: true,
        remarks: true,
      },
      orderBy: { paidOn: "desc" },
      take: 10,
    }),
    prisma.feePayment.aggregate({
      where: { schoolId, enrollmentId: enrollment.id },
      _sum: { amount: true },
      _count: { _all: true },
    }),
  ]);

  const countByStatus = new Map<string, number>();
  for (const group of attendanceGroups) {
    countByStatus.set(group.status, group._count._all);
  }

  const present = countByStatus.get("PRESENT") ?? 0;
  const absent = countByStatus.get("ABSENT") ?? 0;
  const leave = countByStatus.get("LEAVE") ?? 0;
  const halfDay = countByStatus.get("HALF_DAY") ?? 0;
  const totalDays = present + absent + leave + halfDay;
  const presentPercentage =
    totalDays === 0
      ? 0
      : Math.round(
          ((present + halfDay * 0.5) / totalDays) * 1000,
        ) / 10;

  const totalFee =
    feeStructureSum._sum.amount ?? new Prisma.Decimal("0");
  const totalPaid = paymentSum._sum.amount ?? new Prisma.Decimal("0");
  const outstanding = totalFee.minus(totalPaid);
  const due = outstanding.isNegative()
    ? new Prisma.Decimal("0")
    : outstanding;

  return {
    ...student,
    currentEnrollment: toEnrollmentSummary(enrollment),
    attendance: {
      totalDays,
      present,
      absent,
      leave,
      halfDay,
      presentPercentage,
      records: attendanceRecords,
    },
    fees: {
      total: totalFee.toFixed(2),
      paid: totalPaid.toFixed(2),
      due: due.toFixed(2),
      paymentCount: paymentSum._count._all,
      structure: feeStructureRows.map((row) => ({
        id: row.id,
        name: row.feeHead.name,
        amount: row.amount.toFixed(2),
        dueDate: row.dueDate,
      })),
      payments: paymentRows.map((row) => ({
        id: row.id,
        amount: row.amount.toFixed(2),
        paidOn: row.paidOn,
        mode: row.mode,
        receiptNo: row.receiptNo,
        remarks: row.remarks,
      })),
    },
  };
}

export async function createStudent(
  schoolId: string,
  input: CreateStudentInput,
) {
  const currentYear = await getCurrentAcademicYear(schoolId);

  if (!currentYear) {
    throw new AppError(
      400,
      "Set a current academic year before adding students",
      "NO_CURRENT_ACADEMIC_YEAR",
    );
  }

  await ensureSectionBelongsToSchool(schoolId, input.sectionId);

  try {
    return await prisma.$transaction(async (tx) => {
      const student = await tx.student.create({
        data: {
          schoolId,
          admissionNo: input.admissionNo,
          firstName: input.firstName,
          lastName: input.lastName,
          dateOfBirth: input.dateOfBirth ?? null,
          guardianName: input.guardianName ?? null,
          guardianPhone: input.guardianPhone ?? null,
          address: input.address ?? null,
          status: "ACTIVE",
        },
        select: { id: true },
      });

      await tx.enrollment.create({
        data: {
          schoolId,
          studentId: student.id,
          sectionId: input.sectionId,
          academicYearId: currentYear.id,
          rollNo: input.rollNo ?? null,
        },
      });

      return student;
    });
  } catch (error) {
    throwStudentWriteError(error);
  }
}

export async function updateStudent(
  schoolId: string,
  id: string,
  input: UpdateStudentInput,
) {
  await ensureStudentExists(schoolId, id);

  if (input.sectionId !== undefined) {
    await ensureSectionBelongsToSchool(schoolId, input.sectionId);
  }

  const currentYear = await getCurrentAcademicYear(schoolId);

  if (input.sectionId !== undefined && !currentYear) {
    throw new AppError(
      400,
      "Set a current academic year before assigning a section",
      "NO_CURRENT_ACADEMIC_YEAR",
    );
  }

  const data: {
    admissionNo?: string;
    firstName?: string;
    lastName?: string;
    dateOfBirth?: Date | null;
    guardianName?: string | null;
    guardianPhone?: string | null;
    address?: string | null;
  } = {};

  if (input.admissionNo !== undefined) data.admissionNo = input.admissionNo;
  if (input.firstName !== undefined) data.firstName = input.firstName;
  if (input.lastName !== undefined) data.lastName = input.lastName;
  if (input.dateOfBirth !== undefined) data.dateOfBirth = input.dateOfBirth;
  if (input.guardianName !== undefined) {
    data.guardianName = input.guardianName;
  }
  if (input.guardianPhone !== undefined) {
    data.guardianPhone = input.guardianPhone;
  }
  if (input.address !== undefined) data.address = input.address;

  try {
    await prisma.$transaction(async (tx) => {
      if (Object.keys(data).length > 0) {
        await tx.student.update({ where: { id }, data });
      }

      if (input.sectionId !== undefined && currentYear) {
        const enrollment = await tx.enrollment.findFirst({
          where: {
            schoolId,
            studentId: id,
            academicYearId: currentYear.id,
          },
          select: { id: true },
        });

        if (enrollment) {
          await tx.enrollment.update({
            where: { id: enrollment.id },
            data: {
              sectionId: input.sectionId,
              ...(input.rollNo !== undefined
                ? { rollNo: input.rollNo }
                : {}),
            },
          });
        } else {
          await tx.enrollment.create({
            data: {
              schoolId,
              studentId: id,
              sectionId: input.sectionId,
              academicYearId: currentYear.id,
              rollNo: input.rollNo ?? null,
            },
          });
        }
      } else if (input.rollNo !== undefined) {
        if (!currentYear) {
          throw new AppError(
            400,
            "Set a current academic year before updating roll numbers",
            "NO_CURRENT_ACADEMIC_YEAR",
          );
        }

        const enrollment = await tx.enrollment.findFirst({
          where: {
            schoolId,
            studentId: id,
            academicYearId: currentYear.id,
          },
          select: { id: true },
        });

        if (!enrollment) {
          throw new AppError(
            400,
            "Student has no current enrollment to update",
            "NO_CURRENT_ENROLLMENT",
          );
        }

        await tx.enrollment.update({
          where: { id: enrollment.id },
          data: { rollNo: input.rollNo },
        });
      }
    });
  } catch (error) {
    throwStudentWriteError(error);
  }
}

export async function setStudentStatus(
  schoolId: string,
  id: string,
  status: StudentStatus,
) {
  await ensureStudentExists(schoolId, id);

  return prisma.student.update({
    where: { id },
    data: { status },
    select: { id: true, status: true },
  });
}
