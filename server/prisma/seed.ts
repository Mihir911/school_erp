import "dotenv/config";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";
import type {
  AttendanceStatus,
  PaymentMode,
  Role,
  StudentStatus,
} from "../src/generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const PASSWORD = "Demo@1234";
const FORCE = process.argv.includes("--force");
const SCHOOL_NAME = "Demo Public School";
const ACADEMIC_YEAR = "2026-27";
const STUDENTS_PER_SECTION = 25;
const SCHOOL_DAYS = 60;
const ACADEMIC_START = Date.UTC(2026, 3, 1);
const ACADEMIC_END = Date.UTC(2027, 2, 31);

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(20261210);
const randInt = (min: number, max: number) =>
  Math.floor(rng() * (max - min + 1)) + min;
const pick = <T,>(items: readonly T[]): T =>
  items[Math.floor(rng() * items.length)]!;
const pad = (value: number, length: number) =>
  String(value).padStart(length, "0");

function utcDate(year: number, monthIndex: number, day: number): Date {
  return new Date(Date.UTC(year, monthIndex, day));
}

function lastSchoolDays(count: number, from: Date): Date[] {
  const days: Date[] = [];
  const cursor = utcDate(
    from.getUTCFullYear(),
    from.getUTCMonth(),
    from.getUTCDate(),
  );

  while (days.length < count) {
    if (cursor.getUTCDay() !== 0) {
      days.push(new Date(cursor));
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return days.reverse();
}

const maleFirstNames = [
  "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Reyansh", "Krishna",
  "Ishaan", "Rudra", "Kabir", "Aryan", "Rohan", "Karan", "Devansh", "Yash",
  "Harsh", "Nikhil", "Siddharth", "Manish", "Rahul", "Amit", "Suresh",
  "Anil", "Vikram", "Sanjay", "Deepak", "Ravi", "Ajay", "Pranav", "Kunal",
] as const;

const femaleFirstNames = [
  "Aadhya", "Anaya", "Diya", "Ira", "Myra", "Sara", "Anika", "Navya",
  "Kiara", "Riya", "Priya", "Neha", "Pooja", "Sneha", "Kavya", "Aditi",
  "Meera", "Tanvi", "Isha", "Nisha", "Rekha", "Sunita", "Anjali", "Divya",
  "Shreya", "Aarohi", "Saanvi", "Pari", "Kritika", "Radhika",
] as const;

const surnames = [
  "Sharma", "Verma", "Gupta", "Singh", "Patel", "Mehta", "Joshi", "Nair",
  "Iyer", "Reddy", "Rao", "Deshmukh", "Kulkarni", "Chatterjee", "Banerjee",
  "Mukherjee", "Kapoor", "Malhotra", "Chauhan", "Yadav", "Mishra", "Pandey",
  "Agarwal", "Bhatt", "Menon",
] as const;

const streetNames = [
  "MG", "Nehru", "Gandhi", "Park", "Lake", "Station", "School", "Market",
  "Temple", "Garden",
] as const;

const cities = [
  { city: "Mumbai", state: "Maharashtra", pin: "400058", localities: ["Andheri West", "Bandra East", "Powai", "Dadar"] },
  { city: "Delhi", state: "Delhi", pin: "110024", localities: ["Lajpat Nagar", "Rohini", "Saket", "Karol Bagh"] },
  { city: "Bengaluru", state: "Karnataka", pin: "560041", localities: ["Jayanagar", "Whitefield", "Indiranagar", "HSR Layout"] },
  { city: "Hyderabad", state: "Telangana", pin: "500081", localities: ["Gachibowli", "Kukatpally", "Banjara Hills", "Madhapur"] },
  { city: "Pune", state: "Maharashtra", pin: "411045", localities: ["Baner", "Kothrud", "Viman Nagar", "Hinjewadi"] },
  { city: "Chennai", state: "Tamil Nadu", pin: "600042", localities: ["Velachery", "Adyar", "Anna Nagar", "T Nagar"] },
  { city: "Kolkata", state: "West Bengal", pin: "700091", localities: ["Salt Lake", "New Town", "Ballygunge", "Behala"] },
  { city: "Ahmedabad", state: "Gujarat", pin: "380015", localities: ["Satellite", "Bopal", "Maninagar", "Vastrapur"] },
];

const teacherNames = [
  "Sunita Rao",
  "Vikram Singh",
  "Priya Nair",
  "Arjun Mehta",
  "Kavita Joshi",
  "Rahul Deshmukh",
  "Meera Iyer",
  "Sanjay Gupta",
];

async function wipeExistingData() {
  await prisma.$transaction([
    prisma.feePayment.deleteMany(),
    prisma.attendance.deleteMany(),
    prisma.enrollment.deleteMany(),
    prisma.feeStructure.deleteMany(),
    prisma.feeHead.deleteMany(),
    prisma.section.deleteMany(),
    prisma.class.deleteMany(),
    prisma.academicYear.deleteMany(),
    prisma.student.deleteMany(),
    prisma.user.deleteMany(),
    prisma.school.deleteMany(),
  ]);
}

async function main() {
  const existingUsers = await prisma.user.count();

  if (existingUsers > 0 && !FORCE) {
    console.error(`Seed aborted: ${existingUsers} user(s) already exist.`);
    console.error(
      "Re-run with --force to wipe existing data and reseed:\n" +
        "  npx tsx prisma/seed.ts --force\n" +
        "  (or: npm run seed -- --force)",
    );
    process.exitCode = 1;
    return;
  }

  if (FORCE) {
    console.log("--force supplied: wiping existing data…");
    await wipeExistingData();
  }

  const schoolId = randomUUID();
  const academicYearId = randomUUID();
  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  const adminId = randomUUID();
  const accountantId = randomUUID();
  const teacherIds = teacherNames.map(() => randomUUID());

  const users = [
    {
      id: adminId,
      schoolId,
      name: "Anita Sharma",
      email: "admin@demo.school",
      passwordHash,
      role: "ADMIN" as Role,
    },
    {
      id: accountantId,
      schoolId,
      name: "Rakesh Verma",
      email: "accounts@demo.school",
      passwordHash,
      role: "ACCOUNTANT" as Role,
    },
    ...teacherNames.map((name, index) => ({
      id: teacherIds[index]!,
      schoolId,
      name,
      email: `teacher${index + 1}@demo.school`,
      passwordHash,
      role: "TEACHER" as Role,
    })),
  ];

  const classInfo = Array.from({ length: 10 }, (_, index) => ({
    id: randomUUID(),
    number: index + 1,
  }));

  const classesData = classInfo.map((item) => ({
    id: item.id,
    schoolId,
    name: `Class ${item.number}`,
  }));

  type SectionInfo = {
    id: string;
    classId: string;
    classNumber: number;
    classTeacherId: string;
  };

  const sectionInfo: SectionInfo[] = [];
  const sectionsData: {
    id: string;
    schoolId: string;
    classId: string;
    name: string;
    classTeacherId: string;
  }[] = [];

  let teacherCursor = 0;
  for (const classroom of classInfo) {
    for (const sectionName of ["A", "B"]) {
      const id = randomUUID();
      const classTeacherId =
        teacherIds[teacherCursor % teacherIds.length]!;
      teacherCursor += 1;

      sectionInfo.push({
        id,
        classId: classroom.id,
        classNumber: classroom.number,
        classTeacherId,
      });
      sectionsData.push({
        id,
        schoolId,
        classId: classroom.id,
        name: sectionName,
        classTeacherId,
      });
    }
  }

  const studentsData: {
    id: string;
    schoolId: string;
    admissionNo: string;
    firstName: string;
    lastName: string;
    dateOfBirth: Date;
    guardianName: string;
    guardianPhone: string;
    address: string;
    status: StudentStatus;
  }[] = [];

  const enrollmentsData: {
    id: string;
    schoolId: string;
    studentId: string;
    sectionId: string;
    academicYearId: string;
    rollNo: number;
  }[] = [];

  type EnrollmentMeta = {
    id: string;
    classId: string;
    classTeacherId: string;
  };
  const enrollmentMeta: EnrollmentMeta[] = [];

  let admissionCounter = 0;
  let phoneCounter = 0;

  for (const section of sectionInfo) {
    for (let rollNo = 1; rollNo <= STUDENTS_PER_SECTION; rollNo++) {
      const isBoy = rng() < 0.5;
      const firstName = pick(isBoy ? maleFirstNames : femaleFirstNames);
      const lastName = pick(surnames);
      const studentId = randomUUID();

      admissionCounter += 1;
      phoneCounter += 1;

      const age = 5 + section.classNumber + (rng() < 0.2 ? 1 : 0);
      const dateOfBirth = utcDate(
        2026 - age,
        randInt(0, 11),
        randInt(1, 28),
      );

      const location = pick(cities);
      const address =
        `${randInt(1, 250)}, ${pick(streetNames)} Road, ` +
        `${pick(location.localities)}, ${location.city}, ` +
        `${location.state} ${location.pin}`;

      studentsData.push({
        id: studentId,
        schoolId,
        admissionNo: `ADM-2026-${pad(admissionCounter, 4)}`,
        firstName,
        lastName,
        dateOfBirth,
        guardianName: `${pick(maleFirstNames)} ${lastName}`,
        guardianPhone: `90000 ${pad(phoneCounter, 5)}`,
        address,
        status: "ACTIVE" as StudentStatus,
      });

      const enrollmentId = randomUUID();
      enrollmentsData.push({
        id: enrollmentId,
        schoolId,
        studentId,
        sectionId: section.id,
        academicYearId,
        rollNo,
      });
      enrollmentMeta.push({
        id: enrollmentId,
        classId: section.classId,
        classTeacherId: section.classTeacherId,
      });
    }
  }

  const feeHeadInfo = [
    { id: randomUUID(), name: "Tuition" },
    { id: randomUUID(), name: "Transport" },
    { id: randomUUID(), name: "Exam" },
  ];

  const feeHeadsData = feeHeadInfo.map((head) => ({
    id: head.id,
    schoolId,
    name: head.name,
  }));

  const feeStructureDueDate = utcDate(2026, 3, 15);
  const feeStructuresData: {
    id: string;
    schoolId: string;
    classId: string;
    academicYearId: string;
    feeHeadId: string;
    amount: string;
    dueDate: Date;
  }[] = [];
  const totalByClassId = new Map<string, number>();

  for (const classroom of classInfo) {
    const level = classroom.number;
    const lines = [
      { head: feeHeadInfo[0]!, amount: 10000 + (level - 1) * 1500 },
      { head: feeHeadInfo[1]!, amount: 3000 + (level - 1) * 200 },
      { head: feeHeadInfo[2]!, amount: 1000 + (level - 1) * 100 },
    ];

    let total = 0;
    for (const line of lines) {
      total += line.amount;
      feeStructuresData.push({
        id: randomUUID(),
        schoolId,
        classId: classroom.id,
        academicYearId,
        feeHeadId: line.head.id,
        amount: line.amount.toFixed(2),
        dueDate: feeStructureDueDate,
      });
    }
    totalByClassId.set(classroom.id, total);
  }

  const schoolDays = lastSchoolDays(SCHOOL_DAYS, new Date());
  const attendanceData: {
    id: string;
    schoolId: string;
    enrollmentId: string;
    date: Date;
    status: AttendanceStatus;
    markedById: string;
  }[] = [];
  let presentCount = 0;

  for (const meta of enrollmentMeta) {
    const isLowAttendance = rng() < 0.05;
    const hasCluster = rng() < 0.18;
    const clusterStart = randInt(0, SCHOOL_DAYS - 6);
    const clusterLength = randInt(3, 6);
    const baseAbsence = isLowAttendance ? 0.34 : 0.055;

    for (let dayIndex = 0; dayIndex < schoolDays.length; dayIndex++) {
      const inCluster =
        hasCluster &&
        dayIndex >= clusterStart &&
        dayIndex < clusterStart + clusterLength;
      const isAbsent = inCluster || rng() < baseAbsence;

      let status: AttendanceStatus;
      if (isAbsent) {
        const roll = rng();
        status = roll < 0.8 ? "ABSENT" : roll < 0.92 ? "LEAVE" : "HALF_DAY";
      } else {
        status = "PRESENT";
        presentCount += 1;
      }

      attendanceData.push({
        id: randomUUID(),
        schoolId,
        enrollmentId: meta.id,
        date: schoolDays[dayIndex]!,
        status,
        markedById: meta.classTeacherId,
      });
    }
  }

  const shuffledEnrollments = [...enrollmentMeta];
  for (let i = shuffledEnrollments.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffledEnrollments[i], shuffledEnrollments[j]] = [
      shuffledEnrollments[j]!,
      shuffledEnrollments[i]!,
    ];
  }

  const payingEnrollments = shuffledEnrollments.slice(
    0,
    Math.round(shuffledEnrollments.length * 0.7),
  );

  const paymentEnd = Math.min(Date.now(), ACADEMIC_END);
  const feePaymentsData: {
    id: string;
    schoolId: string;
    enrollmentId: string;
    amount: string;
    paidOn: Date;
    mode: PaymentMode;
    receiptNo: string;
    collectedById: string;
    remarks: string;
  }[] = [];

  let receiptCounter = 0;

  for (const meta of payingEnrollments) {
    const total = totalByClassId.get(meta.classId) ?? 0;
    if (total <= 0) continue;

    const isFullPayment = rng() < 0.6;
    const amount = isFullPayment
      ? total
      : Math.round(total * (0.35 + rng() * 0.35) * 100) / 100;

    const randomTimestamp =
      ACADEMIC_START + Math.floor(rng() * (paymentEnd - ACADEMIC_START));
    const rawPaidOn = new Date(randomTimestamp);
    const paidOn = utcDate(
      rawPaidOn.getUTCFullYear(),
      rawPaidOn.getUTCMonth(),
      rawPaidOn.getUTCDate(),
    );

    const modeRoll = rng();
    const mode: PaymentMode =
      modeRoll < 0.5 ? "CASH" : modeRoll < 0.85 ? "UPI" : "CHEQUE";

    receiptCounter += 1;

    feePaymentsData.push({
      id: randomUUID(),
      schoolId,
      enrollmentId: meta.id,
      amount: amount.toFixed(2),
      paidOn,
      mode,
      receiptNo: `RCPT-2026-${pad(receiptCounter, 4)}`,
      collectedById: rng() < 0.85 ? accountantId : adminId,
      remarks: isFullPayment ? "Full payment" : "Partial payment",
    });
  }

  await prisma.school.create({
    data: { id: schoolId, name: SCHOOL_NAME },
  });

  await prisma.academicYear.create({
    data: {
      id: academicYearId,
      schoolId,
      name: ACADEMIC_YEAR,
      startDate: utcDate(2026, 3, 1),
      endDate: utcDate(2027, 2, 31),
      isActive: true,
    },
  });

  await prisma.user.createMany({ data: users });
  await prisma.class.createMany({ data: classesData });
  await prisma.section.createMany({ data: sectionsData });
  await prisma.student.createMany({ data: studentsData });
  await prisma.enrollment.createMany({ data: enrollmentsData });
  await prisma.feeHead.createMany({ data: feeHeadsData });
  await prisma.feeStructure.createMany({ data: feeStructuresData });

  const ATTENDANCE_BATCH = 5000;
  for (let i = 0; i < attendanceData.length; i += ATTENDANCE_BATCH) {
    await prisma.attendance.createMany({
      data: attendanceData.slice(i, i + ATTENDANCE_BATCH),
    });
  }

  await prisma.feePayment.createMany({ data: feePaymentsData });

  const presentPercent = (
    (presentCount / attendanceData.length) *
    100
  ).toFixed(1);

  console.log("\nSeed complete!");
  console.log(`School:        ${SCHOOL_NAME}`);
  console.log(`Academic year: ${ACADEMIC_YEAR} (current)`);
  console.log(
    `Users:         ${users.length} (1 admin, 1 accountant, ${teacherNames.length} teachers)`,
  );
  console.log(
    `Classes:       ${classesData.length} (Sections: ${sectionsData.length}, Students: ${studentsData.length})`,
  );
  console.log(
    `Attendance:    ${attendanceData.length} records over ${SCHOOL_DAYS} school days (${presentPercent}% present)`,
  );
  console.log(
    `Fee payments:  ${feePaymentsData.length} (RCPT-2026-0001 … RCPT-2026-${pad(receiptCounter, 4)})`,
  );

  console.log("\nDemo login credentials — password: " + PASSWORD);
  console.log("  Admin       admin@demo.school");
  console.log("  Accountant  accounts@demo.school");
  for (let i = 0; i < teacherNames.length; i++) {
    console.log(`  Teacher     teacher${i + 1}@demo.school`);
  }
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
