import { Outlet, useLocation } from "react-router-dom";
import { usePageTitle } from "@/hooks/use-page-title";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

const PAGE_TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/academic-years": "Academic years",
  "/attendance": "Attendance",
  "/attendance/report": "Attendance report",
  "/classes": "Classes and sections",
  "/fees": "Fees",
  "/fees/collect": "Fee collection",
  "/fees/dues": "Pending dues",
  "/fees/payments": "Fee payments",
  "/fees/structure": "Fee structure",
  "/staff": "Staff",
  "/students": "Students",
};

function getPageTitle(pathname: string): string {
  const path = pathname.replace(/\/+$/, "") || "/";

  if (path.startsWith("/students/")) {
    return "Student profile";
  }

  return PAGE_TITLES[path] ?? "Page not found";
}

export function AppLayout() {
  const { pathname } = useLocation();

  usePageTitle(getPageTitle(pathname));

  return (
    <div className="flex min-h-svh bg-background">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
