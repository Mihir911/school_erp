import { apiGet, apiPost } from "./client";

export const ROLES = ["ADMIN", "TEACHER", "ACCOUNTANT"] as const;

export type Role = (typeof ROLES)[number];

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  schoolId: string;
};

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Admin",
  TEACHER: "Teacher",
  ACCOUNTANT: "Accountant",
};

export type LoginInput = {
  email: string;
  password: string;
};

export async function getMe(): Promise<AuthUser> {
  const { user } = await apiGet<{ user: AuthUser }>("/api/auth/me");
  return user;
}

export async function loginRequest(input: LoginInput): Promise<AuthUser> {
  const { user } = await apiPost<{ user: AuthUser }>(
    "/api/auth/login",
    input,
  );
  return user;
}

export async function logoutRequest(): Promise<void> {
  await apiPost<{ success: boolean }>("/api/auth/logout");
}
