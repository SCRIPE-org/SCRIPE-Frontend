import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * Endpoint paths for StaffMember / Employee operations
 */
export const STAFF_MEMBER_ENDPOINTS = {
  LIST: `${V1}/staff-members`,
  BY_ID: (id: string) => `${V1}/staff-members/${id}`,
  CREATE: `${V1}/staff-members`,
  UPDATE: (id: string) => `${V1}/staff-members/${id}`,
  DELETE: (id: string) => `${V1}/staff-members/${id}`,
  TRANSFER: (id: string) => `${V1}/staff-members/${id}/transfer`,
  CHANGE_JOB: (id: string) => `${V1}/staff-members/${id}/change-job`,
  CHANGE_MANAGER: (id: string) => `${V1}/staff-members/${id}/change-manager`,
  EVALUATE_PROBATION: (id: string) => `${V1}/staff-members/${id}/evaluate-probation`,
  TERMINATE: (id: string) => `${V1}/staff-members/${id}/terminate`,
  HISTORY: (id: string) => `${V1}/staff-members/${id}/history`,
  BRANCHES: `${V1}/Branches`,
  DEPARTMENTS: `${V1}/Departments`,
  JOB_DEFINITIONS: `${V1}/job-definitions`,
  JOB_GRADES: `${V1}/job-grades`,
  ADMINS_SEARCH: `${V1}/Admins`,
  CUSTOMER_ACCOUNTS_SEARCH: `${V1}/customer-accounts`,
} as const;
