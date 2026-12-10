import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/app-error.js";
import { isUniqueConstraintError } from "../utils/prisma-errors.js";

export type StaffRole = "TEACHER" | "ACCOUNTANT";

export type CreateStaffInput = {
  name: string;
  email: string;
  role: StaffRole;
  password: string;
};

export type UpdateStaffInput = {
  name?: string;
  email?: string;
  role?: StaffRole;
};

const STAFF_ROLES: StaffRole[] = ["TEACHER", "ACCOUNTANT"];

const staffSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
} as const;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function duplicateEmailError(): AppError {
  return new AppError(
    409,
    "A staff member with this email already exists",
    "STAFF_EMAIL_EXISTS",
  );
}

async function ensureStaffExists(schoolId: string, id: string) {
  const staff = await prisma.user.findFirst({
    where: { id, schoolId, role: { in: STAFF_ROLES } },
    select: { id: true },
  });

  if (!staff) {
    throw new AppError(404, "Staff member not found", "STAFF_NOT_FOUND");
  }
}

export function listStaff(schoolId: string) {
  return prisma.user.findMany({
    where: { schoolId, role: { in: STAFF_ROLES } },
    select: staffSelect,
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });
}

export async function createStaff(
  schoolId: string,
  input: CreateStaffInput,
) {
  const passwordHash = await bcrypt.hash(input.password, 10);

  try {
    return await prisma.user.create({
      data: {
        schoolId,
        name: input.name,
        email: normalizeEmail(input.email),
        role: input.role,
        passwordHash,
      },
      select: staffSelect,
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw duplicateEmailError();
    }

    throw error;
  }
}

export async function updateStaff(
  schoolId: string,
  id: string,
  input: UpdateStaffInput,
) {
  await ensureStaffExists(schoolId, id);

  const data: {
    name?: string;
    email?: string;
    role?: StaffRole;
  } = {};

  if (input.name !== undefined) data.name = input.name;
  if (input.email !== undefined) data.email = normalizeEmail(input.email);
  if (input.role !== undefined) data.role = input.role;

  try {
    return await prisma.user.update({
      where: { id },
      data,
      select: staffSelect,
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw duplicateEmailError();
    }

    throw error;
  }
}

export async function setStaffStatus(
  schoolId: string,
  id: string,
  isActive: boolean,
) {
  await ensureStaffExists(schoolId, id);

  return prisma.user.update({
    where: { id },
    data: { isActive },
    select: staffSelect,
  });
}

export async function resetStaffPassword(
  schoolId: string,
  id: string,
  password: string,
) {
  await ensureStaffExists(schoolId, id);

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.update({
    where: { id },
    data: { passwordHash },
  });
}
