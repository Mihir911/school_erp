import { Link } from "react-router-dom";
import { ArrowRight, ReceiptText } from "lucide-react";
import type { FeePayment } from "@/api/fees";
import { EmptyState } from "@/components/common/QueryState";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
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
import { formatCurrency, formatDate, studentName } from "@/lib/format";

export function RecentPaymentsTable({
  payments,
}: {
  payments: FeePayment[];
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ReceiptText className="size-4" />
          Recent payments
        </CardTitle>
        <CardDescription>
          Latest fee payments collected by the school.
        </CardDescription>
        <CardAction>
          <Link
            to="/fees/payments"
            className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            View all
            <ArrowRight className="size-3.5" />
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {payments.length === 0 ? (
          <EmptyState
            title="No payments yet"
            description="Collected fee payments will appear here."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="whitespace-normal">
                    <p className="font-medium">
                      {studentName(payment.student)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {payment.receiptNo}
                    </p>
                  </TableCell>
                  <TableCell>{formatDate(payment.paidOn)}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{payment.mode}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(payment.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
