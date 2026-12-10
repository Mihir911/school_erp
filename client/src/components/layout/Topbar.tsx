import { Loader2, LogOut, Menu } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ROLE_LABELS } from "@/api/auth";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { APP_NAME } from "@/lib/app";
import { Brand, SidebarNav } from "./Sidebar";

export function Topbar() {
  const { user, logout, isLoggingOut } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  }

  return (
    <header className="flex h-14 items-center gap-3 border-b bg-background px-4">
      <Sheet>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Open navigation"
          >
            <Menu />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Brand />
          <SidebarNav />
        </SheetContent>
      </Sheet>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{APP_NAME}</p>
      </div>
      {user ? (
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden text-right sm:block">
            <p className="max-w-40 truncate text-sm font-medium leading-tight">
              {user.name}
            </p>
            <p className="text-xs text-muted-foreground">
              {ROLE_LABELS[user.role]}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            disabled={isLoggingOut}
            aria-label="Sign out"
          >
            {isLoggingOut ? (
              <Loader2 className="animate-spin" />
            ) : (
              <LogOut />
            )}
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      ) : null}
    </header>
  );
}
