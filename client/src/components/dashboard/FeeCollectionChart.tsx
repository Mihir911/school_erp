import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardMonthlyCollection } from "@/api/dashboard";
import { EmptyState } from "@/components/common/QueryState";
import { formatCurrency, formatShortMonth } from "@/lib/format";

const compactFormatter = new Intl.NumberFormat("en-IN", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function FeeCollectionChart({
  data,
}: {
  data: DashboardMonthlyCollection[];
}) {
  const chartData = data.map((point) => ({
    ...point,
    collectedValue: Number(point.collected),
  }));

  if (chartData.every((point) => point.collectedValue === 0)) {
    return (
      <EmptyState
        title="No fee collections"
        description="Collections for the last 6 months will appear here."
      />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
        >
          <CartesianGrid
            stroke="var(--border)"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="month"
            tickFormatter={(value: string) => formatShortMonth(value)}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          />
          <YAxis
            tickFormatter={(value: number) =>
              `Rs. ${compactFormatter.format(value)}`
            }
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            width={64}
          />
          <Tooltip
            labelFormatter={(label) => formatShortMonth(String(label))}
            formatter={(value) => [
              formatCurrency(Number(value)),
              "Collected",
            ]}
            contentStyle={{
              borderRadius: 8,
              borderColor: "var(--border)",
              background: "var(--popover)",
              color: "var(--popover-foreground)",
            }}
          />
          <Bar
            dataKey="collectedValue"
            fill="var(--chart-2)"
            radius={[4, 4, 0, 0]}
            maxBarSize={56}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
