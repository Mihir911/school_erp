import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  Loader2,
  ReceiptText,
  UserRound,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useSearchParams } from "react-router-dom";
import { z } from "zod";
import type { FeePayment, PaymentMode } from "@/api/fees";
import { ReceiptDialog } from "@/components/fees/ReceiptDialog";
import { FeesTabs } from "@/components/fees/FeesTabs";
import { FormError } from "@/components/common/FormError";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  useCreateFeePayment,
  useDues,
} from "@/hooks/use-fees";
import { useStudent } from "@/hooks/use-students";
import { getErrorMessage } from "@/lib/errors";
import {
  formatCurrency,
  formatDate,
  studentName,
} from "@/lib/format";

const MODE_OPTIONS: { value: PaymentMode; label: string }[] = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "CHEQUE", label: "Cheque" },
];

const paymentSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, "Amount is required")
    .regex(
      /^\d{1,10}(\.\d{1,2})?$/,
      "Enter a valid amount with up to 2 decimals",
    )
    .refine((value) => Number(value) > 0, "Amount must be greater than zero"),
  mode: z.enum(["CASH", "UPI", "CHEQUE"]),
  remarks: z.string().trim().max(500),
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

function PaymentForm({
  enrollmentId,
  due,
  onPaid,
}: {
  enrollmentId: string;
  due: string;
  onPaid: (payment: FeePayment) => void;
}) {
  const createPayment = useCreateFeePayment();
  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors },
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      amount: due === "0.00" ? "" : due,
      mode: "CASH",
      remarks: "",
    },
  });

  const submit = handleSubmit(async (values) => {
    try {
      const payment = await createPayment.mutateAsync({
        enrollmentId,
        amount: values.amount,
        mode: values.mode,
        remarks: values.remarks.trim() || null,
      });
      reset({ amount: "", mode: values.mode, remarks: "" });
      onPaid(payment);
    } catch (error) {
      setError("root", {
        message:
          error instanceof Error
            ? error.message
            : "Unable to record payment",
      });
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wallet className="size-4" />
          Collect fee
        </CardTitle>
        <CardDescription>
          Enter the amount received from this student.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="payment-amount">Amount</Label>
              <Input
                id="payment-amount"
                inputMode="decimal"
                placeholder="0.00"
                aria-invalid={Boolean(errors.amount)}
                {...register("amount")}
              />
              {errors.amount ? (
                <p className="text-sm text-destructive">
                  {errors.amount.message}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Pending due: {formatCurrency(due)}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="payment-mode">Payment mode</Label>
              <Controller
                control={control}
                name="mode"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger
                      id="payment-mode"
                      className="w-full"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MODE_OPTIONS.map((mode) => (
                        <SelectItem key={mode.value} value={mode.value}>
                          {mode.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="payment-remarks">Remarks</Label>
            <Textarea
              id="payment-remarks"
              placeholder="Optional note for this payment"
              aria-invalid={Boolean(errors.remarks)}
              {...register("remarks")}
            />
            {errors.remarks ? (
              <p className="text-sm text-destructive">
                {errors.remarks.message}
              </p>
            ) : null}
          </div>

          <FormError message={errors.root?.message} />

          <Button
            type="submit"
            disabled={createPayment.isPending || due === "0.00"}
          >
            {createPayment.isPending ? (
              <Loader2 className="animate-spin" />
            ) : (
              <ReceiptText />
            )}
            Record payment
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function StudentFeeProfile({
  studentId,
  onPaid,
}: {
  studentId: string;
  onPaid: (payment: FeePayment) => void;
}) {
  const studentQuery = useStudent(studentId);

  if (studentQuery.isPending) {
    return <LoadingState label="Loading student fee details..." />;
  }

  if (studentQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(
          studentQuery.error,
          "Unable to load student fee details",
        )}
        onRetry={() => void studentQuery.refetch()}
      />
    );
  }

  const student = studentQuery.data;

  if (!student.currentEnrollment) {
    return (
      <EmptyState
        title="No current enrollment"
        description="This student is not enrolled in the current academic year."
      />
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <UserRound className="size-4" />
                {studentName(student)}
              </CardTitle>
              <CardDescription>
                {student.admissionNo} ·{" "}
                {student.currentEnrollment.class.name} ·{" "}
                {student.currentEnrollment.section.name} · Roll no.{" "}
                {student.currentEnrollment.rollNo ?? "—"}
              </CardDescription>
            </div>
            <Badge variant="outline">
              {student.currentEnrollment.academicYear.name}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Total fee</p>
              <p className="mt-1 text-lg font-semibold">
                {formatCurrency(student.fees.total)}
              </p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Paid</p>
              <p className="mt-1 text-lg font-semibold">
                {formatCurrency(student.fees.paid)}
              </p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Pending due</p>
              <p className="mt-1 text-lg font-semibold text-destructive">
                {formatCurrency(student.fees.due)}
              </p>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Fee breakdown</p>
            {student.fees.structure.length === 0 ? (
              <EmptyState
                title="No fee structure"
                description="No fees are configured for this class."
              />
            ) : (
              <div className="divide-y rounded-lg border">
                {student.fees.structure.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Due {formatDate(item.dueDate)}
                      </p>
                    </div>
                    <p className="text-sm font-medium">
                      {formatCurrency(item.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <PaymentForm
        key={`${student.currentEnrollment.id}:${student.fees.due}`}
        enrollmentId={student.currentEnrollment.id}
        due={student.fees.due}
        onPaid={onPaid}
      />

      {student.fees.payments.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Recent payments</CardTitle>
            <CardDescription>
              Latest receipts recorded for this student.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y rounded-lg border">
              {student.fees.payments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-mono text-sm font-medium">
                      {payment.receiptNo}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(payment.paidOn)} · {payment.mode}
                    </p>
                  </div>
                  <p className="text-sm font-medium">
                    {formatCurrency(payment.amount)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

export function FeeCollection() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState(
    searchParams.get("studentId") ?? "",
  );
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(search, 300);
  const searchTerm = debouncedSearch.trim();
  const duesQuery = useDues(
    { search: searchTerm || undefined },
    searchTerm.length >= 2,
  );

  const results = (duesQuery.data?.students ?? []).slice(0, 8);
  const totalMatches = duesQuery.data?.students.length ?? 0;

  function selectStudent(studentId: string) {
    setSelectedStudentId(studentId);
    setReceiptId(null);
    setNotice(null);
  }

  function handlePaid(payment: FeePayment) {
    setReceiptId(payment.id);
    setNotice(`Payment recorded. Receipt ${payment.receiptNo}.`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Fees</h1>
        <p className="text-sm text-muted-foreground">
          Search for a student, review dues and collect a fee payment.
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
          <CardTitle>Find student</CardTitle>
          <CardDescription>
            Search by admission number, first name or last name.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setNotice(null);
            }}
            placeholder="Search student or admission number"
          />

          {searchTerm.length < 2 ? (
            <p className="text-xs text-muted-foreground">
              Type at least 2 characters to search.
            </p>
          ) : duesQuery.isPending ? (
            <LoadingState label="Searching students..." />
          ) : duesQuery.isError ? (
            <ErrorState
              message={getErrorMessage(
                duesQuery.error,
                "Unable to search students",
              )}
              onRetry={() => void duesQuery.refetch()}
            />
          ) : results.length === 0 ? (
            <EmptyState
              title="No matching students"
              description="Try a different name or admission number."
            />
          ) : (
            <div className="divide-y rounded-lg border">
              {results.map((student) => (
                <div
                  key={student.enrollmentId}
                  className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-medium">
                      {studentName(student.student)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {student.student.admissionNo} · {student.class.name} ·{" "}
                      {student.section.name} · Due{" "}
                      {formatCurrency(student.due)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={
                      selectedStudentId === student.student.id
                        ? "secondary"
                        : "outline"
                    }
                    onClick={() => selectStudent(student.student.id)}
                  >
                    {selectedStudentId === student.student.id
                      ? "Selected"
                      : "Select"}
                  </Button>
                </div>
              ))}
              {totalMatches > results.length ? (
                <p className="p-3 text-xs text-muted-foreground">
                  Showing {results.length} of {totalMatches} matches. Refine
                  your search to narrow the list.
                </p>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedStudentId ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Student fees</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedStudentId("");
                setReceiptId(null);
                setNotice(null);
              }}
            >
              Change student
            </Button>
          </div>
          <StudentFeeProfile
            studentId={selectedStudentId}
            onPaid={handlePaid}
          />
        </>
      ) : (
        <Card>
          <CardContent>
            <EmptyState
              title="Select a student"
              description="Search above and select a student to see their fee breakdown and collect a payment."
            />
          </CardContent>
        </Card>
      )}

      <ReceiptDialog
        paymentId={receiptId}
        onOpenChange={(open) => {
          if (!open) setReceiptId(null);
        }}
      />
    </div>
  );
}
