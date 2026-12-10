export const ROLES = ["ADMIN", "TEACHER", "ACCOUNTANT"] as const;

export type Role = (typeof ROLES)[number];

export type AuthUser = {
  id: string;
  role: Role;
  schoolId: string;
};

export type AuthUserDetails = AuthUser & {
  name: string;
  email: string;
};
