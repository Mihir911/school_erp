import { Link } from "react-router-dom";
import { ArrowRight, WalletCards } from "lucide-react";
import type { DashboardPendingStudent } from "@/api/dashboard";
import { EmptyState } from "@/components/common/QueryState";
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
import { formatCurrency, studentName } from "@/lib/format";

export function PendingDuesTable({
  students,
}: {
  students: DashboardPendingStudent[];
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <WalletCards className="size-4" />
          Top pending dues
        </CardTitle>
        <CardDescription>
          Students with the highest outstanding fees.
        </CardDescription>
        <CardAction>
          <Link
            to="/fees/dues"
            className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            View all
            <ArrowRight className="size-3.5" />
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {students.length === 0 ? (
          <EmptyState
            title="No pending dues"
            description="All students are up to date."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Class</TableHead>
                <TableHead className="text-right">Due</TableHead>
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
                  </TableCell>
                  <TableCell className="text-right font-medium text-destructive">
                    {formatCurrency(student.due)}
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
