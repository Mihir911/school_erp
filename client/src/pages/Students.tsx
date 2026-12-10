import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Pencil,
  Plus,
  UserCog,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type {
  CreateStudentInput,
  StudentListItem,
  StudentStatus,
  UpdateStudentInput,
} from "@/api/students";
import { StudentDialog } from "@/components/admin/StudentDialog";
import { StudentStatusDialog } from "@/components/admin/StudentStatusDialog";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/common/QueryState";
import { SearchInput } from "@/components/common/SearchInput";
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
import { useClasses, useSections } from "@/hooks/use-classes";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  useCreateStudent,
  useSetStudentStatus,
  useStudents,
  useUpdateStudent,
} from "@/hooks/use-students";
import { useAuth } from "@/hooks/use-auth";
import { getErrorMessage } from "@/lib/errors";
import {
  STUDENT_STATUS_LABELS,
  studentStatusVariant,
} from "@/lib/student-status";

const PAGE_SIZE = 20;

function fullName(student: { firstName: string; lastName: string }): string {
  return `${student.firstName} ${student.lastName}`;
}

export function Students() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [sectionFilter, setSectionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] =
    useState<StudentListItem | null>(null);
  const [statusTarget, setStatusTarget] =
    useState<StudentListItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(search, 300);
  const classesQuery = useClasses();
  const sectionsQuery = useSections();

  const studentsQuery = useStudents({
    search: debouncedSearch.trim() || undefined,
    classId: classFilter === "ALL" ? undefined : classFilter,
    sectionId: sectionFilter === "ALL" ? undefined : sectionFilter,
    status:
      statusFilter === "ALL"
        ? undefined
        : (statusFilter as StudentStatus),
    page,
    pageSize: PAGE_SIZE,
  });

  const createStudent = useCreateStudent();
  const updateStudent = useUpdateStudent();
  const setStudentStatus = useSetStudentStatus();

  const classes = classesQuery.data ?? [];
  const sections = sectionsQuery.data ?? [];
  const data = studentsQuery.data;
  const students = data?.students ?? [];
  const pagination = data?.pagination;
  const academicYear = data?.academicYear ?? null;
  const filterSections =
    classFilter === "ALL"
      ? sections
      : sections.filter((section) => section.class.id === classFilter);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, classFilter, sectionFilter, statusFilter]);

  const hasFilters =
    search.trim() !== "" ||
    classFilter !== "ALL" ||
    sectionFilter !== "ALL" ||
    statusFilter !== "ALL";

  function clearFilters() {
    setSearch("");
    setClassFilter("ALL");
    setSectionFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  }

  function openCreateDialog() {
    setEditingStudent(null);
    createStudent.reset();
    updateStudent.reset();
    setNotice(null);
    setFormOpen(true);
  }

  function openEditDialog(student: StudentListItem) {
    setEditingStudent(student);
    createStudent.reset();
    updateStudent.reset();
    setNotice(null);
    setFormOpen(true);
  }

  function openStatusDialog(student: StudentListItem) {
    setStatusTarget(student);
    setStudentStatus.reset();
    setNotice(null);
  }

  async function handleCreate(input: CreateStudentInput) {
    await createStudent.mutateAsync(input);
    setNotice("Student added and enrolled in the current academic year.");
  }

  async function handleUpdate(id: string, input: UpdateStudentInput) {
    await updateStudent.mutateAsync({ id, input });
    setNotice("Student updated.");
  }

  async function handleStatusChange(status: StudentStatus) {
    if (!statusTarget) return;

    const target = statusTarget;

    try {
      await setStudentStatus.mutateAsync({ id: target.id, status });
      setNotice(
        `${fullName(target)} marked ${STUDENT_STATUS_LABELS[
          status
        ].toLowerCase()}.`,
      );
      setStatusTarget(null);
    } catch {
      // The dialog displays the mutation error.
    }
  }

  const from =
    pagination && pagination.total > 0
      ? (pagination.page - 1) * pagination.pageSize + 1
      : 0;
  const to = pagination
    ? Math.min(pagination.page * pagination.pageSize, pagination.total)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Students</h1>
          <p className="text-sm text-muted-foreground">
            Students enrolled in the current academic year.
          </p>
        </div>
        {isAdmin ? (
          <Button
            onClick={openCreateDialog}
            disabled={studentsQuery.isPending || !academicYear}
            title={
              !academicYear && !studentsQuery.isPending
                ? "Set a current academic year first"
                : undefined
            }
          >
            <Plus />
            Add student
          </Button>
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

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Student directory</CardTitle>
                <CardDescription>
                  Search and filter students enrolled in the current year.
                </CardDescription>
              </div>
              {academicYear ? (
                <Badge variant="outline">{academicYear.name}</Badge>
              ) : null}
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search name or admission no."
              />
              <Select
                value={classFilter}
                onValueChange={(value) => {
                  setClassFilter(value);
                  setSectionFilter("ALL");
                }}
              >
                <SelectTrigger className="w-full lg:w-40">
                  <SelectValue placeholder="All classes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All classes</SelectItem>
                  {classes.map((schoolClass) => (
                    <SelectItem
                      key={schoolClass.id}
                      value={schoolClass.id}
                    >
                      {schoolClass.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={sectionFilter}
                onValueChange={setSectionFilter}
              >
                <SelectTrigger className="w-full lg:w-36">
                  <SelectValue placeholder="All sections" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All sections</SelectItem>
                  {filterSections.map((section) => (
                    <SelectItem key={section.id} value={section.id}>
                      {classFilter === "ALL"
                        ? `${section.class.name} · ${section.name}`
                        : section.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={statusFilter}
                onValueChange={setStatusFilter}
              >
                <SelectTrigger className="w-full lg:w-36">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All statuses</SelectItem>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="LEFT">Left</SelectItem>
                  <SelectItem value="TRANSFERRED">Transferred</SelectItem>
                </SelectContent>
              </Select>
              {hasFilters ? (
                <Button variant="ghost" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : null}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {studentsQuery.isPending ? (
            <LoadingState label="Loading students..." />
          ) : studentsQuery.isError ? (
            <ErrorState
              message={getErrorMessage(
                studentsQuery.error,
                "Unable to load students",
              )}
              onRetry={() => void studentsQuery.refetch()}
            />
          ) : !academicYear ? (
            <EmptyState
              title="No current academic year"
              description={
                isAdmin
                  ? "Set a current academic year to view and enroll students."
                  : "Ask an administrator to set the current academic year."
              }
            />
          ) : students.length === 0 ? (
            <EmptyState
              title={
                hasFilters ? "No matching students" : "No students yet"
              }
              description={
                hasFilters
                  ? "Try a different search or filter."
                  : isAdmin
                    ? "Add a student to get started."
                    : "No students are enrolled in the current year."
              }
            />
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Class &amp; section</TableHead>
                      <TableHead>Roll no.</TableHead>
                      <TableHead>Guardian</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((student) => (
                      <TableRow key={student.id}>
                        <TableCell>
                          <Link
                            to={`/students/${student.id}`}
                            className="font-medium hover:underline"
                          >
                            {fullName(student)}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {student.admissionNo}
                          </p>
                        </TableCell>
                        <TableCell>
                          {student.currentEnrollment.class.name} ·{" "}
                          {student.currentEnrollment.section.name}
                        </TableCell>
                        <TableCell>
                          {student.currentEnrollment.rollNo ?? "—"}
                        </TableCell>
                        <TableCell>
                          <p>{student.guardianName ?? "—"}</p>
                          <p className="text-xs text-muted-foreground">
                            {student.guardianPhone ?? ""}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={studentStatusVariant(student.status)}
                          >
                            {STUDENT_STATUS_LABELS[student.status]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-2">
                            <Button
                              asChild
                              size="sm"
                              variant="outline"
                            >
                              <Link to={`/students/${student.id}`}>
                                <Eye />
                                View
                              </Link>
                            </Button>
                            {isAdmin ? (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openEditDialog(student)}
                                >
                                  <Pencil />
                                  Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openStatusDialog(student)}
                                >
                                  <UserCog />
                                  Status
                                </Button>
                              </>
                            ) : null}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-3 md:hidden">
                {students.map((student) => (
                  <Card key={student.id} size="sm">
                    <CardContent className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            to={`/students/${student.id}`}
                            className="font-medium hover:underline"
                          >
                            {fullName(student)}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {student.admissionNo}
                          </p>
                        </div>
                        <Badge
                          variant={studentStatusVariant(student.status)}
                        >
                          {STUDENT_STATUS_LABELS[student.status]}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                        <div>
                          <p className="text-xs text-muted-foreground">
                            Class
                          </p>
                          <p>
                            {student.currentEnrollment.class.name} ·{" "}
                            {student.currentEnrollment.section.name}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">
                            Roll no.
                          </p>
                          <p>{student.currentEnrollment.rollNo ?? "—"}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">
                            Guardian
                          </p>
                          <p className="truncate">
                            {student.guardianName ?? "—"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">
                            Phone
                          </p>
                          <p>{student.guardianPhone ?? "—"}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button asChild size="sm" variant="outline">
                          <Link to={`/students/${student.id}`}>
                            <Eye />
                            View
                          </Link>
                        </Button>
                        {isAdmin ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditDialog(student)}
                            >
                              <Pencil />
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openStatusDialog(student)}
                            >
                              <UserCog />
                              Status
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="mt-4 flex flex-col gap-2 border-t pt-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <span>
                    Showing {from}–{to} of {pagination?.total ?? 0}
                  </span>
                  {studentsQuery.isFetching ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((current) => current - 1)}
                    disabled={!pagination || pagination.page <= 1}
                  >
                    <ChevronLeft />
                    Previous
                  </Button>
                  <span className="min-w-20 text-center">
                    Page {pagination?.page ?? 1}
                    {pagination && pagination.totalPages > 0
                      ? ` of ${pagination.totalPages}`
                      : ""}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((current) => current + 1)}
                    disabled={
                      !pagination ||
                      pagination.totalPages === 0 ||
                      pagination.page >= pagination.totalPages
                    }
                  >
                    Next
                    <ChevronRight />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <StudentDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        student={editingStudent}
        classes={classes}
        sections={sections}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
        isSubmitting={createStudent.isPending || updateStudent.isPending}
      />

      <StudentStatusDialog
        open={statusTarget !== null}
        onOpenChange={(open) => {
          if (!open) setStatusTarget(null);
        }}
        studentName={statusTarget ? fullName(statusTarget) : ""}
        currentStatus={statusTarget?.status ?? "ACTIVE"}
        onConfirm={handleStatusChange}
        isPending={setStudentStatus.isPending}
        error={
          setStudentStatus.error
            ? getErrorMessage(setStudentStatus.error)
            : null
        }
      />
    </div>
  );
}
