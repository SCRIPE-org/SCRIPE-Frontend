import type {
  AcademyFeesReceivablesResponse,
  FeesReceivablesFilters,
} from "../entities/AcademyReceivable";

/**
 * Repository contract for Academy fees and receivables reconciliation.
 */
export interface IAcademyFinanceRepository {
  getFeesReceivables(filters?: FeesReceivablesFilters): Promise<AcademyFeesReceivablesResponse>;
  getExportUrl(filters?: FeesReceivablesFilters): string;
  exportCsv(filters?: FeesReceivablesFilters, signal?: AbortSignal): Promise<Blob>;
}
