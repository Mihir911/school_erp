import { Loader2, Plus } from "lucide-react";
import { useState } from "react";
import type { CreateAcademicYearInput } from "@/api/academic-years";
import { AcademicYearDialog } from "@/components/admin/AcademicYearDialog";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useAcademicYears,
  useCreateAcademicYear,
  useSetCurrentAcademicYear,
} from "@/hooks/use-academic-years";
import { getErrorMessage } from "@/lib/errors";
import { formatDate } from "@/lib/format";

export function AcademicYears() {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const academicYearsQuery = useAcademicYears();
  const createAcademicYear = useCreateAcademicYear();
  const setCurrentAcademicYear = useSetCurrentAcademicYear();

  const academicYears = academicYearsQuery.data ?? [];
  const term = search.trim().toLowerCase();
  const filtered = academicYears.filter((year) =>
    year.name.toLowerCase().includes(term),
  );

  async function handleCreate(input: CreateAcademicYearInput) {
    await createAcademicYear.mutateAsync(input);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Academic years
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage year sessions and choose the current academic year.
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus />
          New academic year
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>All academic years</CardTitle>
              <CardDescription>
                Only one year can be current at a time.
              </CardDescription>
            </div>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search academic years"
            />
          </div>
        </CardHeader>
        <CardContent>
          {setCurrentAcademicYear.error ? (
            <ErrorState
              message={getErrorMessage(setCurrentAcademicYear.error)}
            />
          ) : null}

          {academicYearsQuery.isPending ? (
            <LoadingState label="Loading academic years..." />
          ) : academicYearsQuery.isError ? (
            <ErrorState
              message={getErrorMessage(
                academicYearsQuery.error,
                "Unable to load academic years",
              )}
              onRetry={() => void academicYearsQuery.refetch()}
            />
          ) : academicYears.length === 0 ? (
            <EmptyState
              title="No academic years yet"
              description="Create the first academic year to get started."
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No matching academic years"
              description="Try a different search."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Start date</TableHead>
                  <TableHead>End date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((year) => {
                  const isActivating =
                    setCurrentAcademicYear.isPending &&
                    setCurrentAcademicYear.variables === year.id;

                  return (
                    <TableRow key={year.id}>
                      <TableCell className="font-medium">
                        {year.name}
                      </TableCell>
                      <TableCell>{formatDate(year.startDate)}</TableCell>
                      <TableCell>{formatDate(year.endDate)}</TableCell>
                      <TableCell>
                        {year.isActive ? (
                          <Badge>Current</Badge>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setCurrentAcademicYear.mutate(year.id)
                          }
                          disabled={year.isActive || isActivating}
                        >
                          {isActivating ? (
                            <Loader2 className="animate-spin" />
                          ) : null}
                          Set current
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AcademicYearDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleCreate}
        isSubmitting={createAcademicYear.isPending}
      />
    </div>
  );
}
