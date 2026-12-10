import { CalendarCheck } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/common/QueryState";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/hooks/use-auth";
import { useAttendanceReport } from "@/hooks/use-attendance";
import { useSections } from "@/hooks/use-classes";
import { getErrorMessage } from "@/lib/errors";
import {
  currentMonthValue,
  formatMonth,
  studentName,
} from "@/lib/format";
import { cn } from "@/lib/utils";

function sectionLabel(section: {
  name: string;
  class: { name: string };
}): string {
  return `${section.class.name} · ${section.name}`;
}

function CountItem({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-medium">{value}</p>
    </div>
  );
}

export function AttendanceReport() {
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
  const [month, setMonth] = useState(currentMonthValue());

  const activeSectionId = sections.some(
    (section) => section.id === sectionId,
  )
    ? sectionId
    : (sections[0]?.id ?? "");

  const reportQuery = useAttendanceReport(activeSectionId, month);
  const report = reportQuery.data;
  const students = report?.students ?? [];
  const threshold = report?.threshold ?? 75;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Monthly attendance report
          </h1>
          <p className="text-sm text-muted-foreground">
            Section-wise attendance percentages for the selected month.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild variant="outline">
            <Link to="/attendance">
              <CalendarCheck />
              Mark attendance
            </Link>
          </Button>
        </div>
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
                  ? "Create classes and sections before viewing attendance reports."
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
                <Label htmlFor="report-section">Section</Label>
                <Select
                  value={activeSectionId}
                  onValueChange={setSectionId}
                >
                  <SelectTrigger
                    id="report-section"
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
                <Label htmlFor="report-month">Month</Label>
                <Input
                  id="report-month"
                  type="month"
                  value={month}
                  onChange={(event) => setMonth(event.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {!month ? (
            <Card>
              <CardContent>
                <EmptyState
                  title="Choose a month"
                  description="Select a month to view the attendance report."
                />
              </CardContent>
            </Card>
          ) : reportQuery.isPending ? (
            <LoadingState label="Loading attendance report..." />
          ) : reportQuery.isError ? (
            <ErrorState
              message={getErrorMessage(
                reportQuery.error,
                "Unable to load attendance report",
              )}
              onRetry={() => void reportQuery.refetch()}
            />
          ) : !report ? (
            <EmptyState title="No report available" />
          ) : students.length === 0 ? (
            <Card>
              <CardContent>
                <EmptyState
                  title="No students in this section"
                  description="Students must be enrolled in the current academic year before attendance reports can be viewed."
                />
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardTitle>{sectionLabel(report.section)}</CardTitle>
                    <CardDescription>
                      {formatMonth(report.month)} · Students below{" "}
                      {threshold}% are highlighted.
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">
                      {report.month}
                    </Badge>
                    <Badge variant="secondary">
                      {students.length}{" "}
                      {students.length === 1 ? "student" : "students"}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead>Roll no.</TableHead>
                        <TableHead className="text-right">Present</TableHead>
                        <TableHead className="text-right">Absent</TableHead>
                        <TableHead className="text-right">Leave</TableHead>
                        <TableHead className="text-right">Half day</TableHead>
                        <TableHead className="text-right">
                          Attendance
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {students.map((item) => (
                        <TableRow
                          key={item.enrollmentId}
                          className={cn(
                            item.isBelowThreshold &&
                              "bg-destructive/10 hover:bg-destructive/15",
                          )}
                        >
                          <TableCell>
                            <p className="font-medium">
                              {studentName(item.student)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {item.student.admissionNo}
                            </p>
                          </TableCell>
                          <TableCell>{item.rollNo ?? "—"}</TableCell>
                          <TableCell className="text-right">
                            {item.present}
                          </TableCell>
                          <TableCell className="text-right">
                            {item.absent}
                          </TableCell>
                          <TableCell className="text-right">
                            {item.leave}
                          </TableCell>
                          <TableCell className="text-right">
                            {item.halfDay}
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge
                              variant={
                                item.isBelowThreshold
                                  ? "destructive"
                                  : "secondary"
                              }
                            >
                              {item.percentage}%
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="space-y-3 md:hidden">
                  {students.map((item) => (
                    <Card
                      key={item.enrollmentId}
                      size="sm"
                      className={cn(
                        item.isBelowThreshold &&
                          "bg-destructive/5 ring-destructive/30",
                      )}
                    >
                      <CardHeader>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <CardTitle>
                              {studentName(item.student)}
                            </CardTitle>
                            <CardDescription>
                              Roll no. {item.rollNo ?? "—"} ·{" "}
                              {item.student.admissionNo}
                            </CardDescription>
                          </div>
                          <Badge
                            variant={
                              item.isBelowThreshold
                                ? "destructive"
                                : "secondary"
                            }
                          >
                            {item.percentage}%
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="grid grid-cols-4 gap-2">
                          <CountItem
                            label="Present"
                            value={item.present}
                          />
                          <CountItem
                            label="Absent"
                            value={item.absent}
                          />
                          <CountItem label="Leave" value={item.leave} />
                          <CountItem
                            label="Half day"
                            value={item.halfDay}
                          />
                        </div>
                        {item.isBelowThreshold ? (
                          <p className="text-xs font-medium text-destructive">
                            Below {threshold}% attendance
                          </p>
                        ) : null}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
