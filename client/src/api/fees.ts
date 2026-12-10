import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  apiPut,
} from "./client";

export type PaymentMode = "CASH" | "UPI" | "CHEQUE";

export type FeeHead = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
};

export type FeeHeadInput = {
  name: string;
  description: string | null;
};

export type FeeStructureItem = {
  feeHeadId: string;
  name: string;
  description: string | null;
  amount: string;
  dueDate: string | null;
  structureId: string | null;
};

export type FeeStructure = {
  class: { id: string; name: string };
  academicYear: { id: string; name: string };
  items: FeeStructureItem[];
  total: string;
};

export type SaveFeeStructureInput = {
  classId: string;
  academicYearId: string;
  items: {
    feeHeadId: string;
    amount: string;
    dueDate: string | null;
  }[];
};

export type DuesStudent = {
  enrollmentId: string;
  rollNo: number | null;
  student: {
    id: string;
    admissionNo: string;
    firstName: string;
    lastName: string;
    status: "ACTIVE" | "LEFT" | "TRANSFERRED";
  };
  class: { id: string; name: string };
  section: { id: string; name: string };
  totalFee: string;
  totalPaid: string;
  due: string;
};

export type DuesResponse = {
  academicYear: { id: string; name: string } | null;
  pendingTotal: string;
  students: DuesStudent[];
};

export type DuesFilters = {
  classId?: string;
  sectionId?: string;
  search?: string;
};

export type FeePayment = {
  id: string;
  amount: string;
  paidOn: string;
  mode: PaymentMode;
  receiptNo: string;
  remarks: string | null;
  collectedById: string;
  collectedBy?: { id: string; name: string };
  enrollmentId: string;
  student: {
    id: string;
    admissionNo: string;
    firstName: string;
    lastName: string;
    status: "ACTIVE" | "LEFT" | "TRANSFERRED";
  };
  class: { id: string; name: string };
  section: { id: string; name: string };
  rollNo: number | null;
  academicYear: { id: string; name: string };
};

export type FeeReceipt = FeePayment & {
  school: { name: string };
  amountInWords: string;
};

export type CreateFeePaymentInput = {
  enrollmentId: string;
  amount: string;
  mode: PaymentMode;
  remarks: string | null;
};

export type FeePaymentFilters = {
  from?: string;
  to?: string;
  mode?: PaymentMode;
  classId?: string;
  page?: number;
  pageSize?: number;
};

export type FeePaymentsPage = {
  payments: FeePayment[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

function structureQuery(classId: string, academicYearId: string): string {
  const params = new URLSearchParams({ classId, academicYearId });
  return params.toString();
}

function duesQuery(filters: DuesFilters): string {
  const params = new URLSearchParams();

  if (filters.classId) params.set("classId", filters.classId);
  if (filters.sectionId) params.set("sectionId", filters.sectionId);
  if (filters.search) params.set("search", filters.search);

  const query = params.toString();
  return query ? `?${query}` : "";
}

function paymentsQuery(filters: FeePaymentFilters): string {
  const params = new URLSearchParams();

  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.mode) params.set("mode", filters.mode);
  if (filters.classId) params.set("classId", filters.classId);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.pageSize) params.set("pageSize", String(filters.pageSize));

  const query = params.toString();
  return query ? `?${query}` : "";
}

export function fetchFeeHeads(): Promise<FeeHead[]> {
  return apiGet<FeeHead[]>("/api/fees/heads");
}

export function createFeeHead(input: FeeHeadInput): Promise<FeeHead> {
  return apiPost<FeeHead>("/api/fees/heads", input);
}

export function updateFeeHead(
  id: string,
  input: Partial<FeeHeadInput>,
): Promise<FeeHead> {
  return apiPatch<FeeHead>(
    `/api/fees/heads/${encodeURIComponent(id)}`,
    input,
  );
}

export function deleteFeeHead(id: string): Promise<{ success: boolean }> {
  return apiDelete<{ success: boolean }>(
    `/api/fees/heads/${encodeURIComponent(id)}`,
  );
}

export function fetchFeeStructure(
  classId: string,
  academicYearId: string,
): Promise<FeeStructure> {
  return apiGet<FeeStructure>(
    `/api/fees/structure?${structureQuery(classId, academicYearId)}`,
  );
}

export function saveFeeStructure(
  input: SaveFeeStructureInput,
): Promise<FeeStructure> {
  return apiPut<FeeStructure>("/api/fees/structure", input);
}

export function fetchDues(filters: DuesFilters = {}): Promise<DuesResponse> {
  return apiGet<DuesResponse>(`/api/fees/dues${duesQuery(filters)}`);
}

export function fetchFeePayments(
  filters: FeePaymentFilters = {},
): Promise<FeePaymentsPage> {
  return apiGet<FeePaymentsPage>(
    `/api/fees/payments${paymentsQuery(filters)}`,
  );
}

export function createFeePayment(
  input: CreateFeePaymentInput,
): Promise<FeePayment> {
  return apiPost<FeePayment>("/api/fees/payments", input);
}

export function fetchFeeReceipt(id: string): Promise<FeeReceipt> {
  return apiGet<FeeReceipt>(
    `/api/fees/payments/${encodeURIComponent(id)}/receipt`,
  );
}
