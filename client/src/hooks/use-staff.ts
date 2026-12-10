import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createStaff,
  fetchStaff,
  resetStaffPassword,
  setStaffStatus,
  updateStaff,
} from "@/api/staff";

const STAFF_KEY = ["staff"] as const;

export function useStaff() {
  return useQuery({ queryKey: STAFF_KEY, queryFn: fetchStaff });
}

export function useCreateStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createStaff,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STAFF_KEY });
    },
  });
}

export function useUpdateStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Parameters<typeof updateStaff>[1];
    }) => updateStaff(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STAFF_KEY });
    },
  });
}

export function useSetStaffStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      setStaffStatus(id, isActive),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STAFF_KEY });
    },
  });
}

export function useResetStaffPassword() {
  return useMutation({
    mutationFn: ({ id, password }: { id: string; password: string }) =>
      resetStaffPassword(id, password),
  });
}
