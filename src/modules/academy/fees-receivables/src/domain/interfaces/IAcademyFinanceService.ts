import type {
  AcademyFeesReceivablesResponse,
  FeesReceivablesFilters,
} from "../entities/AcademyReceivable";

/**
 * Service contract for Academy fees and receivables queries and authenticated CSV export.
 */
export interface IAcademyFinanceService {
  getFeesReceivables(filters?: FeesReceivablesFilters): Promise<AcademyFeesReceivablesResponse>;
  getExportUrl(filters?: FeesReceivablesFilters): string;
  exportCsv(filters?: FeesReceivablesFilters, signal?: AbortSignal): Promise<Blob>;
}
