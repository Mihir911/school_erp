import { prisma } from "../lib/prisma.js";
import type { AuthUser } from "../types/auth.js";
import { AppError } from "../utils/app-error.js";

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LEAVE" | "HALF_DAY";

export type SaveAttendanceRecord = {
  enrollmentId: string;
  status: AttendanceStatus;
};

export type SaveAttendanceInput = {
  sectionId: string;
  date: Date;
  records: SaveAttendanceRecord[];
};

const sectionSelect = {
  id: true,
  name: true,
  classTeacherId: true,
  class: { select: { id: true, name: true } },
  classTeacher: { select: { id: true, name: true } },
} as const;

type SectionRow = {
  id: string;
  name: string;
  classTeacherId: string | null;
  class: { id: string; name: string };
  classTeacher: { id: string; name: string } | null;
};

type AttendanceCounts = {
  present: number;
  absent: number;
  leave: number;
  halfDay: number;
};

const LOW_ATTENDANCE_THRESHOLD = 75;

function toSectionSummary(section: SectionRow) {
  return {
    id: section.id,
    name: section.name,
    class: section.class,
    classTeacher: section.classTeacher,
  };
}

function toDateOnlyString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function parseDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function todayInSchoolTimeZone(): Date {
  const value = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  return parseDateOnly(value);
}

function monthRange(month: string): { start: Date; end: Date } {
  const [yearValue, monthValue] = month.split("-");
  const year = Number(yearValue);
  const monthIndex = Number(monthValue) - 1;

  return {
    start: new Date(Date.UTC(year, monthIndex, 1)),
    end: new Date(Date.UTC(year, monthIndex + 1, 1)),
  };
}

function attendancePercentage(counts: AttendanceCounts): number {
  const totalDays =
    counts.present + counts.absent + counts.leave + counts.halfDay;

  if (totalDays === 0) return 0;

  return (
    Math.round(
      ((counts.present + counts.halfDay * 0.5) / totalDays) * 1000,
    ) / 10
  );
}

async function getCurrentAcademicYearId(schoolId: string): Promise<string> {
  const currentYear = await prisma.academicYear.findFirst({
    where: { schoolId, isActive: true },
    select: { id: true },
    orderBy: { startDate: "desc" },
  });

  if (!currentYear) {
    throw new AppError(
      400,
      "Set a current academic year before managing attendance",
      "NO_CURRENT_ACADEMIC_YEAR",
    );
  }

  return currentYear.id;
}

async function getAccessibleSection(
  schoolId: string,
  sectionId: string,
  user: AuthUser,
): Promise<SectionRow> {
  const section = await prisma.section.findFirst({
    where: { id: sectionId, schoolId },
    select: sectionSelect,
  });

  if (!section) {
    throw new AppError(404, "Section not found", "SECTION_NOT_FOUND");
  }

  if (user.role === "TEACHER" && section.classTeacherId !== user.id) {
    throw new AppError(
      403,
      "You can only manage attendance for sections assigned to you",
      "SECTION_FORBIDDEN",
    );
  }

  return section;
}

export async function getAttendanceSheet(
  schoolId: string,
  user: AuthUser,
  sectionId: string,
  date: Date,
) {
  const section = await getAccessibleSection(schoolId, sectionId, user);
  const academicYearId = await getCurrentAcademicYearId(schoolId);

  const enrollments = await prisma.enrollment.findMany({
    where: { schoolId, sectionId, academicYearId },
    select: {
      id: true,
      rollNo: true,
      student: {
        select: {
          id: true,
          admissionNo: true,
          firstName: true,
          lastName: true,
          status: true,
        },
      },
      attendances: {
        where: { schoolId, date },
        select: { id: true, status: true, remarks: true },
        take: 1,
      },
    },
    orderBy: [{ rollNo: "asc" }, { student: { admissionNo: "asc" } }],
  });

  return {
    section: toSectionSummary(section),
    date: toDateOnlyString(date),
    records: enrollments.map((enrollment) => {
      const attendance = enrollment.attendances[0] ?? null;

      return {
        enrollmentId: enrollment.id,
        rollNo: enrollment.rollNo,
        student: enrollment.student,
        status: attendance?.status ?? null,
        remarks: attendance?.remarks ?? null,
      };
    }),
  };
}

