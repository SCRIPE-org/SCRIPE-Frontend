import { downloadBlobFile } from "@core/common/file-download";
import type {
  DataTransferArtifactKind,
  DataTransferJob,
} from "../../domain/entities/DataTransferJob";

/**
 * Triggers a browser download for a job artifact workbook Blob and releases the object URL.
 */
export function triggerJobArtifactDownload(
  blob: Blob,
  job: DataTransferJob,
  kind: DataTransferArtifactKind,
): void {
  const normalizedFormat = job.fileFormat?.toLowerCase();
  const ext =
    kind === "rejected"
      ? "xlsx"
      : normalizedFormat === "csv" || normalizedFormat === "tsv"
        ? normalizedFormat
        : "xlsx";
  downloadBlobFile(
    blob,
    `${job.entityKey}-${job.kind.toLowerCase()}-${kind.toLowerCase()}-${job.jobId.slice(0, 8)}.${ext}`,
  );
}
