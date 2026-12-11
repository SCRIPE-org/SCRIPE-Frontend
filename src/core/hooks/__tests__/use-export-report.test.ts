import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

const { mockGetBlobWithMeta, mockDownloadBlobFile } = vi.hoisted(() => ({
  mockGetBlobWithMeta: vi.fn(),
  mockDownloadBlobFile: vi.fn(),
}));

vi.mock("@core/di", () => ({
  getCoreContainer: () => ({
    apiService: {
      getBlobWithMeta: mockGetBlobWithMeta,
    },
  }),
}));

vi.mock("@core/common/file-download", () => ({
  downloadBlobFile: mockDownloadBlobFile,
}));

import { useExportReport } from "../use-export-report";
import { DownloadInterceptedError } from "@core/errors/download-intercepted";

describe("useExportReport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("downloads reports via IApiService.getBlobWithMeta without calling raw fetch", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const blob = new Blob(["col1,col2\n"], { type: "text/csv" });
    mockGetBlobWithMeta.mockResolvedValue({
      blob,
      filename: "security-audit-2026.csv",
      contentType: "text/csv",
    });

    const { result } = renderHook(() => useExportReport());

    await act(async () => {
      await result.current.exportReport({
        endpoint: "/v1/audit/export",
        format: "csv",
        dateFrom: "2026-01-01",
        dateTo: "2026-01-31",
      });
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(mockGetBlobWithMeta).toHaveBeenCalledWith(
      "/v1/audit/export?format=csv&dateFrom=2026-01-01&dateTo=2026-01-31",
    );
    expect(mockDownloadBlobFile).toHaveBeenCalledWith(blob, "security-audit-2026.csv");
    expect(result.current.error).toBeNull();
    expect(result.current.isExporting).toBe(false);
  });

  it("uses format-specific fallback filename when server omits Content-Disposition", async () => {
    const blob = new Blob(["xlsx"], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    mockGetBlobWithMeta.mockResolvedValue({ blob });

    const { result } = renderHook(() => useExportReport());

    await act(async () => {
      await result.current.exportReport({
        endpoint: "/v1/dashboard/export",
        format: "excel",
      });
    });

    expect(mockDownloadBlobFile).toHaveBeenCalledWith(blob, "report-export.xlsx");
  });

  it("treats DownloadInterceptedError as a successful handoff without surfacing error", async () => {
    mockGetBlobWithMeta.mockRejectedValue(new DownloadInterceptedError());

    const { result } = renderHook(() => useExportReport());

    await act(async () => {
      await result.current.exportReport({
        endpoint: "/v1/dashboard/export",
        format: "pdf",
      });
    });

    expect(mockDownloadBlobFile).not.toHaveBeenCalled();
    expect(result.current.error).toBeNull();
  });

  it("captures error message and rethrows on API failure", async () => {
    mockGetBlobWithMeta.mockRejectedValue(new Error("Forbidden"));

    const { result } = renderHook(() => useExportReport());

    await act(async () => {
      await expect(
        result.current.exportReport({
          endpoint: "/v1/dashboard/export",
          format: "csv",
        }),
      ).rejects.toThrow("Forbidden");
    });

    expect(result.current.error).toBe("Forbidden");
    expect(result.current.isExporting).toBe(false);
  });
});
