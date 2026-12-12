import { V1 } from "@core/config/api-endpoints/_shared";

/** Canonical Reporting HTTP endpoint builders (relative to API baseURL). */
export const REPORT_ENDPOINTS = {
  GENERATE: `${V1}/reports/generate`,
  JOB_STATUS: (jobId: string) => `${V1}/data-transfer/jobs/${encodeURIComponent(jobId)}`,
  JOB_CANCEL: (jobId: string) => `${V1}/data-transfer/jobs/${encodeURIComponent(jobId)}/cancel`,
  JOB_DOWNLOAD: (jobId: string) => `${V1}/reports/jobs/${encodeURIComponent(jobId)}/download`,
} as const;
