import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchAttendanceReport,
  fetchAttendanceSheet,
  saveAttendanceSheet,
  type SaveAttendanceInput,
} from "@/api/attendance";

const ATTENDANCE_KEY = ["attendance"] as const;

export function useAttendanceSheet(sectionId: string, date: string) {
  return useQuery({
    queryKey: [...ATTENDANCE_KEY, "sheet", sectionId, date],
    queryFn: () => fetchAttendanceSheet(sectionId, date),
    enabled: Boolean(sectionId && date),
  });
}

export function useAttendanceReport(sectionId: string, month: string) {
  return useQuery({
    queryKey: [...ATTENDANCE_KEY, "report", sectionId, month],
    queryFn: () => fetchAttendanceReport(sectionId, month),
    enabled: Boolean(sectionId && month),
  });
}

export function useSaveAttendance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SaveAttendanceInput) => saveAttendanceSheet(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ATTENDANCE_KEY });
    },
  });
}
