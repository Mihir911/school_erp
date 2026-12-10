type ApiSuccess<T> = { data: T };
type ApiFailure = { error: { message: string; code: string } };

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, message: string, code: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

type RequestOptions = {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
};

function redirectToLoginIfNeeded(status: number, path: string): void {
  if (status !== 401) return;
  if (path === "/api/auth/login") return;
  if (window.location.pathname === "/login") return;
  window.location.assign("/login");
}

async function request<T>(path: string, options: RequestOptions): Promise<T> {
  const hasBody = options.body !== undefined;
  const response = await fetch(path, {
    method: options.method,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
    },
    body: hasBody ? JSON.stringify(options.body) : undefined,
  });

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const failure = body as ApiFailure | null;
    redirectToLoginIfNeeded(response.status, path);
    throw new ApiError(
      response.status,
      failure?.error?.message ??
        `Request failed with status ${response.status}`,
      failure?.error?.code ?? "REQUEST_FAILED",
    );
  }

  return (body as ApiSuccess<T>).data;
}

export function apiGet<T>(path: string): Promise<T> {
  return request<T>(path, { method: "GET" });
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, { method: "POST", body });
}

export function apiPut<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, { method: "PUT", body });
}

export function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, { method: "PATCH", body });
}

export function apiDelete<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, { method: "DELETE", body });
}
