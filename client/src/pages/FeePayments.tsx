import { ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { useState } from "react";
import type { PaymentMode } from "@/api/fees";
import { FeesTabs } from "@/components/fees/FeesTabs";
import { ReceiptDialog } from "@/components/fees/ReceiptDialog";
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
import { useClasses } from "@/hooks/use-classes";
import { useFeePayments } from "@/hooks/use-fees";
import { getErrorMessage } from "@/lib/errors";
import { formatCurrency, formatDate, studentName } from "@/lib/format";

const ALL = "ALL";
const PAGE_SIZE = 20;

const MODE_LABELS: Record<PaymentMode, string> = {
  CASH: "Cash",
  UPI: "UPI",
  CHEQUE: "Cheque",
};

export function FeePayments() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [modeFilter, setModeFilter] = useState(ALL);
  const [classFilter, setClassFilter] = useState(ALL);
  const [page, setPage] = useState(1);
  const [receiptId, setReceiptId] = useState<string | null>(null);

  const classesQuery = useClasses();
  const paymentsQuery = useFeePayments({
    from: from || undefined,
    to: to || undefined,
    mode: modeFilter === ALL ? undefined : (modeFilter as PaymentMode),
    classId: classFilter === ALL ? undefined : classFilter,
    page,
    pageSize: PAGE_SIZE,
  });

  const classes = classesQuery.data ?? [];
  const data = paymentsQuery.data;
  const payments = data?.payments ?? [];
  const pagination = data?.pagination;

  const hasFilters =
    from !== "" || to !== "" || modeFilter !== ALL || classFilter !== ALL;

  function clearFilters() {
    setFrom("");
    setTo("");
    setModeFilter(ALL);
    setClassFilter(ALL);
    setPage(1);
  }

  const fromRow =
    pagination && pagination.total > 0
      ? (pagination.page - 1) * pagination.pageSize + 1
      : 0;
  const toRow = pagination
    ? Math.min(pagination.page * pagination.pageSize, pagination.total)
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Fees</h1>
        <p className="text-sm text-muted-foreground">
          Fee payments collected in this school.
        </p>
      </div>

      <FeesTabs />

      <Card size="sm">
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="payments-from">From date</Label>
            <Input
              id="payments-from"
              type="date"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payments-to">To date</Label>
            <Input
              id="payments-to"
              type="date"
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payments-mode">Mode</Label>
            <Select
              value={modeFilter}
              onValueChange={(value) => {
                setModeFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger id="payments-mode" className="w-full">
                <SelectValue placeholder="All modes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All modes</SelectItem>
                <SelectItem value="CASH">Cash</SelectItem>
                <SelectItem value="UPI">UPI</SelectItem>
                <SelectItem value="CHEQUE">Cheque</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payments-class">Class</Label>
            <Select
              value={classFilter}
              onValueChange={(value) => {
                setClassFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger id="payments-class" className="w-full">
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
          <div className="sm:col-span-2 lg:col-span-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              disabled={!hasFilters}
            >
              Clear filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {classesQuery.isError ? (
        <ErrorState
          message={getErrorMessage(
            classesQuery.error,
            "Unable to load classes",
          )}
          onRetry={() => void classesQuery.refetch()}
        />
      ) : paymentsQuery.isPending ? (
        <LoadingState label="Loading payments..." />
      ) : paymentsQuery.isError ? (
        <ErrorState
          message={getErrorMessage(
            paymentsQuery.error,
            "Unable to load payments",
          )}
          onRetry={() => void paymentsQuery.refetch()}
        />
      ) : payments.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              title="No payments found"
              description={
                hasFilters
                  ? "No payments match the selected filters."
                  : "Collected fee payments will appear here."
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="hidden md:block">
            <Card size="sm">
              <CardHeader>
                <CardTitle>Payments</CardTitle>
                <CardDescription>
                  {pagination
                    ? `Showing ${fromRow}–${toRow} of ${pagination.total} payments.`
                    : null}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Receipt</TableHead>
                      <TableHead>Student</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Mode</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-right">
                        Receipt
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-mono">
                          {payment.receiptNo}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <p className="font-medium">
                            {studentName(payment.student)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {payment.student.admissionNo}
                          </p>
                        </TableCell>
                        <TableCell>
                          {payment.class.name} · {payment.section.name}
                        </TableCell>
                        <TableCell>{formatDate(payment.paidOn)}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {MODE_LABELS[payment.mode]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(payment.amount)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setReceiptId(payment.id)}
                          >
                            <FileText />
                            View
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
            {payments.map((payment) => (
              <Card key={payment.id} size="sm">
                <CardContent className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-medium">
                        {payment.receiptNo}
                      </p>
                      <p className="mt-1 font-medium">
                        {studentName(payment.student)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {payment.student.admissionNo} · {payment.class.name} ·{" "}
                        {payment.section.name}
                      </p>
                    </div>
                    <Badge variant="outline">
                      {MODE_LABELS[payment.mode]}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(payment.paidOn)}
                      </p>
                      <p className="font-medium">
                        {formatCurrency(payment.amount)}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setReceiptId(payment.id)}
                    >
                      <FileText />
                      Receipt
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {pagination && pagination.totalPages > 1 ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((current) => current - 1)}
                  disabled={pagination.page <= 1}
                >
                  <ChevronLeft />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={pagination.page >= pagination.totalPages}
                >
                  Next
                  <ChevronRight />
                </Button>
              </div>
            </div>
          ) : null}
        </>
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
