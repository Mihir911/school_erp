import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/app-error.js";
import { isUniqueConstraintError } from "../utils/prisma-errors.js";

const sectionSelect = {
  id: true,
  name: true,
  class: { select: { id: true, name: true } },
  classTeacher: { select: { id: true, name: true, isActive: true } },
} as const;

export type CreateSectionInput = {
  classId: string;
  name: string;
  classTeacherId?: string | null;
};

export type UpdateSectionInput = {
  classId?: string;
  name?: string;
  classTeacherId?: string | null;
};

export async function listClasses(schoolId: string) {
  const classes = await prisma.class.findMany({
    where: { schoolId },
    select: {
      id: true,
      name: true,
      _count: { select: { sections: true } },
    },
    orderBy: { name: "asc" },
  });

  return classes.map((item) => ({
    id: item.id,
    name: item.name,
    sectionCount: item._count.sections,
  }));
}

export function listSections(schoolId: string) {
  return prisma.section.findMany({
    where: { schoolId },
    select: sectionSelect,
    orderBy: [{ class: { name: "asc" } }, { name: "asc" }],
  });
}

async function ensureClassExists(schoolId: string, classId: string) {
  const schoolClass = await prisma.class.findFirst({
    where: { id: classId, schoolId },
    select: { id: true },
  });

  if (!schoolClass) {
    throw new AppError(404, "Class not found", "CLASS_NOT_FOUND");
  }
}

async function ensureActiveTeacher(schoolId: string, teacherId: string) {
  const teacher = await prisma.user.findFirst({
    where: {
      id: teacherId,
      schoolId,
      role: "TEACHER",
      isActive: true,
    },
    select: { id: true },
  });

  if (!teacher) {
    throw new AppError(
      400,
      "Class teacher must be an active teacher",
      "INVALID_CLASS_TEACHER",
    );
  }
}

export async function createSection(
  schoolId: string,
  input: CreateSectionInput,
) {
  await ensureClassExists(schoolId, input.classId);

  if (input.classTeacherId) {
    await ensureActiveTeacher(schoolId, input.classTeacherId);
  }

  try {
    return await prisma.section.create({
      data: {
        schoolId,
        classId: input.classId,
        name: input.name,
        classTeacherId: input.classTeacherId ?? null,
      },
      select: sectionSelect,
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new AppError(
        409,
        "A section with this name already exists in this class",
        "SECTION_EXISTS",
      );
    }

    throw error;
  }
}

export async function updateSection(
  schoolId: string,
  id: string,
  input: UpdateSectionInput,
) {
  const existing = await prisma.section.findFirst({
    where: { id, schoolId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(404, "Section not found", "SECTION_NOT_FOUND");
  }

  if (input.classId) {
    await ensureClassExists(schoolId, input.classId);
  }

  if (input.classTeacherId) {
    await ensureActiveTeacher(schoolId, input.classTeacherId);
  }

  const data: {
    name?: string;
    classId?: string;
    classTeacherId?: string | null;
  } = {};

  if (input.name !== undefined) data.name = input.name;
  if (input.classId !== undefined) data.classId = input.classId;
  if (input.classTeacherId !== undefined) {
    data.classTeacherId = input.classTeacherId;
  }

  try {
    return await prisma.section.update({
      where: { id },
      data,
      select: sectionSelect,
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new AppError(
        409,
        "A section with this name already exists in this class",
        "SECTION_EXISTS",
      );
    }

    throw error;
  }
}
