import type { StudentStatus } from "@/api/students";

export const STUDENT_STATUS_LABELS: Record<StudentStatus, string> = {
  ACTIVE: "Active",
  LEFT: "Left",
  TRANSFERRED: "Transferred",
};

export function studentStatusVariant(
  status: StudentStatus,
): "secondary" | "outline" | "destructive" {
  if (status === "ACTIVE") return "secondary";
  if (status === "LEFT") return "destructive";
  return "outline";
}
