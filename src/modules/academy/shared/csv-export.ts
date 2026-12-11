import { buildCsvBlobWithBom, downloadBlobFile } from "@core/common/file-download";

/**
 * Trigger a browser download from an already-authenticated Blob response
 * (for example from `IApiService.getBlob`).
 */
export { downloadBlobFile };

/**
 * Build and download a CWE-1236-sanitized UTF-8 BOM CSV file in the browser.
 * Every cell is passed through `@core/common/file-download` (`buildCsvBlobWithBom`).
 */
export function downloadSanitizedCsv(
  headers: readonly string[],
  rows: readonly (readonly unknown[])[],
  filename: string,
): void {
  const blob = buildCsvBlobWithBom(headers, rows);
  downloadBlobFile(blob, filename);
}
