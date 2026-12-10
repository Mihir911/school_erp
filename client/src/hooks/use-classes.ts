import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createSection,
  fetchClasses,
  fetchSections,
  updateSection,
} from "@/api/classes";

const CLASSES_KEY = ["classes"] as const;
const SECTIONS_KEY = ["sections"] as const;

export function useClasses() {
  return useQuery({ queryKey: CLASSES_KEY, queryFn: fetchClasses });
}

export function useSections() {
  return useQuery({ queryKey: SECTIONS_KEY, queryFn: fetchSections });
}

export function useCreateSection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createSection,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SECTIONS_KEY });
      void queryClient.invalidateQueries({ queryKey: CLASSES_KEY });
    },
  });
}

export function useUpdateSection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Parameters<typeof updateSection>[1];
    }) => updateSection(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SECTIONS_KEY });
      void queryClient.invalidateQueries({ queryKey: CLASSES_KEY });
    },
  });
}