export async function saveAttendanceSheet(
  schoolId: string,
  user: AuthUser,
  input: SaveAttendanceInput,
) {
  const section = await getAccessibleSection(
    schoolId,
    input.sectionId,
    user,
  );
  const academicYearId = await getCurrentAcademicYearId(schoolId);
  const today = todayInSchoolTimeZone();

  if (input.date > today) {
    throw new AppError(
      400,
      "Attendance cannot be marked for a future date",
      "FUTURE_DATE",
    );
  }

  const seen = new Set<string>();
  for (const record of input.records) {
    if (seen.has(record.enrollmentId)) {
      throw new AppError(
        400,
        "Attendance records contain a duplicate enrollment",
        "DUPLICATE_ENROLLMENT",
      );
    }
    seen.add(record.enrollmentId);
  }

  const enrollments = await prisma.enrollment.findMany({
    where: {
      schoolId,
      sectionId: input.sectionId,
      academicYearId,
    },
    select: { id: true },
  });
  const allowedEnrollmentIds = new Set(
    enrollments.map((enrollment) => enrollment.id),
  );

  for (const record of input.records) {
    if (!allowedEnrollmentIds.has(record.enrollmentId)) {
      throw new AppError(
        400,
        "One or more students do not belong to the selected section",
        "INVALID_ENROLLMENT",
      );
    }
  }

  await prisma.$transaction(async (tx) => {
    for (const record of input.records) {
      await tx.attendance.upsert({
        where: {
          enrollmentId_date: {
            enrollmentId: record.enrollmentId,
            date: input.date,
          },
        },
        update: {
          status: record.status,
          markedById: user.id,
        },
        create: {
          schoolId,
          enrollmentId: record.enrollmentId,
          date: input.date,
          status: record.status,
          markedById: user.id,
        },
      });
    }
  });

  return {
    section: toSectionSummary(section),
    date: toDateOnlyString(input.date),
    saved: input.records.length,
  };
}

export async function getMonthlyAttendanceReport(
  schoolId: string,
  user: AuthUser,
  sectionId: string,
  month: string,
) {
  const section = await getAccessibleSection(schoolId, sectionId, user);
  const academicYearId = await getCurrentAcademicYearId(schoolId);
  const { start, end } = monthRange(month);

  const enrollments = await prisma.enrollment.findMany({
    where: { schoolId, sectionId, academicYearId },
    select: {
      id: true,
      rollNo: true,
      student: {
        select: {
          id: true,
          admissionNo: true,
          firstName: true,
          lastName: true,
          status: true,
        },
      },
    },
    orderBy: [{ rollNo: "asc" }, { student: { admissionNo: "asc" } }],
  });

  const enrollmentIds = enrollments.map((enrollment) => enrollment.id);
  const groups =
    enrollmentIds.length === 0
      ? []
      : await prisma.attendance.groupBy({
          by: ["enrollmentId", "status"],
          where: {
            schoolId,
            enrollmentId: { in: enrollmentIds },
            date: { gte: start, lt: end },
          },
          _count: { _all: true },
        });

  const countsByEnrollment = new Map<string, AttendanceCounts>();
  for (const enrollmentId of enrollmentIds) {
    countsByEnrollment.set(enrollmentId, {
      present: 0,
      absent: 0,
      leave: 0,
      halfDay: 0,
    });
  }

  for (const group of groups) {
    const counts = countsByEnrollment.get(group.enrollmentId);
    if (!counts) continue;

    switch (group.status) {
      case "PRESENT":
        counts.present = group._count._all;
        break;
      case "ABSENT":
        counts.absent = group._count._all;
        break;
      case "LEAVE":
        counts.leave = group._count._all;
        break;
      case "HALF_DAY":
        counts.halfDay = group._count._all;
        break;
    }
  }

  return {
    section: toSectionSummary(section),
    month,
    threshold: LOW_ATTENDANCE_THRESHOLD,
    students: enrollments.map((enrollment) => {
      const counts = countsByEnrollment.get(enrollment.id) ?? {
        present: 0,
        absent: 0,
        leave: 0,
        halfDay: 0,
      };
      const percentage = attendancePercentage(counts);

      return {
        enrollmentId: enrollment.id,
        rollNo: enrollment.rollNo,
        student: enrollment.student,
        present: counts.present,
        absent: counts.absent,
        leave: counts.leave,
        halfDay: counts.halfDay,
        totalDays:
          counts.present + counts.absent + counts.leave + counts.halfDay,
        percentage,
        isBelowThreshold: percentage < LOW_ATTENDANCE_THRESHOLD,
      };
    }),
  };
}
