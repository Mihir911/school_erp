import { Printer } from "lucide-react";
import {
  ErrorState,
  LoadingState,
} from "@/components/common/QueryState";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useFeeReceipt } from "@/hooks/use-fees";
import { getErrorMessage } from "@/lib/errors";
import { formatCurrency, formatDate, studentName } from "@/lib/format";

const MODE_LABELS = {
  CASH: "Cash",
  UPI: "UPI",
  CHEQUE: "Cheque",
} as const;

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">{value || "—"}</dd>
    </div>
  );
}

export function ReceiptDialog({
  paymentId,
  onOpenChange,
}: {
  paymentId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const receiptQuery = useFeeReceipt(paymentId ?? "");
  const receipt = receiptQuery.data;

  return (
    <Dialog
      open={Boolean(paymentId)}
      onOpenChange={(open) => {
        if (!open) onOpenChange(false);
      }}
    >
      <DialogContent className="max-h-[95svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Fee receipt</DialogTitle>
          <DialogDescription>
            Print or keep this receipt for the collected payment.
          </DialogDescription>
        </DialogHeader>

        {receiptQuery.isPending ? (
          <LoadingState label="Loading receipt..." />
        ) : receiptQuery.isError ? (
          <ErrorState
            message={getErrorMessage(
              receiptQuery.error,
              "Unable to load receipt",
            )}
            onRetry={() => void receiptQuery.refetch()}
          />
        ) : receipt ? (
          <>
            <div className="receipt-print-area space-y-5 rounded-lg border bg-white p-5 text-black">
              <div className="border-b pb-4 text-center">
                <h2 className="text-xl font-semibold">
                  {receipt.school.name}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Fee Payment Receipt
                </p>
                <p className="mt-2 font-mono text-sm font-semibold">
                  {receipt.receiptNo}
                </p>
              </div>

              <dl className="grid gap-4 sm:grid-cols-2">
                <DetailRow
                  label="Student"
                  value={studentName(receipt.student)}
                />
                <DetailRow
                  label="Admission number"
                  value={receipt.student.admissionNo}
                />
                <DetailRow
                  label="Class and section"
                  value={`${receipt.class.name} · ${receipt.section.name}`}
                />
                <DetailRow
                  label="Roll number"
                  value={receipt.rollNo ?? "—"}
                />
                <DetailRow
                  label="Academic year"
                  value={receipt.academicYear.name}
                />
                <DetailRow
                  label="Payment date"
                  value={formatDate(receipt.paidOn)}
                />
                <DetailRow
                  label="Payment mode"
                  value={MODE_LABELS[receipt.mode]}
                />
                <DetailRow
                  label="Collected by"
                  value={receipt.collectedBy?.name ?? "—"}
                />
              </dl>

              <div className="rounded-md border-y py-4">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm text-muted-foreground">
                    Amount received
                  </span>
                  <span className="text-xl font-semibold">
                    {formatCurrency(receipt.amount)}
                  </span>
                </div>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Amount in words
                </p>
                <p className="mt-1 text-sm">{receipt.amountInWords}</p>
              </div>

              {receipt.remarks ? (
                <div>
                  <p className="text-xs text-muted-foreground">Remarks</p>
                  <p className="mt-1 text-sm">{receipt.remarks}</p>
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-8 pt-10 text-center text-xs text-muted-foreground">
                <div className="border-t pt-2">Collector signature</div>
                <div className="border-t pt-2">
                  Authorised signature
                </div>
              </div>
            </div>

            <DialogFooter className="no-print">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Close
              </Button>
              <Button type="button" onClick={() => window.print()}>
                <Printer />
                Print receipt
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
