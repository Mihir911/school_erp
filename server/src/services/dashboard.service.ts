import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import { toDateOnlyString, todayInSchoolTimeZone } from "../utils/date-only.js";
import { listDues, listFeePayments } from "./fees.service.js";

type AttendanceCounts = {
  present: number;
  absent: number;
  leave: number;
  halfDay: number;
};

type ClassAttendanceRow = AttendanceCounts & {
  classId: string;
  className: string;
};

const ZERO = new Prisma.Decimal("0");
const TREND_DAYS = 7;
const COLLECTION_MONTHS = 6;

function emptyCounts(): AttendanceCounts {
  return { present: 0, absent: 0, leave: 0, halfDay: 0 };
}

function addAttendanceStatus(
  counts: AttendanceCounts,
  status: "PRESENT" | "ABSENT" | "LEAVE" | "HALF_DAY",
) {
  switch (status) {
    case "PRESENT":
      counts.present += 1;
      break;
    case "ABSENT":
      counts.absent += 1;
      break;
    case "LEAVE":
      counts.leave += 1;
      break;
    case "HALF_DAY":
      counts.halfDay += 1;
      break;
  }
}

function markedCount(counts: AttendanceCounts): number {
  return counts.present + counts.absent + counts.leave + counts.halfDay;
}

function attendancePercentage(counts: AttendanceCounts): number {
  const marked = markedCount(counts);

  if (marked === 0) return 0;

  return (
    Math.round(
      ((counts.present + counts.halfDay * 0.5) / marked) * 1000,
    ) / 10
  );
}

function lastSchoolDays(count: number, from: Date): Date[] {
  const days: Date[] = [];
  const cursor = new Date(
    Date.UTC(
      from.getUTCFullYear(),
      from.getUTCMonth(),
      from.getUTCDate(),
    ),
  );

  while (days.length < count) {
    if (cursor.getUTCDay() !== 0) {
      days.push(new Date(cursor));
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return days.reverse();
}

function monthKeys(count: number, from: Date): string[] {
  const keys: string[] = [];

  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const month = new Date(
      Date.UTC(from.getUTCFullYear(), from.getUTCMonth() - offset, 1),
    );
    keys.push(month.toISOString().slice(0, 7));
  }

  return keys;
}

function monthKey(date: Date): string {
  return date.toISOString().slice(0, 7);
}

export async function getDashboard(schoolId: string) {
  const today = todayInSchoolTimeZone();
  const schoolDays = lastSchoolDays(TREND_DAYS, today);
  const months = monthKeys(COLLECTION_MONTHS, today);
  const collectionStart = new Date(`${months[0]}-01T00:00:00.000Z`);
  const collectionEnd = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1),
  );

  const [totalStudents, attendanceRows, trendGroups, dues, recent, payments] =
    await Promise.all([
      prisma.student.count({
        where: { schoolId, status: "ACTIVE" },
      }),
      prisma.attendance.findMany({
        where: { schoolId, date: today },
        select: {
          status: true,
          enrollment: {
            select: {
              section: {
                select: {
                  class: { select: { id: true, name: true } },
                },
              },
            },
          },
        },
      }),
      prisma.attendance.groupBy({
        by: ["date", "status"],
        where: { schoolId, date: { in: schoolDays } },
        _count: { _all: true },
      }),
      listDues(schoolId, {}),
      listFeePayments(schoolId, { page: 1, pageSize: 5 }),
      prisma.feePayment.findMany({
        where: {
          schoolId,
          paidOn: { gte: collectionStart, lt: collectionEnd },
        },
        select: { amount: true, paidOn: true },
      }),
    ]);

  const overall = emptyCounts();
  const byClass = new Map<string, ClassAttendanceRow>();

  for (const row of attendanceRows) {
    addAttendanceStatus(overall, row.status);

    const schoolClass = row.enrollment.section.class;
    const classRow = byClass.get(schoolClass.id) ?? {
      classId: schoolClass.id,
      className: schoolClass.name,
      ...emptyCounts(),
    };

    addAttendanceStatus(classRow, row.status);
    byClass.set(schoolClass.id, classRow);
  }

  const lowestClasses = [...byClass.values()]
    .map((row) => ({
      classId: row.classId,
      className: row.className,
      present: row.present,
      absent: row.absent,
      marked: markedCount(row),
      percentage: attendancePercentage(row),
    }))
    .sort(
      (a, b) => a.percentage - b.percentage || b.marked - a.marked,
    )
    .slice(0, 3);

  const trendCounts = new Map<string, AttendanceCounts>();

  for (const day of schoolDays) {
    trendCounts.set(toDateOnlyString(day), emptyCounts());
  }

  for (const group of trendGroups) {
    const counts = trendCounts.get(toDateOnlyString(group.date));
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

  const attendanceTrend = schoolDays.map((day) => {
    const date = toDateOnlyString(day);
    const counts = trendCounts.get(date) ?? emptyCounts();

    return {
      date,
      present: counts.present,
      absent: counts.absent,
      marked: markedCount(counts),
      percentage: attendancePercentage(counts),
    };
  });

  const monthlyTotals = new Map(
    months.map((month) => [month, ZERO]),
  );

  for (const payment of payments) {
    const key = monthKey(payment.paidOn);
    const current = monthlyTotals.get(key);
    if (current) monthlyTotals.set(key, current.plus(payment.amount));
  }

  const monthlyCollection = months.map((month) => ({
    month,
    collected: (monthlyTotals.get(month) ?? ZERO).toFixed(2),
  }));

  const topPendingStudents = [...dues.students]
    .filter((student) => new Prisma.Decimal(student.due).gt(0))
    .sort((a, b) =>
      new Prisma.Decimal(b.due).comparedTo(new Prisma.Decimal(a.due)),
    )
    .slice(0, 5)
    .map((student) => ({
      enrollmentId: student.enrollmentId,
      student: student.student,
      class: student.class,
      section: student.section,
      totalFee: student.totalFee,
      totalPaid: student.totalPaid,
      due: student.due,
    }));

  return {
    totalStudents,
    todayAttendance: {
      date: toDateOnlyString(today),
      present: overall.present,
      absent: overall.absent,
      leave: overall.leave,
      halfDay: overall.halfDay,
      marked: markedCount(overall),
      percentage: attendancePercentage(overall),
      lowestClasses,
    },
    feesCollectedThisMonth:
      monthlyCollection[monthlyCollection.length - 1]?.collected ?? "0.00",
    totalPending: dues.pendingTotal,
    topPendingStudents,
    attendanceTrend,
    monthlyCollection,
    recentPayments: recent.payments,
  };
}
