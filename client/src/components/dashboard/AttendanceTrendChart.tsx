import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardAttendanceTrendPoint } from "@/api/dashboard";
import { EmptyState } from "@/components/common/QueryState";
import { formatDate, formatShortDate } from "@/lib/format";

export function AttendanceTrendChart({
  data,
}: {
  data: DashboardAttendanceTrendPoint[];
}) {
  const chartData = data.map((point) => ({
    ...point,
    percentage: point.marked > 0 ? point.percentage : null,
  }));

  if (chartData.every((point) => point.percentage === null)) {
    return (
      <EmptyState
        title="No attendance recorded"
        description="Attendance for the last 7 school days will appear here."
      />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={chartData}
          margin={{ top: 8, right: 12, bottom: 0, left: -12 }}
        >
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis
            dataKey="date"
            tickFormatter={(value: string) => formatShortDate(value)}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          />
          <YAxis
            domain={[0, 100]}
            tickFormatter={(value: number) => `${value}%`}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            width={44}
          />
          <Tooltip
            labelFormatter={(label) => formatDate(String(label))}
            formatter={(value) => [`${value}%`, "Attendance"]}
            contentStyle={{
              borderRadius: 8,
              borderColor: "var(--border)",
              background: "var(--popover)",
              color: "var(--popover-foreground)",
            }}
          />
          <Line
            type="monotone"
            dataKey="percentage"
            stroke="var(--chart-3)"
            strokeWidth={2}
            dot={{ r: 3, fill: "var(--chart-3)" }}
            activeDot={{ r: 5 }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
