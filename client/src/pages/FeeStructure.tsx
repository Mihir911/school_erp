import {
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Save,
  Tags,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import type {
  FeeHead,
  FeeHeadInput,
  FeeStructure,
  SaveFeeStructureInput,
} from "@/api/fees";
import { FeeHeadDialog } from "@/components/fees/FeeHeadDialog";
import { FeesTabs } from "@/components/fees/FeesTabs";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/common/QueryState";
import { FormError } from "@/components/common/FormError";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { useAcademicYears } from "@/hooks/use-academic-years";
import { useClasses } from "@/hooks/use-classes";
import {
  useCreateFeeHead,
  useDeleteFeeHead,
  useFeeHeads,
  useFeeStructure,
  useSaveFeeStructure,
  useUpdateFeeHead,
} from "@/hooks/use-fees";
import { getErrorMessage } from "@/lib/errors";
import { formatCurrency } from "@/lib/format";

type DraftRow = {
  feeHeadId: string;
  name: string;
  description: string | null;
  amount: string;
  dueDate: string;
};

function structureKey(structure: FeeStructure): string {
  return structure.items
    .map(
      (item) =>
        `${item.feeHeadId}:${item.amount}:${item.dueDate ?? ""}:${item.name}`,
    )
    .join("|");
}

function StructureEditor({
  structure,
  onSaved,
}: {
  structure: FeeStructure;
  onSaved: (message: string) => void;
}) {
  const [rows, setRows] = useState<DraftRow[]>(() =>
    structure.items.map((item) => ({
      feeHeadId: item.feeHeadId,
      name: item.name,
      description: item.description,
      amount: item.amount,
      dueDate: item.dueDate ? item.dueDate.slice(0, 10) : "",
    })),
  );
  const [savedTotal, setSavedTotal] = useState(structure.total);
  const [notice, setNotice] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(
    null,
  );
  const saveStructure = useSaveFeeStructure();

  function updateRow(
    feeHeadId: string,
    changes: Partial<Pick<DraftRow, "amount" | "dueDate">>,
  ) {
    setRows((current) =>
      current.map((row) =>
        row.feeHeadId === feeHeadId ? { ...row, ...changes } : row,
      ),
    );
    setNotice(null);
    setValidationError(null);
  }

  async function handleSave() {
    const invalidAmount = rows.find(
      (row) =>
        !/^\d{1,10}(\.\d{1,2})?$/.test(row.amount.trim() || "0"),
    );

    if (invalidAmount) {
      setValidationError(
        `Enter a valid amount for "${invalidAmount.name}" with up to 2 decimals.`,
      );
      return;
    }

    const missingDueDate = rows.find(
      (row) => Number(row.amount.trim() || "0") > 0 && !row.dueDate,
    );

    if (missingDueDate) {
      setValidationError(
        `Select a due date for "${missingDueDate.name}".`,
      );
      return;
    }

    setValidationError(null);

    const input: SaveFeeStructureInput = {
      classId: structure.class.id,
      academicYearId: structure.academicYear.id,
      items: rows.map((row) => ({
        feeHeadId: row.feeHeadId,
        amount: row.amount.trim() || "0",
        dueDate: row.dueDate || null,
      })),
    };

    try {
      const result = await saveStructure.mutateAsync(input);
      setSavedTotal(result.total);
      setNotice(
        `Fee structure saved. Total: ${formatCurrency(result.total)}.`,
      );
      onSaved("Fee structure updated.");
    } catch {
      // The mutation error is rendered below the table.
    }
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        title="No fee heads yet"
        description="Create fee heads above, then set amounts for this class."
      />
    );
  }

  return (
    <div className="space-y-4">
      {notice ? (
        <Alert>
          <CheckCircle2 />
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      ) : null}

      <FormError
        message={
          validationError ??
          (saveStructure.error
            ? getErrorMessage(
                saveStructure.error,
                "Unable to save fee structure",
              )
            : undefined)
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Saved total:{" "}
          <span className="font-medium text-foreground">
            {formatCurrency(savedTotal)}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          Set amount to 0 to remove a fee head from this class.
        </p>
      </div>

      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fee head</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Due date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.feeHeadId}>
                <TableCell className="align-top whitespace-normal">
                  <p className="font-medium">{row.name}</p>
                  {row.description ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {row.description}
                    </p>
                  ) : null}
                </TableCell>
                <TableCell>
                  <Input
                    aria-label={`Amount for ${row.name}`}
                    inputMode="decimal"
                    value={row.amount}
                    onChange={(event) =>
                      updateRow(row.feeHeadId, {
                        amount: event.target.value,
                      })
                    }
                    className="w-32"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    aria-label={`Due date for ${row.name}`}
                    type="date"
                    value={row.dueDate}
                    onChange={(event) =>
                      updateRow(row.feeHeadId, {
                        dueDate: event.target.value,
                      })
                    }
                    className="w-40"
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="grid gap-3 md:hidden">
        {rows.map((row) => (
          <div key={row.feeHeadId} className="rounded-lg border p-3">
            <p className="font-medium">{row.name}</p>
            {row.description ? (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {row.description}
              </p>
            ) : null}
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={`amount-${row.feeHeadId}`}>Amount</Label>
                <Input
                  id={`amount-${row.feeHeadId}`}
                  inputMode="decimal"
                  value={row.amount}
                  onChange={(event) =>
                    updateRow(row.feeHeadId, {
                      amount: event.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`due-${row.feeHeadId}`}>Due date</Label>
                <Input
                  id={`due-${row.feeHeadId}`}
                  type="date"
                  value={row.dueDate}
                  onChange={(event) =>
                    updateRow(row.feeHeadId, {
                      dueDate: event.target.value,
                    })
                  }
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saveStructure.isPending}
        >
          {saveStructure.isPending ? (
            <Loader2 className="animate-spin" />
          ) : (
            <Save />
          )}
          Save fee structure
        </Button>
      </div>
    </div>
  );
}

export function FeeStructurePage() {
  const feeHeadsQuery = useFeeHeads();
  const classesQuery = useClasses();
  const yearsQuery = useAcademicYears();

  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedYearId, setSelectedYearId] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingHead, setEditingHead] = useState<FeeHead | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FeeHead | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const createFeeHead = useCreateFeeHead();
  const updateFeeHead = useUpdateFeeHead();
  const deleteFeeHead = useDeleteFeeHead();

  const feeHeads = feeHeadsQuery.data ?? [];
  const classes = classesQuery.data ?? [];
  const years = yearsQuery.data ?? [];

  const defaultYearId =
    years.find((year) => year.isActive)?.id ?? years[0]?.id ?? "";
  const activeYearId = years.some((year) => year.id === selectedYearId)
    ? selectedYearId
    : defaultYearId;
  const activeClassId = classes.some(
    (schoolClass) => schoolClass.id === selectedClassId,
  )
    ? selectedClassId
    : (classes[0]?.id ?? "");

  const structureQuery = useFeeStructure(activeClassId, activeYearId);

  function openCreateDialog() {
    setEditingHead(null);
    createFeeHead.reset();
    updateFeeHead.reset();
    setNotice(null);
    setFormOpen(true);
  }

  function openEditDialog(feeHead: FeeHead) {
    setEditingHead(feeHead);
    createFeeHead.reset();
    updateFeeHead.reset();
    setNotice(null);
    setFormOpen(true);
  }

  function openDeleteDialog(feeHead: FeeHead) {
    setDeleteTarget(feeHead);
    deleteFeeHead.reset();
    setNotice(null);
  }

  async function handleHeadSubmit(input: FeeHeadInput) {
    if (editingHead) {
      await updateFeeHead.mutateAsync({ id: editingHead.id, input });
      setNotice(`"${input.name}" updated.`);
      return;
    }

    await createFeeHead.mutateAsync(input);
    setNotice(`"${input.name}" added.`);
  }

  async function handleDelete() {
    if (!deleteTarget) return;

    const target = deleteTarget;

    try {
      await deleteFeeHead.mutateAsync(target.id);
      setDeleteTarget(null);
      setNotice(`"${target.name}" deleted.`);
    } catch {
      // The dialog displays the mutation error.
    }
  }

  const isPageLoading =
    feeHeadsQuery.isPending ||
    classesQuery.isPending ||
    yearsQuery.isPending;

  if (isPageLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Fees</h1>
          <p className="text-sm text-muted-foreground">
            Manage fee heads and class-wise fee structures.
          </p>
        </div>
        <FeesTabs />
        <LoadingState label="Loading fee setup..." />
      </div>
    );
  }

  const loadError =
    feeHeadsQuery.error ?? classesQuery.error ?? yearsQuery.error;

  if (loadError) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Fees</h1>
          <p className="text-sm text-muted-foreground">
            Manage fee heads and class-wise fee structures.
          </p>
        </div>
        <FeesTabs />
        <ErrorState
          message={getErrorMessage(loadError, "Unable to load fee setup")}
          onRetry={() => {
            void feeHeadsQuery.refetch();
            void classesQuery.refetch();
            void yearsQuery.refetch();
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Fees</h1>
        <p className="text-sm text-muted-foreground">
          Manage fee heads and class-wise fee structures.
        </p>
      </div>

      <FeesTabs />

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
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Tags className="size-4" />
                Fee heads
              </CardTitle>
              <CardDescription>
                Line items used across class fee structures.
              </CardDescription>
            </div>
            <Button onClick={openCreateDialog}>
              <Plus />
              Add fee head
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {feeHeads.length === 0 ? (
            <EmptyState
              title="No fee heads yet"
              description="Add tuition, transport, exam or other fee line items."
            />
          ) : (
            <div className="divide-y rounded-lg border">
              {feeHeads.map((feeHead) => (
                <div
                  key={feeHead.id}
                  className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-medium">{feeHead.name}</p>
                    {feeHead.description ? (
                      <p className="text-sm text-muted-foreground">
                        {feeHead.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(feeHead)}
                    >
                      <Pencil />
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => openDeleteDialog(feeHead)}
                    >
                      <Trash2 />
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {classes.length === 0 || years.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              title={
                years.length === 0
                  ? "Create an academic year first"
                  : "Create a class first"
              }
              description={
                years.length === 0
                  ? "Fee structures are set per academic year."
                  : "Fee structures are set for each class."
              }
            />
            <div className="flex justify-center">
              <Button asChild variant="outline">
                <Link
                  to={
                    years.length === 0 ? "/academic-years" : "/classes"
                  }
                >
                  {years.length === 0
                    ? "Go to academic years"
                    : "Go to classes"}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Class fee structure</CardTitle>
            <CardDescription>
              Amounts and due dates for the selected class and year.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="structure-academic-year">
                  Academic year
                </Label>
                <Select
                  value={activeYearId}
                  onValueChange={(value) => {
                    setSelectedYearId(value);
                    setNotice(null);
                  }}
                >
                  <SelectTrigger
                    id="structure-academic-year"
                    className="w-full"
                  >
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map((year) => (
                      <SelectItem key={year.id} value={year.id}>
                        {year.name}
                        {year.isActive ? " (current)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="structure-class">Class</Label>
                <Select
                  value={activeClassId}
                  onValueChange={(value) => {
                    setSelectedClassId(value);
                    setNotice(null);
                  }}
                >
                  <SelectTrigger id="structure-class" className="w-full">
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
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
              </div>
            </div>

            {structureQuery.isPending ? (
              <LoadingState label="Loading fee structure..." />
            ) : structureQuery.isError ? (
              <ErrorState
                message={getErrorMessage(
                  structureQuery.error,
                  "Unable to load fee structure",
                )}
                onRetry={() => void structureQuery.refetch()}
              />
            ) : structureQuery.data ? (
              <StructureEditor
                key={`${structureQuery.data.class.id}:${
                  structureQuery.data.academicYear.id
                }:${structureKey(structureQuery.data)}`}
                structure={structureQuery.data}
                onSaved={setNotice}
              />
            ) : null}
          </CardContent>
        </Card>
      )}

      <FeeHeadDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        feeHead={editingHead}
        onSubmit={handleHeadSubmit}
        isSubmitting={createFeeHead.isPending || updateFeeHead.isPending}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete fee head</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? `Delete "${deleteTarget.name}"? Fee heads used in any fee structure cannot be deleted.`
                : null}
            </DialogDescription>
          </DialogHeader>

          <FormError
            message={
              deleteFeeHead.error
                ? getErrorMessage(
                    deleteFeeHead.error,
                    "Unable to delete fee head",
                  )
                : undefined
            }
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteFeeHead.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteFeeHead.isPending}
            >
              {deleteFeeHead.isPending ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Trash2 />
              )}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
