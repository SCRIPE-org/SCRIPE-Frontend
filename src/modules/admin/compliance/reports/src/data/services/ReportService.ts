/**
 * Report Service — HTTP calls only, no business logic.
 * Implements IReportService, uses IApiService.
 */
import type { BlobDownloadResult, IApiService } from "@core/interfaces/api.interface";
import { sanitizeHttpUrl } from "@core/common/sanitize";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import type { IReportService, ReportParams } from "../../domain/interfaces/IReportService";
import type { ReportModel } from "../models/ReportModels";
import type { PagedResult } from "@core/interfaces/common.interface";
import type { GenerateReportRequest } from "../../domain/entities/ComplianceReport";
import { REPORTS_ENDPOINTS } from "./reports.endpoints";

function isAllowedAuthenticatedUrl(safeUrl: string): boolean {
  if (safeUrl.startsWith("/")) {
    return true;
  }
  try {
    const parsedTarget = new URL(safeUrl);
    const allowedOrigins = new Set<string>();
    if (typeof window !== "undefined" && window.location?.origin) {
      allowedOrigins.add(window.location.origin);
    }
    const configuredUrls = [
      process.env.NEXT_PUBLIC_COMPLIANCE_API_URL,
      process.env.NEXT_PUBLIC_API_URL,
    ];
    for (const candidate of configuredUrls) {
      if (candidate && /^https?:\/\//i.test(candidate.trim())) {
        try {
          allowedOrigins.add(new URL(candidate.trim()).origin);
        } catch {
          // Ignore malformed configured URL
        }
      }
    }
    return allowedOrigins.has(parsedTarget.origin);
  } catch {
    return false;
  }
}

/**
 * Http API network service for report.
 * Maps request properties to core endpoint paths and delegates HTTP client fetching calls.
 */
export class ReportService implements IReportService {
  constructor(private readonly api: IApiService) {}

  getAll(params: ReportParams): Promise<PagedResult<ReportModel>> {
    const url = buildUrl(REPORTS_ENDPOINTS.REPORTS, {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
    });
    return this.api.get<PagedResult<ReportModel>>(url);
  }

  generate(data: GenerateReportRequest): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(REPORTS_ENDPOINTS.GENERATE_REPORT, data);
  }

  getById(id: string): Promise<ReportModel> {
    return this.api.get<ReportModel>(`${REPORTS_ENDPOINTS.REPORTS}/${id}`);
  }

  download(id: string, format: string = "csv"): Promise<Blob> {
    return this.api.getBlob(`${REPORTS_ENDPOINTS.REPORTS}/${id}/download?format=${format}`);
  }

  downloadWithMeta(
    id: string,
    format: string = "csv",
    signal?: AbortSignal,
  ): Promise<BlobDownloadResult> {
    const url = buildUrl(`${REPORTS_ENDPOINTS.REPORTS}/${id}/download`, { format });
    return this.api.getBlobWithMeta(url, signal ? { signal } : undefined);
  }

  downloadByUrl(url: string, signal?: AbortSignal): Promise<BlobDownloadResult> {
    const safeUrl = sanitizeHttpUrl(url, { allowRelative: true });
    if (!safeUrl || !isAllowedAuthenticatedUrl(safeUrl)) {
      return Promise.reject(new Error("Unsafe or cross-origin report download URL"));
    }
    return this.api.getBlobWithMeta(safeUrl, signal ? { signal } : undefined);
  }
}
