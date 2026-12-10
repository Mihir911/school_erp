import { Link } from "react-router-dom";
import { useState } from "react";
import { Wallet, WalletCards } from "lucide-react";
import { FeesTabs } from "@/components/fees/FeesTabs";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/common/QueryState";
import { SearchInput } from "@/components/common/SearchInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { useClasses, useSections } from "@/hooks/use-classes";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useDues } from "@/hooks/use-fees";
import { getErrorMessage } from "@/lib/errors";
import { formatCurrency, studentName } from "@/lib/format";

const ALL = "ALL";

export function FeeDues() {
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState(ALL);
  const [sectionFilter, setSectionFilter] = useState(ALL);

  const debouncedSearch = useDebouncedValue(search, 300);
  const classesQuery = useClasses();
  const sectionsQuery = useSections();

  const duesQuery = useDues({
    search: debouncedSearch.trim() || undefined,
    classId: classFilter === ALL ? undefined : classFilter,
    sectionId: sectionFilter === ALL ? undefined : sectionFilter,
  });

  const classes = classesQuery.data ?? [];
  const sections = sectionsQuery.data ?? [];
  const data = duesQuery.data;
  const students = data?.students ?? [];
  const filterSections =
    classFilter === ALL
      ? sections
      : sections.filter((section) => section.class.id === classFilter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Fees</h1>
        <p className="text-sm text-muted-foreground">
          Pending dues for students in the current academic year.
        </p>
      </div>

      <FeesTabs />

      <Card size="sm">
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="dues-search">Search</Label>
            <SearchInput
              id="dues-search"
              value={search}
              onChange={setSearch}
              placeholder="Name or admission number"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dues-class">Class</Label>
            <Select
              value={classFilter}
              onValueChange={(value) => {
                setClassFilter(value);
                setSectionFilter(ALL);
              }}
            >
              <SelectTrigger id="dues-class" className="w-full">
                <SelectValue placeholder="All classes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All classes</SelectItem>
                {classes.map((schoolClass) => (
                  <SelectItem key={schoolClass.id} value={schoolClass.id}>
                    {schoolClass.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dues-section">Section</Label>
            <Select
              value={sectionFilter}
              onValueChange={setSectionFilter}
            >
              <SelectTrigger id="dues-section" className="w-full">
                <SelectValue placeholder="All sections" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All sections</SelectItem>
                {filterSections.map((section) => (
                  <SelectItem key={section.id} value={section.id}>
                    {section.class.name} · {section.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <div className="w-full rounded-lg border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">
                {data?.academicYear
                  ? `Total pending · ${data.academicYear.name}`
                  : "Total pending"}
              </p>
              <p className="mt-1 text-lg font-semibold">
                {data ? formatCurrency(data.pendingTotal) : "—"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {classesQuery.isError || sectionsQuery.isError ? (
        <ErrorState
          message={getErrorMessage(
            classesQuery.error ?? sectionsQuery.error,
            "Unable to load classes and sections",
          )}
          onRetry={() => {
            void classesQuery.refetch();
            void sectionsQuery.refetch();
          }}
        />
      ) : duesQuery.isPending ? (
        <LoadingState label="Loading dues..." />
      ) : duesQuery.isError ? (
        <ErrorState
          message={getErrorMessage(
            duesQuery.error,
            "Unable to load fee dues",
          )}
          onRetry={() => void duesQuery.refetch()}
        />
      ) : !data?.academicYear ? (
        <Card>
          <CardContent>
            <EmptyState
              title="No current academic year"
              description="Set a current academic year to view fee dues."
            />
          </CardContent>
        </Card>
      ) : students.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              title="No students found"
              description="Try changing the search or filters."
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="hidden md:block">
            <Card size="sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <WalletCards className="size-4" />
                  Dues list
                </CardTitle>
                <CardDescription>
                  {students.length}{" "}
                  {students.length === 1 ? "student" : "students"} in view.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead className="text-right">
                        Total fee
                      </TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Due</TableHead>
                      <TableHead className="text-right">
                        Action
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((student) => (
                      <TableRow key={student.enrollmentId}>
                        <TableCell className="whitespace-normal">
                          <p className="font-medium">
                            {studentName(student.student)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {student.student.admissionNo}
                          </p>
                        </TableCell>
                        <TableCell>
                          {student.class.name} · {student.section.name}
                          <span className="ml-2 text-xs text-muted-foreground">
                            Roll {student.rollNo ?? "—"}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(student.totalFee)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(student.totalPaid)}
                        </TableCell>
                        <TableCell className="text-right font-medium text-destructive">
                          {formatCurrency(student.due)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild size="sm" variant="outline">
                            <Link
                              to={`/fees/collect?studentId=${encodeURIComponent(
                                student.student.id,
                              )}`}
                            >
                              Collect
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-3 md:hidden">
            {students.map((student) => (
              <Card key={student.enrollmentId} size="sm">
                <CardContent className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {studentName(student.student)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {student.student.admissionNo} · {student.class.name} ·{" "}
                        {student.section.name}
                      </p>
                    </div>
                    {student.student.status !== "ACTIVE" ? (
                      <Badge variant="outline">
                        {student.student.status}
                      </Badge>
                    ) : null}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">Total</p>
                      <p className="font-medium">
                        {formatCurrency(student.totalFee)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Paid</p>
                      <p className="font-medium">
                        {formatCurrency(student.totalPaid)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Due</p>
                      <p className="font-medium text-destructive">
                        {formatCurrency(student.due)}
                      </p>
                    </div>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link
                      to={`/fees/collect?studentId=${encodeURIComponent(
                        student.student.id,
                      )}`}
                    >
                      <Wallet />
                      Collect fee
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
