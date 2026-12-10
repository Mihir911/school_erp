import { apiGet } from "./client";

export type Health = {
  status: string;
};

export function getHealth(): Promise<Health> {
  return apiGet<Health>("/api/health");
}
