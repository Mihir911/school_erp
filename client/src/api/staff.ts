import { apiGet, apiPatch, apiPost } from "./client";

export type StaffRole = "TEACHER" | "ACCOUNTANT";

export type StaffMember = {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  isActive: boolean;
  createdAt: string;
};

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

export function fetchStaff(): Promise<StaffMember[]> {
  return apiGet<StaffMember[]>("/api/staff");
}

export function createStaff(input: CreateStaffInput): Promise<StaffMember> {
  return apiPost<StaffMember>("/api/staff", input);
}

export function updateStaff(
  id: string,
  input: UpdateStaffInput,
): Promise<StaffMember> {
  return apiPatch<StaffMember>(`/api/staff/${encodeURIComponent(id)}`, input);
}

export function setStaffStatus(
  id: string,
  isActive: boolean,
): Promise<StaffMember> {
  return apiPatch<StaffMember>(
    `/api/staff/${encodeURIComponent(id)}/status`,
    { isActive },
  );
}

export function resetStaffPassword(
  id: string,
  password: string,
): Promise<{ success: boolean }> {
  return apiPost<{ success: boolean }>(
    `/api/staff/${encodeURIComponent(id)}/reset-password`,
    { password },
  );
}
