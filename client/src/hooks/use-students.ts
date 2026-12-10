import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createStudent,
  fetchStudent,
  fetchStudents,
  setStudentStatus,
  updateStudent,
  type StudentListFilters,
} from "@/api/students";

const STUDENTS_KEY = ["students"] as const;
const STUDENT_KEY = ["student"] as const;

export function useStudents(filters: StudentListFilters) {
  return useQuery({
    queryKey: [...STUDENTS_KEY, filters],
    queryFn: () => fetchStudents(filters),
    placeholderData: keepPreviousData,
  });
}

export function useStudent(id: string) {
  return useQuery({
    queryKey: [...STUDENT_KEY, id],
    queryFn: () => fetchStudent(id),
    enabled: Boolean(id),
  });
}

export function useCreateStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createStudent,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STUDENTS_KEY });
    },
  });
}

export function useUpdateStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Parameters<typeof updateStudent>[1];
    }) => updateStudent(id, input),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: STUDENTS_KEY });
      void queryClient.invalidateQueries({
        queryKey: [...STUDENT_KEY, variables.id],
      });
    },
  });
}

export function useSetStudentStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: Parameters<typeof setStudentStatus>[1];
    }) => setStudentStatus(id, status),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: STUDENTS_KEY });
      void queryClient.invalidateQueries({
        queryKey: [...STUDENT_KEY, variables.id],
      });
    },
  });
}
