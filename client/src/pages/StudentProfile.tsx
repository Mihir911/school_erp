import {
  ArrowLeft,
  CheckCircle2,
  Pencil,
  UserCog,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import type { StudentStatus } from "@/api/students";
import { StudentDialog } from "@/components/admin/StudentDialog";
import { StudentStatusDialog } from "@/components/admin/StudentStatusDialog";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/common/QueryState";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/hooks/use-auth";
import { useClasses, useSections } from "@/hooks/use-classes";
import {
  useSetStudentStatus,
  useStudent,
  useUpdateStudent,
} from "@/hooks/use-students";
import { getErrorMessage } from "@/lib/errors";
import { formatCurrency, formatDate } from "@/lib/format";
import {
  STUDENT_STATUS_LABELS,
  studentStatusVariant,
} from "@/lib/student-status";
import { cn } from "@/lib/utils";

type ProfileTab = "details" | "attendance" | "fees";

const TABS: { key: ProfileTab; label: string }[] = [
  { key: "details", label: "Details" },
  { key: "attendance", label: "Attendance" },
  { key: "fees", label: "Fees" },
];

const ATTENDANCE_LABELS: Record<string, string> = {
  PRESENT: "Present",
  ABSENT: "Absent",
  LEAVE: "Leave",
  HALF_DAY: "Half day",
};

function attendanceVariant(
  status: string,
): "secondary" | "outline" | "destructive" {
  if (status === "PRESENT") return "secondary";
  if (status === "ABSENT") return "destructive";
  return "outline";
}

function DetailItem({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm">{children || "—"}</dd>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "destructive";
}) {
  return (
    <Card size="sm">
      <CardContent>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p
          className={cn(
            "mt-1 text-lg font-semibold",
            tone === "destructive" && "text-destructive",
          )}
        >
          {value}
        </p>
        {hint ? (
          <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function StudentProfile() {
  const { id } = useParams();
  const studentId = id ?? "";
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [activeTab, setActiveTab] = useState<ProfileTab>("details");
  const [editOpen, setEditOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const studentQuery = useStudent(studentId);
  const classesQuery = useClasses();
  const sectionsQuery = useSections();
  const updateStudent = useUpdateStudent();
  const setStudentStatus = useSetStudentStatus();

  async function handleStatusChange(status: StudentStatus) {
    if (!studentQuery.data) return;

    const name = `${studentQuery.data.firstName} ${studentQuery.data.lastName}`;

    try {
      await setStudentStatus.mutateAsync({ id: studentId, status });
      setStatusOpen(false);
      setNotice(
        `${name} marked ${STUDENT_STATUS_LABELS[status].toLowerCase()}.`,
      );
    } catch {
      // The dialog displays the mutation error.
    }
  }

  async function handleUpdate(
    targetId: string,
    input: Parameters<typeof updateStudent.mutateAsync>[0]["input"],
  ) {
    await updateStudent.mutateAsync({ id: targetId, input });
    setNotice("Student updated.");
  }

  if (!studentId) {
    return (
      <ErrorState message="Student not found" onRetry={undefined} />
    );
  }

  if (studentQuery.isPending) {
    return <LoadingState label="Loading student..." />;
  }

  if (studentQuery.isError) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to="/students">
            <ArrowLeft />
            Back to students
          </Link>
        </Button>
        <ErrorState
          message={getErrorMessage(
            studentQuery.error,
            "Unable to load student",
          )}
          onRetry={() => void studentQuery.refetch()}
        />
      </div>
    );
  }

  const student = studentQuery.data;

  return (
    <div className="space-y-6">
      <Button asChild variant="outline" size="sm">
        <Link to="/students">
          <ArrowLeft />
          Back to students
        </Link>
      </Button>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {student.firstName} {student.lastName}
            </h1>
            <Badge variant={studentStatusVariant(student.status)}>
              {STUDENT_STATUS_LABELS[student.status]}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {student.admissionNo}
            {student.currentEnrollment
              ? ` · ${student.currentEnrollment.class.name} · ${student.currentEnrollment.section.name}`
              : " · No current enrollment"}
          </p>
        </div>

        {isAdmin ? (
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditOpen(true)}
            >
              <Pencil />
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStatusOpen(true)}
            >
              <UserCog />
              Change status
            </Button>
          </div>
        ) : null}
      </div>

      {notice ? (
        <Alert>
          <CheckCircle2 />
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>{notice}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setNotice(null)}
            >
              Dismiss
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="border-b">
        <div
          role="tablist"
          aria-label="Student profile sections"
          className="flex gap-1"
        >
          {TABS.map((tab) => (
            <button
              key={tab.key}
              id={`student-tab-${tab.key}`}
              role="tab"
              type="button"
              aria-selected={activeTab === tab.key}
              aria-controls={`student-panel-${tab.key}`}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors",
                activeTab === tab.key
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div
        role="tabpanel"
        id={`student-panel-${activeTab}`}
        aria-labelledby={`student-tab-${activeTab}`}
      >
        {activeTab === "details" ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Personal details</CardTitle>
                <CardDescription>
                  Contact and profile information.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <DetailItem label="Admission number">
                    {student.admissionNo}
                  </DetailItem>
                  <DetailItem label="Date of birth">
                    {student.dateOfBirth
                      ? formatDate(student.dateOfBirth)
                      : null}
                  </DetailItem>
                  <DetailItem label="Guardian name">
                    {student.guardianName}
                  </DetailItem>
                  <DetailItem label="Guardian phone">
                    {student.guardianPhone}
                  </DetailItem>
                  <DetailItem
                    label="Address"
                    className="sm:col-span-2"
                  >
                    {student.address}
                  </DetailItem>
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Current enrollment</CardTitle>
                <CardDescription>
                  Class and section for the current academic year.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {student.currentEnrollment ? (
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <DetailItem label="Academic year">
                      {student.currentEnrollment.academicYear.name}
                    </DetailItem>
                    <DetailItem label="Class">
                      {student.currentEnrollment.class.name}
                    </DetailItem>
                    <DetailItem label="Section">
                      {student.currentEnrollment.section.name}
                    </DetailItem>
                    <DetailItem label="Roll number">
                      {student.currentEnrollment.rollNo}
                    </DetailItem>
                  </dl>
                ) : (
                  <EmptyState
                    title="No current enrollment"
                    description="This student is not enrolled in the current academic year."
                  />
                )}
              </CardContent>
            </Card>
          </div>
        ) : null}

        {activeTab === "attendance" ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <SummaryCard
                label="Total days"
                value={student.attendance.totalDays}
              />
              <SummaryCard
                label="Present"
                value={student.attendance.present}
              />
              <SummaryCard
                label="Absent"
                value={student.attendance.absent}
              />
              <SummaryCard
                label="Leave"
                value={student.attendance.leave}
              />
              <SummaryCard
                label="Half day"
                value={student.attendance.halfDay}
              />
              <SummaryCard
                label="Attendance"
                value={`${student.attendance.presentPercentage}%`}
                hint="Present + half day"
              />
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Recent attendance</CardTitle>
                <CardDescription>
                  Latest attendance records for the current enrollment.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {student.attendance.records.length === 0 ? (
                  <EmptyState
                    title="No attendance records"
                    description="Attendance has not been marked yet."
                  />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Remarks</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {student.attendance.records.map((record) => (
                        <TableRow key={record.id}>
                          <TableCell>{formatDate(record.date)}</TableCell>
                          <TableCell>
                            <Badge
                              variant={attendanceVariant(record.status)}
                            >
                              {ATTENDANCE_LABELS[record.status] ??
                                record.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {record.remarks ?? "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        ) : null}

        {activeTab === "fees" ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <SummaryCard
                label="Total fee"
                value={formatCurrency(student.fees.total)}
              />
              <SummaryCard
                label="Paid"
                value={formatCurrency(student.fees.paid)}
              />
              <SummaryCard
                label="Due"
                value={formatCurrency(student.fees.due)}
                tone="destructive"
              />
              <SummaryCard
                label="Payments"
                value={student.fees.paymentCount}
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Fee structure</CardTitle>
                  <CardDescription>
                    Fees applicable to this student's class.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {student.fees.structure.length === 0 ? (
                    <EmptyState
                      title="No fee structure"
                      description="No fees are configured for this class yet."
                    />
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Fee head</TableHead>
                          <TableHead>Due date</TableHead>
                          <TableHead className="text-right">
                            Amount
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {student.fees.structure.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell>{item.name}</TableCell>
                            <TableCell>
                              {formatDate(item.dueDate)}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatCurrency(item.amount)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent payments</CardTitle>
                  <CardDescription>
                    Latest fee payments for the current enrollment.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {student.fees.payments.length === 0 ? (
                    <EmptyState
                      title="No payments yet"
                      description="No fee payments have been recorded."
                    />
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Receipt</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Mode</TableHead>
                          <TableHead className="text-right">
                            Amount
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {student.fees.payments.map((payment) => (
                          <TableRow key={payment.id}>
                            <TableCell>
                              <p>{payment.receiptNo}</p>
                              {payment.remarks ? (
                                <p className="text-xs text-muted-foreground">
                                  {payment.remarks}
                                </p>
                              ) : null}
                            </TableCell>
                            <TableCell>
                              {formatDate(payment.paidOn)}
                            </TableCell>
                            <TableCell>{payment.mode}</TableCell>
                            <TableCell className="text-right">
                              {formatCurrency(payment.amount)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        ) : null}
      </div>

      {isAdmin ? (
        <>
          <StudentDialog
            open={editOpen}
            onOpenChange={setEditOpen}
            student={student}
            classes={classesQuery.data ?? []}
            sections={sectionsQuery.data ?? []}
            onUpdate={handleUpdate}
            isSubmitting={updateStudent.isPending}
          />

          <StudentStatusDialog
            open={statusOpen}
            onOpenChange={setStatusOpen}
            studentName={`${student.firstName} ${student.lastName}`}
            currentStatus={student.status}
            onConfirm={handleStatusChange}
            isPending={setStudentStatus.isPending}
            error={
              setStudentStatus.error
                ? getErrorMessage(setStudentStatus.error)
                : null
            }
          />
        </>
      ) : null}
    </div>
  );
}
