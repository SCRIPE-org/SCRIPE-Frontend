import { V1 } from "@/core/config/api-endpoints/_shared";

export const JOB_ENDPOINTS = {
  DEFINITIONS_LIST: `${V1}/job-definitions`,
  DEFINITIONS_BY_ID: (id: string) => `${V1}/job-definitions/${id}`,
  DEFINITIONS_CREATE: `${V1}/job-definitions`,
  DEFINITIONS_UPDATE: (id: string) => `${V1}/job-definitions/${id}`,
  DEFINITIONS_DELETE: (id: string) => `${V1}/job-definitions/${id}`,

  GRADES_LIST: `${V1}/job-grades`,
  GRADES_BY_ID: (id: string) => `${V1}/job-grades/${id}`,
  GRADES_CREATE: `${V1}/job-grades`,
  GRADES_UPDATE: (id: string) => `${V1}/job-grades/${id}`,
  GRADES_DELETE: (id: string) => `${V1}/job-grades/${id}`,
} as const;
