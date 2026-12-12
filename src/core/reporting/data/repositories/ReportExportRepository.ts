import type { BlobDownloadResult } from "@core/interfaces/api.interface";
import type { DataTransferJobDto } from "@core/data-exchange/domain/types";
import type { IReportExportRepository } from "../../domain/interfaces/IReportExportRepository";
import type { ReportExportService } from "../services/ReportExportService";

/**
 * Default {@link IReportExportRepository} implementation delegating HTTP transport to {@link ReportExportService}.
 */
export class ReportExportRepository implements IReportExportRepository {
  constructor(private readonly service: ReportExportService) {}

  generateReport(
    payload: Record<string, unknown>,
    options: { signal?: AbortSignal; idempotencyKey?: string },
  ): Promise<BlobDownloadResult> {
    return this.service.generateReport(payload, options);
  }

  getJobStatus(jobId: string, signal?: AbortSignal): Promise<DataTransferJobDto> {
    return this.service.getJobStatus(jobId, signal);
  }

  cancelJob(jobId: string): Promise<void> {
    return this.service.cancelJob(jobId);
  }

  downloadJobArtifact(jobId: string, signal?: AbortSignal): Promise<BlobDownloadResult> {
    return this.service.downloadJobArtifact(jobId, signal);
  }
}
