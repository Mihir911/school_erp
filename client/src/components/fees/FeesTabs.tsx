import { NavLink } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/fees/collect", label: "Collect fee", roles: ["ADMIN", "ACCOUNTANT"] },
  { to: "/fees/dues", label: "Dues", roles: ["ADMIN", "ACCOUNTANT"] },
  {
    to: "/fees/payments",
    label: "Payments",
    roles: ["ADMIN", "ACCOUNTANT"],
  },
  { to: "/fees/structure", label: "Fee structure", roles: ["ADMIN"] },
] as const;

export function FeesTabs() {
  const { user } = useAuth();
  const visibleTabs = TABS.filter(
    (tab) =>
      !user || (tab.roles as readonly string[]).includes(user.role),
  );

  return (
    <div className="overflow-x-auto border-b">
      <nav className="flex min-w-max gap-1" aria-label="Fees sections">
        {visibleTabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              cn(
                "-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
