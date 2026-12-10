import { apiGet, apiPatch, apiPost } from "./client";

export type ClassSummary = {
  id: string;
  name: string;
  sectionCount: number;
};

export type SectionClassTeacher = {
  id: string;
  name: string;
  isActive: boolean;
};

export type Section = {
  id: string;
  name: string;
  class: { id: string; name: string };
  classTeacher: SectionClassTeacher | null;
};

export type CreateSectionInput = {
  classId: string;
  name: string;
  classTeacherId: string | null;
};

export type UpdateSectionInput = {
  classId?: string;
  name?: string;
  classTeacherId?: string | null;
};

export function fetchClasses(): Promise<ClassSummary[]> {
  return apiGet<ClassSummary[]>("/api/classes");
}

export function fetchSections(): Promise<Section[]> {
  return apiGet<Section[]>("/api/sections");
}

export function createSection(input: CreateSectionInput): Promise<Section> {
  return apiPost<Section>("/api/sections", input);
}

export function updateSection(
  id: string,
  input: UpdateSectionInput,
): Promise<Section> {
  return apiPatch<Section>(`/api/sections/${encodeURIComponent(id)}`, input);
}
