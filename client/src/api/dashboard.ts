import { apiGet } from "./client";
import type { FeePayment } from "./fees";

export type DashboardStudent = {
  id: string;
  admissionNo: string;
  firstName: string;
  lastName: string;
  status: "ACTIVE" | "LEFT" | "TRANSFERRED";
};

export type DashboardPendingStudent = {
  enrollmentId: string;
  student: DashboardStudent;
  class: { id: string; name: string };
  section: { id: string; name: string };
  totalFee: string;
  totalPaid: string;
  due: string;
};

export type LowestAttendanceClass = {
  classId: string;
  className: string;
  present: number;
  absent: number;
  marked: number;
  percentage: number;
};

export type DashboardTodayAttendance = {
  date: string;
  present: number;
  absent: number;
  leave: number;
  halfDay: number;
  marked: number;
  percentage: number;
  lowestClasses: LowestAttendanceClass[];
};

export type DashboardAttendanceTrendPoint = {
  date: string;
  present: number;
  absent: number;
  marked: number;
  percentage: number;
};

export type DashboardMonthlyCollection = {
  month: string;
  collected: string;
};

export type DashboardData = {
  totalStudents: number;
  todayAttendance: DashboardTodayAttendance;
  feesCollectedThisMonth: string;
  totalPending: string;
  topPendingStudents: DashboardPendingStudent[];
  attendanceTrend: DashboardAttendanceTrendPoint[];
  monthlyCollection: DashboardMonthlyCollection[];
  recentPayments: FeePayment[];
};

export function fetchDashboard(): Promise<DashboardData> {
  return apiGet<DashboardData>("/api/dashboard");
}
