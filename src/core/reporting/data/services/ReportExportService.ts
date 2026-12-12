import type { BlobDownloadResult, IApiService } from "@core/interfaces/api.interface";
import type { DataTransferJobDto } from "@core/data-exchange/domain/types";
import { REPORT_ENDPOINTS } from "./report-export.endpoints";

/**
 * HTTP service for canonical report generation and job lifecycle operations backed by {@link IApiService}.
 */
export class ReportExportService {
  constructor(private readonly apiService: IApiService) {}

  generateReport(
    payload: Record<string, unknown>,
    options: { signal?: AbortSignal; idempotencyKey?: string },
  ): Promise<BlobDownloadResult> {
    return this.apiService.postBlobWithMeta(REPORT_ENDPOINTS.GENERATE, payload, {
      signal: options.signal,
      idempotencyKey: options.idempotencyKey,
    });
  }

  getJobStatus(jobId: string, signal?: AbortSignal): Promise<DataTransferJobDto> {
    return this.apiService.get<DataTransferJobDto>(
      REPORT_ENDPOINTS.JOB_STATUS(jobId),
      undefined,
      signal,
    );
  }

  async cancelJob(jobId: string): Promise<void> {
    if (typeof this.apiService.post === "function") {
      await this.apiService.post(REPORT_ENDPOINTS.JOB_CANCEL(jobId), {}).catch(() => undefined);
    }
  }

  downloadJobArtifact(jobId: string, signal?: AbortSignal): Promise<BlobDownloadResult> {
    return this.apiService.getBlobWithMeta(REPORT_ENDPOINTS.JOB_DOWNLOAD(jobId), { signal });
  }
}
