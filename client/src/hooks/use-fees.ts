import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createFeeHead,
  createFeePayment,
  deleteFeeHead,
  fetchDues,
  fetchFeeHeads,
  fetchFeePayments,
  fetchFeeReceipt,
  fetchFeeStructure,
  saveFeeStructure,
  updateFeeHead,
  type DuesFilters,
  type FeePaymentFilters,
} from "@/api/fees";

const FEES_KEY = ["fees"] as const;
const HEADS_KEY = [...FEES_KEY, "heads"] as const;
const STRUCTURE_KEY = [...FEES_KEY, "structure"] as const;
const DUES_KEY = [...FEES_KEY, "dues"] as const;
const PAYMENTS_KEY = [...FEES_KEY, "payments"] as const;
const RECEIPT_KEY = [...FEES_KEY, "receipt"] as const;

function invalidateStudentFees(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  void queryClient.invalidateQueries({ queryKey: ["student"] });
  void queryClient.invalidateQueries({ queryKey: ["students"] });
}

export function useFeeHeads() {
  return useQuery({
    queryKey: HEADS_KEY,
    queryFn: fetchFeeHeads,
  });
}

export function useFeeStructure(classId: string, academicYearId: string) {
  return useQuery({
    queryKey: [...STRUCTURE_KEY, classId, academicYearId],
    queryFn: () => fetchFeeStructure(classId, academicYearId),
    enabled: Boolean(classId && academicYearId),
  });
}

export function useDues(filters: DuesFilters, enabled = true) {
  return useQuery({
    queryKey: [...DUES_KEY, filters],
    queryFn: () => fetchDues(filters),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useFeePayments(filters: FeePaymentFilters) {
  return useQuery({
    queryKey: [...PAYMENTS_KEY, filters],
    queryFn: () => fetchFeePayments(filters),
    placeholderData: keepPreviousData,
  });
}

export function useFeeReceipt(id: string) {
  return useQuery({
    queryKey: [...RECEIPT_KEY, id],
    queryFn: () => fetchFeeReceipt(id),
    enabled: Boolean(id),
  });
}

export function useCreateFeeHead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createFeeHead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: HEADS_KEY });
      void queryClient.invalidateQueries({ queryKey: STRUCTURE_KEY });
    },
  });
}

export function useUpdateFeeHead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Parameters<typeof updateFeeHead>[1];
    }) => updateFeeHead(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: HEADS_KEY });
      void queryClient.invalidateQueries({ queryKey: STRUCTURE_KEY });
    },
  });
}

export function useDeleteFeeHead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteFeeHead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: HEADS_KEY });
      void queryClient.invalidateQueries({ queryKey: STRUCTURE_KEY });
    },
  });
}

export function useSaveFeeStructure() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveFeeStructure,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STRUCTURE_KEY });
      void queryClient.invalidateQueries({ queryKey: DUES_KEY });
      invalidateStudentFees(queryClient);
    },
  });
}

export function useCreateFeePayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createFeePayment,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: DUES_KEY });
      void queryClient.invalidateQueries({ queryKey: PAYMENTS_KEY });
      void queryClient.invalidateQueries({ queryKey: RECEIPT_KEY });
      invalidateStudentFees(queryClient);
    },
  });
}
