import {
  BarChart3,
  CheckCheck,
  CheckCircle2,
  Loader2,
  Save,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import type {
  AttendanceSheet,
  AttendanceStatus,
  SaveAttendanceRecord,
} from "@/api/attendance";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/common/QueryState";
import { FormError } from "@/components/common/FormError";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import {
  useAttendanceSheet,
  useSaveAttendance,
} from "@/hooks/use-attendance";
import { useSections } from "@/hooks/use-classes";
import { getErrorMessage } from "@/lib/errors";
import { studentName, todayDateValue } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: {
  value: AttendanceStatus;
  label: string;
  activeClass: string;
}[] = [
  {
    value: "PRESENT",
    label: "Present",
    activeClass:
      "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-600/90",
  },
  {
    value: "ABSENT",
    label: "Absent",
    activeClass: "border-red-600 bg-red-600 text-white hover:bg-red-600/90",
  },
  {
    value: "LEAVE",
    label: "Leave",
    activeClass:
      "border-amber-500 bg-amber-500 text-white hover:bg-amber-500/90",
  },
  {
    value: "HALF_DAY",
    label: "Half day",
    activeClass: "border-sky-600 bg-sky-600 text-white hover:bg-sky-600/90",
  },
];

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: "Present",
  ABSENT: "Absent",
  LEAVE: "Leave",
  HALF_DAY: "Half day",
};

function sectionLabel(section: {
  name: string;
  class: { name: string };
}): string {
  return `${section.class.name} · ${section.name}`;
}

