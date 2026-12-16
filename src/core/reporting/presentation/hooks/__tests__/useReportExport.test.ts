import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DownloadInterceptedError } from "@core/errors/download-intercepted";
import type { IApiService } from "@core/interfaces/api.interface";
import { ReportExportRepository } from "@core/reporting/data/repositories/ReportExportRepository";
import { ReportExportService } from "@core/reporting/data/services/ReportExportService";

const {
  mockPostBlobWithMeta,
  mockGetBlobWithMeta,
  mockGet,
  mockPost,
  mockDownloadBlobFile,
  mockToastSuccess,
  mockToastError,
  mockToastInfo,
} = vi.hoisted(() => ({
  mockPostBlobWithMeta: vi.fn(),
  mockGetBlobWithMeta: vi.fn(),
  mockGet: vi.fn(),
  mockPost: vi.fn(),
  mockDownloadBlobFile: vi.fn(),
  mockToastSuccess: vi.fn(),
  mockToastError: vi.fn(),
  mockToastInfo: vi.fn(),
}));

const mockApiService = {
  postBlobWithMeta: mockPostBlobWithMeta,
  getBlobWithMeta: mockGetBlobWithMeta,
  get: mockGet,
  post: mockPost,
} as unknown as IApiService;

const mockReportExportRepository = new ReportExportRepository(
  new ReportExportService(mockApiService),
);

vi.mock("@core/di", () => ({
  getCoreContainer: () => ({
    apiService: mockApiService,
    reportExportRepository: mockReportExportRepository,
  }),
}));

vi.mock("@core/common/file-download", () => ({
  downloadBlobFile: mockDownloadBlobFile,
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
    info: mockToastInfo,
  }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: "en",
    direction: "ltr",
    t: (key: string, params?: Record<string, unknown>) => {
      if (!params) return key;
      return `${key}:${JSON.stringify(params)}`;
    },
  }),
}));

import { useReportExport } from "../useReportExport";

