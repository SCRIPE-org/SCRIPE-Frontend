import { sanitizeCsvCell, sanitizeFilename } from "@core/common/sanitize";

/**
 * Trigger a browser download from an already-authenticated Blob response
 * (for example from `IApiService.getBlob`).
 */
export function downloadBlobFile(blob: Blob, filename: string): void {
  const safeName = sanitizeFilename(filename) || "export.csv";
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = safeName;
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Build and download a CWE-1236-sanitized UTF-8 BOM CSV file in the browser.
 * Every cell is passed through `@core/common/sanitize-csv` (`sanitizeCsvCell`).
 */
export function downloadSanitizedCsv(
  headers: readonly string[],
  rows: readonly (readonly unknown[])[],
  filename: string,
): void {
  const csvLines = [
    headers.map((header) => sanitizeCsvCell(header)).join(","),
    ...rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(",")),
  ];
  const bom = "\uFEFF";
  const blob = new Blob([bom + csvLines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  downloadBlobFile(blob, filename);
}