function AttendanceEditor({
  sheet,
  onSaved,
}: {
  sheet: AttendanceSheet;
  onSaved: (message: string) => void;
}) {
  const [statuses, setStatuses] = useState<
    Partial<Record<string, AttendanceStatus>>
  >(() => {
    const next: Partial<Record<string, AttendanceStatus>> = {};
    for (const record of sheet.records) {
      if (record.status) next[record.enrollmentId] = record.status;
    }
    return next;
  });

  const saveAttendance = useSaveAttendance();
  const records = sheet.records;
  const markedCount = records.filter(
    (record) => statuses[record.enrollmentId],
  ).length;
  const unmarkedCount = records.length - markedCount;
  const isSaving = saveAttendance.isPending;
  const canSave = markedCount > 0 && !isSaving;

  function markAllPresent() {
    const next: Partial<Record<string, AttendanceStatus>> = {};
    for (const record of records) {
      next[record.enrollmentId] = "PRESENT";
    }
    setStatuses(next);
  }

  async function handleSave() {
    const attendanceRecords: SaveAttendanceRecord[] = Object.entries(
      statuses,
    ).map(([enrollmentId, status]) => ({
      enrollmentId,
      status: status as AttendanceStatus,
    }));

    if (attendanceRecords.length === 0) return;

    try {
      const result = await saveAttendance.mutateAsync({
        sectionId: sheet.section.id,
        date: sheet.date,
        records: attendanceRecords,
      });
      onSaved(
        `Attendance saved for ${result.saved} ${
          result.saved === 1 ? "student" : "students"
        }.`,
      );
    } catch {
      // The mutation error is rendered below the form.
    }
  }

  return (
    <>
      <FormError
        message={
          saveAttendance.error
            ? getErrorMessage(
                saveAttendance.error,
                "Unable to save attendance",
              )
            : undefined
        }
      />

      <div className="sticky top-2 z-10 flex flex-col gap-3 rounded-xl border bg-background/95 p-3 shadow-sm backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium">
            {markedCount} of {records.length} marked
          </p>
          <p className="text-xs text-muted-foreground">
            {unmarkedCount === 0
              ? "All students have a status."
              : `${unmarkedCount} ${
                  unmarkedCount === 1 ? "student" : "students"
                } still unmarked.`}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            variant="outline"
            onClick={markAllPresent}
            disabled={isSaving}
          >
            <CheckCheck />
            Mark all present
          </Button>
          <Button onClick={handleSave} disabled={!canSave}>
            {isSaving ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Save />
            )}
            Save attendance
          </Button>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {records.map((record) => {
          const status = statuses[record.enrollmentId];

          return (
            <Card key={record.enrollmentId} size="sm">
              <CardHeader>
                <CardTitle>{studentName(record.student)}</CardTitle>
                <CardDescription>
                  Roll no. {record.rollNo ?? "—"} ·{" "}
                  {record.student.admissionNo}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-muted-foreground">
                    Attendance status
                  </span>
                  <Badge
                    variant={
                      status === "ABSENT"
                        ? "destructive"
                        : status
                          ? "secondary"
                          : "outline"
                    }
                  >
                    {status ? STATUS_LABELS[status] : "Unmarked"}
                  </Badge>
                </div>
                <div
                  role="group"
                  aria-label={`Attendance for ${studentName(
                    record.student,
                  )}`}
                  className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                >
                  {STATUS_OPTIONS.map((option) => {
                    const isSelected = status === option.value;

                    return (
                      <Button
                        key={option.value}
                        type="button"
                        variant="outline"
                        aria-pressed={isSelected}
                        disabled={isSaving}
                        className={cn(
                          "h-10",
                          isSelected && option.activeClass,
                        )}
                        onClick={() =>
                          setStatuses((current) => ({
                            ...current,
                            [record.enrollmentId]: option.value,
                          }))
                        }
                      >
                        {option.label}
                      </Button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={!canSave}>
          {isSaving ? <Loader2 className="animate-spin" /> : <Save />}
          Save attendance
        </Button>
      </div>
    </>
  );
}

export function Attendance() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const sectionsQuery = useSections();
  const allSections = sectionsQuery.data ?? [];
  const sections = isAdmin
    ? allSections
    : allSections.filter(
        (section) => section.classTeacher?.id === user?.id,
      );

  const [sectionId, setSectionId] = useState("");
  const [date, setDate] = useState(todayDateValue());
  const [notice, setNotice] = useState<string | null>(null);

  const activeSectionId = sections.some(
    (section) => section.id === sectionId,
  )
    ? sectionId
    : (sections[0]?.id ?? "");

  const sheetQuery = useAttendanceSheet(activeSectionId, date);
  const sheet = sheetQuery.data;

  function handleSectionChange(value: string) {
    setSectionId(value);
    setNotice(null);
  }

  function handleDateChange(value: string) {
    setDate(value);
    setNotice(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Mark attendance
          </h1>
          <p className="text-sm text-muted-foreground">
            Mark daily attendance for students in the current academic year.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/attendance/report">
            <BarChart3 />
            Monthly report
          </Link>
        </Button>
      </div>

      {sectionsQuery.isPending ? (
        <LoadingState label="Loading sections..." />
      ) : sectionsQuery.isError ? (
        <ErrorState
          message={getErrorMessage(
            sectionsQuery.error,
            "Unable to load sections",
          )}
          onRetry={() => void sectionsQuery.refetch()}
        />
      ) : sections.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              title={
                isAdmin ? "No sections yet" : "No sections assigned to you"
              }
              description={
                isAdmin
                  ? "Create classes and sections before marking attendance."
                  : "Ask an administrator to assign you as a class teacher."
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <Card size="sm">
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="attendance-section">Section</Label>
                <Select
                  value={activeSectionId}
                  onValueChange={handleSectionChange}
                >
                  <SelectTrigger
                    id="attendance-section"
                    className="w-full"
                  >
                    <SelectValue placeholder="Select section" />
                  </SelectTrigger>
                  <SelectContent>
                    {sections.map((section) => (
                      <SelectItem key={section.id} value={section.id}>
                        {sectionLabel(section)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="attendance-date">Date</Label>
                <Input
                  id="attendance-date"
                  type="date"
                  value={date}
                  max={todayDateValue()}
                  onChange={(event) =>
                    handleDateChange(event.target.value)
                  }
                />
              </div>
            </CardContent>
          </Card>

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

          {!date ? (
            <Card>
              <CardContent>
                <EmptyState
                  title="Choose a date"
                  description="Select a date to load the attendance sheet."
                />
              </CardContent>
            </Card>
          ) : sheetQuery.isPending ? (
            <LoadingState label="Loading attendance..." />
          ) : sheetQuery.isError ? (
            <ErrorState
              message={getErrorMessage(
                sheetQuery.error,
                "Unable to load attendance",
              )}
              onRetry={() => void sheetQuery.refetch()}
            />
          ) : !sheet ? null : sheet.records.length === 0 ? (
            <Card>
              <CardContent>
                <EmptyState
                  title="No students in this section"
                  description="Students must be enrolled in the current academic year before attendance can be marked."
                />
              </CardContent>
            </Card>
          ) : (
            <AttendanceEditor
              key={`${sheet.section.id}:${sheet.date}`}
              sheet={sheet}
              onSaved={setNotice}
            />
          )}
        </>
      )}
    </div>
  );
}
