import { apiGet, apiPatch, apiPost } from "./client";

export type AcademicYear = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
};

export type CreateAcademicYearInput = {
  name: string;
  startDate: string;
  endDate: string;
};

export function fetchAcademicYears(): Promise<AcademicYear[]> {
  return apiGet<AcademicYear[]>("/api/academic-years");
}

export function createAcademicYear(
  input: CreateAcademicYearInput,
): Promise<AcademicYear> {
  return apiPost<AcademicYear>("/api/academic-years", input);
}

export function setCurrentAcademicYear(id: string): Promise<AcademicYear> {
  return apiPatch<AcademicYear>(
    `/api/academic-years/${encodeURIComponent(id)}/current`,
  );
}
