import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useHealth } from "@/hooks/use-health";

const placeholderStats = [
  { label: "Students", value: "—" },
  { label: "Staff", value: "—" },
  { label: "Present today", value: "—" },
  { label: "Pending dues", value: "Rs. —" },
];

function ApiStatus() {
  const health = useHealth();

  if (health.status === "pending") {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Checking API…
      </div>
    );
  }

  if (health.status === "error") {
    return (
      <div className="flex items-center gap-2 text-sm text-destructive">
        <AlertCircle className="size-4" />
        {health.error.message}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 text-sm">
      <CheckCircle2 className="size-4 text-emerald-600" />
      API is <span className="font-medium">{health.data.status}</span>
    </div>
  );
}

export function Dashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Overview will appear here once the modules are wired up.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {placeholderStats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-2xl">{stat.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>API status</CardTitle>
          <CardDescription>
            Live check against GET /api/health through the Vite proxy.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ApiStatus />
        </CardContent>
      </Card>
    </div>
  );
}