describe("useReportExport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPost.mockResolvedValue({});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("downloads synchronous PDF via postBlobWithMeta and downloadBlobFile without calling raw fetch", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const pdfBlob = new Blob(["%PDF-1.4"], { type: "application/pdf" });
    mockPostBlobWithMeta.mockResolvedValueOnce({
      blob: pdfBlob,
      filename: "venue-revenue-2026.pdf",
      contentType: "application/pdf",
    });

    const onSuccess = vi.fn();
    const { result } = renderHook(() => useReportExport({ onSuccess }));

    await act(async () => {
      await result.current.startExport({
        reportKey: "venue.revenue",
        format: "pdf",
        locale: "en",
        orientation: "landscape",
        filters: { branchId: "enc-branch-1" },
      });
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(mockPostBlobWithMeta).toHaveBeenCalledWith(
      "/v1/reports/generate",
      {
        reportKey: "venue.revenue",
        format: "pdf",
        locale: "en",
        orientation: "landscape",
        filters: { branchId: "enc-branch-1" },
      },
      expect.objectContaining({
        signal: expect.any(AbortSignal),
        idempotencyKey: expect.any(String),
      }),
    );
    expect(mockDownloadBlobFile).toHaveBeenCalledWith(pdfBlob, "venue-revenue-2026.pdf");
    expect(result.current.phase).toBe("completed");
    expect(result.current.error).toBeNull();
    expect(mockToastSuccess).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledWith({
      mode: "sync",
      filename: "venue-revenue-2026.pdf",
    });
  });

  it("polls async 202 job until Completed and downloads via /v1/reports/jobs/{id}/download", async () => {
    const queuedJson = JSON.stringify({
      jobId: "job-202-abc",
      status: "Queued",
      totalRows: 500,
      processedRows: 0,
      progressPercent: 0,
    });
    mockPostBlobWithMeta.mockResolvedValueOnce({
      blob: new Blob([queuedJson], { type: "application/json" }),
      contentType: "application/json",
    });

    mockGet
      .mockResolvedValueOnce({
        id: "job-202-abc",
        status: "Running",
        totalRows: 500,
        processedRows: 250,
        progressPercent: 50,
      })
      .mockResolvedValueOnce({
        id: "job-202-abc",
        status: "Completed",
        totalRows: 500,
        processedRows: 500,
        progressPercent: 100,
      });

    const xlsxBlob = new Blob(["xlsx-bytes"], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    mockGetBlobWithMeta.mockResolvedValueOnce({
      blob: xlsxBlob,
      filename: "crm-pipeline-2026.xlsx",
      contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const onSuccess = vi.fn();
    const { result } = renderHook(() => useReportExport({ pollIntervalMs: 5, onSuccess }));

    await act(async () => {
      await result.current.startExport({
        reportKey: "crm.pipeline",
        format: "xlsx",
        locale: "ar",
      });
    });

    expect(mockToastInfo).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith(
      "/v1/data-transfer/jobs/job-202-abc",
      undefined,
      expect.any(AbortSignal),
    );
    expect(mockGetBlobWithMeta).toHaveBeenCalledWith(
      "/v1/reports/jobs/job-202-abc/download",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(mockDownloadBlobFile).toHaveBeenCalledWith(xlsxBlob, "crm-pipeline-2026.xlsx");
    expect(result.current.phase).toBe("completed");
    expect(result.current.progress).toEqual({
      jobId: "job-202-abc",
      status: "Completed",
      totalRows: 500,
      processedRows: 500,
      progressPercent: 100,
    });
    expect(onSuccess).toHaveBeenCalledWith({
      mode: "async",
      filename: "crm-pipeline-2026.xlsx",
      jobId: "job-202-abc",
    });
  });

  it("aborts in-flight polling and sends job cancel when cancelExport is called", async () => {
    const queuedJson = JSON.stringify({
      jobId: "job-cancel-99",
      status: "Queued",
      totalRows: 1000,
      processedRows: 0,
      progressPercent: 0,
    });
    mockPostBlobWithMeta.mockResolvedValueOnce({
      blob: new Blob([queuedJson], { type: "application/json" }),
      contentType: "application/json",
    });

    let capturedSignal: AbortSignal | undefined;
    mockGet.mockImplementation(async (_url, _params, signal?: AbortSignal) => {
      capturedSignal = signal;
      return {
        id: "job-cancel-99",
        status: "Running",
        totalRows: 1000,
        processedRows: 100,
        progressPercent: 10,
      };
    });

    const { result } = renderHook(() => useReportExport({ pollIntervalMs: 50 }));

    let pendingExport: Promise<void> | undefined;
    act(() => {
      pendingExport = result.current.startExport({
        reportKey: "audit.logs",
        format: "csv",
        locale: "en",
      });
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 75));
    });

    await act(async () => {
      await result.current.cancelExport();
      await pendingExport;
    });

    expect(capturedSignal?.aborted).toBe(true);
    expect(mockPost).toHaveBeenCalledWith("/v1/data-transfer/jobs/job-cancel-99/cancel", {});
    expect(result.current.phase).toBe("cancelled");
    expect(mockToastError).not.toHaveBeenCalled();
    expect(mockDownloadBlobFile).not.toHaveBeenCalled();
  });

  it("surfaces error state and toast when generation fails", async () => {
    mockPostBlobWithMeta.mockRejectedValueOnce(new Error("Forbidden scope"));
    const onError = vi.fn();

    const { result } = renderHook(() => useReportExport({ onError }));

    await act(async () => {
      await result.current.startExport({
        reportKey: "finance.ledger",
        format: "pdf",
        locale: "en",
      });
    });

    expect(result.current.phase).toBe("error");
    expect(result.current.error).toBe("Forbidden scope");
    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith("Forbidden scope");
  });

  it("treats DownloadInterceptedError as a clean handoff without error toast", async () => {
    mockPostBlobWithMeta.mockRejectedValueOnce(new DownloadInterceptedError());

    const { result } = renderHook(() => useReportExport());

    await act(async () => {
      await result.current.startExport({
        reportKey: "academy.attendance",
        format: "csv",
        locale: "en",
      });
    });

    expect(result.current.phase).toBe("completed");
    expect(result.current.error).toBeNull();
    expect(mockToastError).not.toHaveBeenCalled();
  });
});
