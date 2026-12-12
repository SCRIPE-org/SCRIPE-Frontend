import type { BlobDownloadResult } from "@core/interfaces/api.interface";
import type { DataTransferJobDto } from "@core/data-exchange/domain/types";

/**
 * Repository contract governing canonical synchronous/asynchronous report generation and download.
 */
export interface IReportExportRepository {
  /** Submits a report generation request and returns the raw Blob payload + response metadata. */
  generateReport(
    payload: Record<string, unknown>,
    options: { signal?: AbortSignal; idempotencyKey?: string },
  ): Promise<BlobDownloadResult>;

  /** Polls an async queued report job status. */
  getJobStatus(jobId: string, signal?: AbortSignal): Promise<DataTransferJobDto>;

  /** Cancels an active queued report job (best effort). */
  cancelJob(jobId: string): Promise<void>;

  /** Downloads a completed async report artifact. */
  downloadJobArtifact(jobId: string, signal?: AbortSignal): Promise<BlobDownloadResult>;
}
