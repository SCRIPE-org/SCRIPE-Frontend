import { V1 } from "@/core/config/api-endpoints/_shared";

export const DEPARTMENT_ENDPOINTS = {
  LIST: `${V1}/Departments`,
  BY_ID: (id: string) => `${V1}/Departments/${id}`,
  CREATE: `${V1}/Departments`,
  UPDATE: (id: string) => `${V1}/Departments/${id}`,
  STATUS: (id: string) => `${V1}/Departments/${id}/status`,
  DELETE: (id: string) => `${V1}/Departments/${id}`,
  BRANCHES: `${V1}/Branches`,
} as const;
