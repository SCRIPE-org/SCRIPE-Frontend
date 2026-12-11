import { V1 } from "@core/config/api-endpoints/_shared";
import type { DataTransferJobStatus } from "@core/data-exchange/domain/types-common";

/** Canonical output formats supported by `/v1/reports/generate`. */
export type CanonicalReportFormat = "pdf" | "xlsx" | "csv";

/** Report rendering language and text directionality. */
export type ReportLocale = "en" | "ar";

/** Page orientation for Executive/Operational PDF rendering. */
export type ReportOrientation = "portrait" | "landscape";

/** Request payload dispatched to `POST /v1/reports/generate`. */
export interface ReportExportRequest {
  reportKey: string;
  format: CanonicalReportFormat;
  locale: ReportLocale;
  orientation?: ReportOrientation;
  dateFrom?: string;
  dateTo?: string;
  search?: string | null;
  filters?: Record<string, unknown> | null;
  filenamePrefix?: string;
}

/** Lifecycle phases for synchronous and async 202 report generation. */
export type ReportExportPhase =
  | "idle"
  | "submitting"
  | "polling"
  | "downloading"
  | "completed"
  | "cancelled"
  | "error";

/** Live row progress telemetry tracked during async 202 report jobs. */
export interface ReportExportProgress {
  jobId: string;
  status: DataTransferJobStatus;
  totalRows: number;
  processedRows: number;
  progressPercent: number;
}

/** Canonical DataTransfer & Reporting HTTP endpoint builders (relative to API baseURL). */
export const REPORT_ENDPOINTS = {
  GENERATE: `${V1}/reports/generate`,
  JOB_STATUS: (jobId: string) => `${V1}/data-transfer/jobs/${encodeURIComponent(jobId)}`,
  JOB_CANCEL: (jobId: string) => `${V1}/data-transfer/jobs/${encodeURIComponent(jobId)}/cancel`,
  JOB_DOWNLOAD: (jobId: string) => `${V1}/reports/jobs/${encodeURIComponent(jobId)}/download`,
} as const;
