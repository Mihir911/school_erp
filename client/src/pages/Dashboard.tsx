import {
  CalendarCheck,
  IndianRupee,
  Percent,
  UserCheck,
  Users,
  UserX,
  Wallet,
  WalletCards,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useDashboard } from "@/hooks/use-dashboard";
import { ErrorState, LoadingState } from "@/components/common/QueryState";
import { AttendanceTrendChart } from "@/components/dashboard/AttendanceTrendChart";
import { DashboardStatCard } from "@/components/dashboard/DashboardStatCard";
import { FeeCollectionChart } from "@/components/dashboard/FeeCollectionChart";
import { PendingDuesTable } from "@/components/dashboard/PendingDuesTable";
import { RecentPaymentsTable } from "@/components/dashboard/RecentPaymentsTable";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getErrorMessage } from "@/lib/errors";
import { formatCurrency, formatDate } from "@/lib/format";

export function Dashboard() {
  const { user } = useAuth();
  const dashboardQuery = useDashboard();

  const role = user?.role;
  const showAttendance = role === "ADMIN" || role === "TEACHER";
  const showFees = role === "ADMIN" || role === "ACCOUNTANT";
  const data = dashboardQuery.data;

  const subtitle =
    role === "TEACHER"
      ? "Attendance overview for the school."
      : role === "ACCOUNTANT"
        ? "Fee collection and pending dues overview."
        : "School overview across students, attendance, and fees.";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>

      {dashboardQuery.isPending ? (
        <LoadingState label="Loading dashboard..." />
      ) : dashboardQuery.isError ? (
        <ErrorState
          message={getErrorMessage(
            dashboardQuery.error,
            "Unable to load dashboard",
          )}
          onRetry={() => void dashboardQuery.refetch()}
        />
      ) : data ? (
        <>
          {role === "ADMIN" ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <DashboardStatCard
                label="Students"
                value={String(data.totalStudents)}
                description="Active students"
                icon={Users}
              />
              <DashboardStatCard
                label="Attendance today"
                value={`${data.todayAttendance.percentage}%`}
                description={
                  data.todayAttendance.marked > 0
                    ? `${data.todayAttendance.present} present · ${data.todayAttendance.absent} absent`
                    : "Not marked yet"
                }
                icon={CalendarCheck}
              />
              <DashboardStatCard
                label="Collected this month"
                value={formatCurrency(data.feesCollectedThisMonth)}
                description="Fee payments received"
                icon={IndianRupee}
              />
              <DashboardStatCard
                label="Pending dues"
                value={formatCurrency(data.totalPending)}
                description="Across the current academic year"
                icon={WalletCards}
              />
            </div>
          ) : role === "TEACHER" ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <DashboardStatCard
                label="Present today"
                value={String(data.todayAttendance.present)}
                description={
                  data.todayAttendance.marked > 0
                    ? `${data.todayAttendance.marked} marked`
                    : "Not marked yet"
                }
                icon={UserCheck}
              />
              <DashboardStatCard
                label="Absent today"
                value={String(data.todayAttendance.absent)}
                description="Includes only marked students"
                icon={UserX}
              />
              <DashboardStatCard
                label="Attendance rate"
                value={`${data.todayAttendance.percentage}%`}
                description={formatDate(data.todayAttendance.date)}
                icon={Percent}
              />
            </div>
          ) : role === "ACCOUNTANT" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <DashboardStatCard
                label="Collected this month"
                value={formatCurrency(data.feesCollectedThisMonth)}
                description="Fee payments received"
                icon={IndianRupee}
              />
              <DashboardStatCard
                label="Pending dues"
                value={formatCurrency(data.totalPending)}
                description="Across the current academic year"
                icon={WalletCards}
              />
            </div>
          ) : null}

          {showAttendance || showFees ? (
            <div
              className={cn(
                "grid gap-4",
                showAttendance && showFees && "lg:grid-cols-2",
              )}
            >
              {showAttendance ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CalendarCheck className="size-4" />
                      Attendance trend
                    </CardTitle>
                    <CardDescription>
                      Daily attendance over the last 7 school days.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <AttendanceTrendChart data={data.attendanceTrend} />

                    <div className="mt-6 border-t pt-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-medium">
                          Lowest attendance today
                        </p>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(data.todayAttendance.date)}
                        </span>
                      </div>
                      {data.todayAttendance.lowestClasses.length === 0 ? (
                        <p className="py-4 text-sm text-muted-foreground">
                          No attendance marked today.
                        </p>
                      ) : (
                        <div className="mt-3 space-y-2">
                          {data.todayAttendance.lowestClasses.map(
                            (schoolClass) => (
                              <div
                                key={schoolClass.classId}
                                className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium">
                                    {schoolClass.className}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {schoolClass.present} present ·{" "}
                                    {schoolClass.absent} absent
                                  </p>
                                </div>
                                <Badge variant="outline">
                                  {schoolClass.percentage}%
                                </Badge>
                              </div>
                            ),
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ) : null}

              {showFees ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Wallet className="size-4" />
                      Fee collection
                    </CardTitle>
                    <CardDescription>
                      Collections over the last 6 months.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <FeeCollectionChart data={data.monthlyCollection} />
                  </CardContent>
                </Card>
              ) : null}
            </div>
          ) : null}

          {showFees ? (
            <div className="grid gap-4 xl:grid-cols-2">
              <PendingDuesTable students={data.topPendingStudents} />
              <RecentPaymentsTable payments={data.recentPayments} />
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
