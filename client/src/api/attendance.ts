import { apiGet, apiPost } from "./client";

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LEAVE" | "HALF_DAY";

export type AttendanceStudent = {
  id: string;
  admissionNo: string;
  firstName: string;
  lastName: string;
  status: "ACTIVE" | "LEFT" | "TRANSFERRED";
};

export type AttendanceSection = {
  id: string;
  name: string;
  class: { id: string; name: string };
  classTeacher: { id: string; name: string } | null;
};

export type AttendanceSheetRecord = {
  enrollmentId: string;
  rollNo: number | null;
  student: AttendanceStudent;
  status: AttendanceStatus | null;
  remarks: string | null;
};

export type AttendanceSheet = {
  section: AttendanceSection;
  date: string;
  records: AttendanceSheetRecord[];
};

export type SaveAttendanceRecord = {
  enrollmentId: string;
  status: AttendanceStatus;
};

export type SaveAttendanceInput = {
  sectionId: string;
  date: string;
  records: SaveAttendanceRecord[];
};

export type SaveAttendanceResult = {
  section: AttendanceSection;
  date: string;
  saved: number;
};

export type AttendanceReportStudent = {
  enrollmentId: string;
  rollNo: number | null;
  student: AttendanceStudent;
  present: number;
  absent: number;
  leave: number;
  halfDay: number;
  totalDays: number;
  percentage: number;
  isBelowThreshold: boolean;
};

export type AttendanceReport = {
  section: AttendanceSection;
  month: string;
  threshold: number;
  students: AttendanceReportStudent[];
};

function sectionDateQuery(sectionId: string, date: string): string {
  const params = new URLSearchParams({ sectionId, date });
  return params.toString();
}

export function fetchAttendanceSheet(
  sectionId: string,
  date: string,
): Promise<AttendanceSheet> {
  return apiGet<AttendanceSheet>(
    `/api/attendance/sheet?${sectionDateQuery(sectionId, date)}`,
  );
}

export function saveAttendanceSheet(
  input: SaveAttendanceInput,
): Promise<SaveAttendanceResult> {
  return apiPost<SaveAttendanceResult>("/api/attendance/sheet", input);
}

export function fetchAttendanceReport(
  sectionId: string,
  month: string,
): Promise<AttendanceReport> {
  const params = new URLSearchParams({ sectionId, month });
  return apiGet<AttendanceReport>(`/api/attendance/report?${params.toString()}`);
}
