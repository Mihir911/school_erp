import {
  BookOpen,
  CalendarCheck,
  CalendarDays,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import type { Role } from "@/api/auth";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/use-auth";
import { APP_NAME, APP_TAGLINE } from "@/lib/app";
import { cn } from "@/lib/utils";

const ALL_ROLES: Role[] = ["ADMIN", "TEACHER", "ACCOUNTANT"];

type NavItem = {
  label: string;
  icon: LucideIcon;
  to?: string;
  roles: Role[];
};

const navItems: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, to: "/", roles: ALL_ROLES },
  {
    label: "Academic years",
    icon: CalendarDays,
    to: "/academic-years",
    roles: ["ADMIN"],
  },
  { label: "Students", icon: Users, to: "/students", roles: ALL_ROLES },
  {
    label: "Staff",
    icon: GraduationCap,
    to: "/staff",
    roles: ["ADMIN"],
  },
  {
    label: "Classes",
    icon: BookOpen,
    to: "/classes",
    roles: ["ADMIN"],
  },
  {
    label: "Attendance",
    icon: CalendarCheck,
    to: "/attendance",
    roles: ["ADMIN", "TEACHER"],
  },
  {
    label: "Fees",
    icon: Wallet,
    to: "/fees/collect",
    roles: ["ADMIN", "ACCOUNTANT"],
  },
  { label: "Settings", icon: Settings, roles: ["ADMIN"] },
];

export function Brand() {
  return (
    <div className="flex items-center gap-3 px-4 py-4">
      <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <GraduationCap className="size-5" />
      </div>
      <div className="min-w-0 leading-tight">
        <p className="truncate text-sm font-semibold" title={APP_NAME}>
          {APP_NAME}
        </p>
        <p className="text-xs text-muted-foreground">{APP_TAGLINE} · Demo</p>
      </div>
    </div>
  );
}

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  const visibleItems = navItems.filter(
    (item) => !user || item.roles.includes(user.role),
  );

  return (
    <nav className="flex flex-col gap-1 p-3">
      {visibleItems.map((item) => {
        const Icon = item.icon;

        if (!item.to) {
          return (
            <span
              key={item.label}
              title="Coming soon"
              className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground/50"
            >
              <Icon className="size-4" />
              {item.label}
            </span>
          );
        }

        return (
          <NavLink
            key={item.label}
            to={item.to}
            end={item.to === "/"}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                isActive && "bg-muted text-foreground",
              )
            }
          >
            <Icon className="size-4" />
            {item.label}
          </NavLink>
        );
      })}
    </nav>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground md:flex">
      <Brand />
      <Separator />
      <SidebarNav />
      <p className="mt-auto px-4 py-4 text-xs text-muted-foreground">
        {APP_TAGLINE} · Demo school
      </p>
    </aside>
  );
}
