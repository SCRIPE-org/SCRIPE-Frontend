"use client";

/**
 * useExportReport — Generic export hook for dashboard/analytics/security pages.
 *
 * Handles blob-based file downloads for CSV, Excel, and PDF formats.
 * Reusable across any page that needs export with date range.
 *
 * SOLID: Single responsibility — export logic only.
 */
import { useState, useCallback } from "react";
import { getCoreContainer } from "@core/di";
import { buildUrl } from "@core/config/api-endpoints";
import { downloadBlobFile } from "@core/common/file-download";
import { DownloadInterceptedError } from "@core/errors/download-intercepted";

export type ExportFormat = "csv" | "excel" | "pdf";

interface ExportReportParams {
  /** API endpoint path (e.g., '/Dashboard/export') */
  endpoint: string;
  /** File format */
  format: ExportFormat;
  /** ISO date string: YYYY-MM-DD */
  dateFrom?: string;
  /** ISO date string: YYYY-MM-DD */
  dateTo?: string;
}

interface UseExportReportResult {
  exportReport: (params: ExportReportParams) => Promise<void>;
  isExporting: boolean;
  error: string | null;
}

/**
 * Coordinates authenticated binary report exports via `IApiService.getBlobWithMeta`
 * and triggers browser file downloads with sanitized server-provided filenames.
 */
export function useExportReport(): UseExportReportResult {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exportReport = useCallback(
    async ({ endpoint, format, dateFrom, dateTo }: ExportReportParams) => {
      setIsExporting(true);
      setError(null);

      try {
        const url = buildUrl(endpoint, {
          format,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
        });

        const fallbackFilename = `report-export.${format === "excel" ? "xlsx" : format}`;
        const { blob, filename } = await getCoreContainer().apiService.getBlobWithMeta(url);
        downloadBlobFile(blob, filename ?? fallbackFilename);
      } catch (err) {
        if (err instanceof DownloadInterceptedError) {
          return;
        }
        const message = err instanceof Error ? err.message : "Export failed";
        setError(message);
        throw err;
      } finally {
        setIsExporting(false);
      }
    },
    [],
  );

  return { exportReport, isExporting, error };
}
