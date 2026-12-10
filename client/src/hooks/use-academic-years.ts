import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createAcademicYear,
  fetchAcademicYears,
  setCurrentAcademicYear,
} from "@/api/academic-years";

const ACADEMIC_YEARS_KEY = ["academic-years"] as const;

export function useAcademicYears() {
  return useQuery({
    queryKey: ACADEMIC_YEARS_KEY,
    queryFn: fetchAcademicYears,
  });
}

export function useCreateAcademicYear() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createAcademicYear,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ACADEMIC_YEARS_KEY });
    },
  });
}

export function useSetCurrentAcademicYear() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: setCurrentAcademicYear,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ACADEMIC_YEARS_KEY });
    },
  });
}
