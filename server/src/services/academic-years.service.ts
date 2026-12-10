import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/app-error.js";
import { isUniqueConstraintError } from "../utils/prisma-errors.js";

const academicYearSelect = {
  id: true,
  name: true,
  startDate: true,
  endDate: true,
  isActive: true,
} as const;

export type CreateAcademicYearInput = {
  name: string;
  startDate: Date;
  endDate: Date;
};

export function listAcademicYears(schoolId: string) {
  return prisma.academicYear.findMany({
    where: { schoolId },
    select: academicYearSelect,
    orderBy: [{ startDate: "desc" }, { name: "asc" }],
  });
}

export async function createAcademicYear(
  schoolId: string,
  input: CreateAcademicYearInput,
) {
  try {
    return await prisma.academicYear.create({
      data: {
        schoolId,
        name: input.name,
        startDate: input.startDate,
        endDate: input.endDate,
      },
      select: academicYearSelect,
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new AppError(
        409,
        "An academic year with this name already exists",
        "ACADEMIC_YEAR_EXISTS",
      );
    }

    throw error;
  }
}

export async function setCurrentAcademicYear(
  schoolId: string,
  id: string,
) {
  return prisma.$transaction(async (tx) => {
    const target = await tx.academicYear.findFirst({
      where: { id, schoolId },
      select: { id: true },
    });

    if (!target) {
      throw new AppError(
        404,
        "Academic year not found",
        "ACADEMIC_YEAR_NOT_FOUND",
      );
    }

    await tx.academicYear.updateMany({
      where: { schoolId, isActive: true, id: { not: id } },
      data: { isActive: false },
    });

    return tx.academicYear.update({
      where: { id },
      data: { isActive: true },
      select: academicYearSelect,
    });
  });
}
