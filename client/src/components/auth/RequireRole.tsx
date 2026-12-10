import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import type { Role } from "@/api/auth";
import { useAuth } from "@/hooks/use-auth";

export function RequireRole({
  roles,
  children,
}: {
  roles: Role[];
  children: ReactNode;
}) {
  const { user } = useAuth();

  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
