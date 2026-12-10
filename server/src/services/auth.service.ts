import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import type { AuthUserDetails } from "../types/auth.js";
import { AppError } from "../utils/app-error.js";

const userIdSelect = {
  id: true,
  schoolId: true,
  role: true,
  name: true,
  email: true,
  isActive: true,
} as const;

function invalidCredentials(): AppError {
  return new AppError(401, "Invalid credentials", "INVALID_CREDENTIALS");
}

export async function authenticate(
  email: string,
  password: string,
): Promise<AuthUserDetails> {
  const user = await prisma.user.findFirst({
    where: { email: email.trim().toLowerCase() },
    select: { ...userIdSelect, passwordHash: true },
  });

  if (!user) {
    throw invalidCredentials();
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches || !user.isActive) {
    throw invalidCredentials();
  }

  return {
    id: user.id,
    schoolId: user.schoolId,
    role: user.role,
    name: user.name,
    email: user.email,
  };
}

export async function getUserById(
  id: string,
  schoolId: string,
): Promise<AuthUserDetails> {
  const user = await prisma.user.findFirst({
    where: { id, schoolId, isActive: true },
    select: userIdSelect,
  });

  if (!user) {
    throw new AppError(401, "Unauthorized", "UNAUTHORIZED");
  }

  return user;
}
