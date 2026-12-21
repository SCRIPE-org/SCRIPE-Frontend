/**
 * Scope-Tagged, Formula-Safe Chart CSV Export (`SCRIPE-1111`).
 *
 * Strictly reuses `@core/common/csv-formula-guard` (OWASP CWE-1236 parity with
 * backend `CsvFormulaGuard.Neutralize`), preserves genuine finite JS `number`
 * values (including negatives & zero), embeds explicit observed/selected/applied
 * scope metadata, and downloads via centralized `downloadBlobFile` (zero `window.open`).
 */

import { guardCsvExportCell } from "@core/common/csv-formula-guard";
import { downloadBlobFile } from "@core/common/file-download";
import { stripAsciiControlChars } from "@core/common/sanitize-css";
import type { CalendarSystem, TemporalBucket } from "./temporal-format";

export interface ChartCsvScopeMetadata {
  /** Scope actually observed by the backend query (e.g. tenant/branch IDs). */
  readonly observedScope: string;
  /** User-selected scope/filter slice inside the dashboard UI. */
  readonly selectedScope: string;
  /** Applied semantic filter state that produced the exported rows. */
  readonly appliedScope: string;
  /** Explicit IANA timezone used for temporal bucketing. */
  readonly timeZone: string;
  /** Optional temporal bucket granularity. */
  readonly bucket?: TemporalBucket;
  /** Optional calendar vs. fiscal axis basis. */
  readonly calendarSystem?: CalendarSystem;
  /** Optional ISO-8601 UTC export timestamp (defaults to current time). */
  readonly exportedAtUtc?: string;
}

export interface BuildChartCsvOptions {
  readonly title: string;
  readonly headers: readonly string[];
  readonly rows: readonly (readonly unknown[])[];
  readonly metadata: ChartCsvScopeMetadata;
}

function encodeCsvRow(cells: readonly unknown[]): string {
  return cells.map((cell) => guardCsvExportCell(cell)).join(",");
}

/**
 * Serializes chart rows plus explicit scope/temporal provenance rows into a
 * UTF-8 BOM-prefixed RFC-4180 CSV string safe for Excel/Sheets.
 */
export function buildChartCsvWithMetadata({
  title,
  headers,
  rows,
  metadata,
}: BuildChartCsvOptions): string {
  const exportedAtUtc = metadata.exportedAtUtc ?? new Date().toISOString();
  const metaRows: Array<[string, string | number]> = [
    ["Report", title],
    ["Observed Scope", metadata.observedScope],
    ["Selected Scope", metadata.selectedScope],
    ["Applied Scope", metadata.appliedScope],
    ["Timezone", metadata.timeZone],
    ["Bucket", metadata.bucket ?? "none"],
    ["Calendar System", metadata.calendarSystem ?? "calendar"],
    ["Exported At (UTC)", exportedAtUtc],
    ["Row Count", rows.length],
  ];

  const lines = [
    ...metaRows.map((pair) => encodeCsvRow(pair)),
    "",
    encodeCsvRow(headers),
    ...rows.map((row) => encodeCsvRow(row)),
  ];

  return `\uFEFF${lines.join("\r\n")}`;
}

/** Sanitizes a downloaded CSV filename to remove path separators and control characters. */
export function sanitizeCsvFilename(rawName: string): string {
  const stripped = stripAsciiControlChars(rawName)
    .replace(/\.\.+/g, "-")
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const base = stripped || "chart-export";
  return base.toLowerCase().endsWith(".csv") ? base : `${base}.csv`;
}

/**
 * Triggers a browser download of a UTF-8 CSV string via the centralized
 * `downloadBlobFile` helper in `@core/common/file-download` (never `window.open`).
 */
export function downloadChartCsv(csvContent: string, rawFilename: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }
  const safeName = sanitizeCsvFilename(rawFilename);
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  downloadBlobFile(blob, safeName);
}
