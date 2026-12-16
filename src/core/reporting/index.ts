/**
 * Core Reporting Barrel Export
 *
 * Exposes the canonical synchronous and async 202 report export pipeline
 * (`useReportExport`, `ReportExportRepository`, `ReportExportService`) outside `@core/ui/*`
 * so UI components stay decoupled from `getCoreContainer()` (`FE-040`).
 *
 * @module core/reporting
 */

export {
  useReportExport,
  type UseReportExportOptions,
  type UseReportExportReturn,
} from "./presentation/hooks/useReportExport";
export { ReportExportRepository } from "./data/repositories/ReportExportRepository";
export { ReportExportService } from "./data/services/ReportExportService";
export { REPORT_ENDPOINTS } from "./data/services/report-export.endpoints";
export type { IReportExportRepository } from "./domain/interfaces/IReportExportRepository";
export type {
  CanonicalReportFormat,
  ReportExportPhase,
  ReportExportProgress,
  ReportExportRequest,
  ReportLocale,
  ReportOrientation,
} from "./domain/types";
