import { apiGet, apiPatch, apiPost, apiPut } from "./client";

export type StudentStatus = "ACTIVE" | "LEFT" | "TRANSFERRED";

export type StudentEnrollmentSummary = {
  id: string;
  rollNo: number | null;
  academicYear: { id: string; name: string };
  class: { id: string; name: string };
  section: { id: string; name: string };
};

export type StudentListItem = {
  id: string;
  admissionNo: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  status: StudentStatus;
  guardianName: string | null;
  guardianPhone: string | null;
  address: string | null;
  currentEnrollment: StudentEnrollmentSummary;
};

export type StudentsPage = {
  academicYear: { id: string; name: string } | null;
  students: StudentListItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export type StudentListFilters = {
  search?: string;
  classId?: string;
  sectionId?: string;
  status?: StudentStatus;
  page?: number;
  pageSize?: number;
};

export type AttendanceRecord = {
  id: string;
  date: string;
  status: "PRESENT" | "ABSENT" | "LEAVE" | "HALF_DAY";
  remarks: string | null;
};

export type FeeStructureItem = {
  id: string;
  name: string;
  amount: string;
  dueDate: string;
};

export type FeePaymentItem = {
  id: string;
  amount: string;
  paidOn: string;
  mode: "CASH" | "UPI" | "CHEQUE";
  receiptNo: string;
  remarks: string | null;
};

export type StudentProfile = {
  id: string;
  admissionNo: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  address: string | null;
  status: StudentStatus;
  currentEnrollment: StudentEnrollmentSummary | null;
  attendance: {
    totalDays: number;
    present: number;
    absent: number;
    leave: number;
    halfDay: number;
    presentPercentage: number;
    records: AttendanceRecord[];
  };
  fees: {
    total: string;
    paid: string;
    due: string;
    paymentCount: number;
    structure: FeeStructureItem[];
    payments: FeePaymentItem[];
  };
};

export type CreateStudentInput = {
  admissionNo: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  address: string | null;
  sectionId: string;
  rollNo: number | null;
};

export type UpdateStudentInput = {
  admissionNo?: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  address?: string | null;
  sectionId?: string;
  rollNo?: number | null;
};

function studentsQuery(filters: StudentListFilters): string {
  const params = new URLSearchParams();

  if (filters.search) params.set("search", filters.search);
  if (filters.classId) params.set("classId", filters.classId);
  if (filters.sectionId) params.set("sectionId", filters.sectionId);
  if (filters.status) params.set("status", filters.status);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.pageSize) params.set("pageSize", String(filters.pageSize));

  const query = params.toString();
  return query ? `?${query}` : "";
}

export function fetchStudents(
  filters: StudentListFilters = {},
): Promise<StudentsPage> {
  return apiGet<StudentsPage>(`/api/students${studentsQuery(filters)}`);
}

export function fetchStudent(id: string): Promise<StudentProfile> {
  return apiGet<StudentProfile>(`/api/students/${encodeURIComponent(id)}`);
}

export function createStudent(
  input: CreateStudentInput,
): Promise<{ id: string }> {
  return apiPost<{ id: string }>("/api/students", input);
}

export function updateStudent(
  id: string,
  input: UpdateStudentInput,
): Promise<{ success: boolean }> {
  return apiPut<{ success: boolean }>(
    `/api/students/${encodeURIComponent(id)}`,
    input,
  );
}

export function setStudentStatus(
  id: string,
  status: StudentStatus,
): Promise<{ id: string; status: StudentStatus }> {
  return apiPatch<{ id: string; status: StudentStatus }>(
    `/api/students/${encodeURIComponent(id)}/status`,
    { status },
  );
}
