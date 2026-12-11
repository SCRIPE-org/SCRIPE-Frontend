/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ComplianceReport } from "../../domain/entities/ComplianceReport";
import { ReportService } from "../../data/services/ReportService";
import type { IApiService } from "@core/interfaces/api.interface";

const {
  mockGetAll,
  mockGenerate,
  mockDownloadByUrl,
  mockDownloadWithMeta,
  mockDownloadBlobFile,
  mockToast,
} = vi.hoisted(() => ({
  mockGetAll: vi.fn(),
  mockGenerate: vi.fn(),
  mockDownloadByUrl: vi.fn(),
  mockDownloadWithMeta: vi.fn(),
  mockDownloadBlobFile: vi.fn(),
  mockToast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
  }),
}));

vi.mock("@modules/compliance/di", () => ({
  complianceContainer: {
    reportRepository: {
      getAll: mockGetAll,
      generate: mockGenerate,
      downloadByUrl: mockDownloadByUrl,
      downloadWithMeta: mockDownloadWithMeta,
    },
  },
}));

vi.mock("@core/common/file-download", () => ({
  downloadBlobFile: mockDownloadBlobFile,
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    direction: "ltr",
  }),
}));

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: () => {},
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  toast: mockToast,
  useEnhancedToast: () => ({
    success: mockToast.success,
    error: mockToast.error,
  }),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
}));

vi.mock("@/core/store/useAppStore", () => ({
  useAppStore: () => ({ tenantCode: "ahly-sc" }),
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
  useQuery: (opts: { queryFn: () => unknown }) => {
    const readyReport = new ComplianceReport({
      id: "rep-enc-1",
      reportType: "GDPR_Overview",
      regulationCode: "GDPR",
      periodStart: "2026-01-01T00:00:00Z",
      periodEnd: "2026-03-31T00:00:00Z",
      status: "Ready",
      generatedAt: "2026-04-01T00:00:00Z",
      downloadUrl: "/v1/compliance/reports/rep-enc-1/download",
    });
    void opts;
    return {
      data: { items: [readyReport], totalCount: 1 },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };
  },
  useMutation: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
}));

import { ReportsView } from "../views/ReportsView";

describe("ReportsView authenticated download flow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("downloads ready compliance reports through ViewModel/Repository/IApiService instead of window.open", async () => {
    const windowOpenSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    const pdfBlob = new Blob(["%PDF-1.7"], { type: "application/pdf" });
    mockDownloadByUrl.mockResolvedValue({
      blob: pdfBlob,
      filename: "gdpr-overview-2026.pdf",
      contentType: "application/pdf",
    });

    render(<ReportsView />);

    const downloadButton = screen.getByRole("button", { name: "compliance.downloadReport" });
    fireEvent.click(downloadButton);

    await waitFor(() => {
      expect(mockDownloadByUrl).toHaveBeenCalledWith("/v1/compliance/reports/rep-enc-1/download");
    });

    expect(mockDownloadBlobFile).toHaveBeenCalledWith(pdfBlob, "gdpr-overview-2026.pdf");
    expect(windowOpenSpy).not.toHaveBeenCalled();
  });
});

describe("ReportService authenticated download URL validation", () => {
  it("blocks cross-origin and javascript URLs before invoking IApiService.getBlobWithMeta", async () => {
    const getBlobWithMeta = vi.fn();
    const api = { getBlobWithMeta } as unknown as IApiService;
    const service = new ReportService(api);

    await expect(service.downloadByUrl("https://evil.example/steal.pdf")).rejects.toThrow(
      "Unsafe or cross-origin report download URL",
    );
    const scriptSchemeUrl = ["javascript", "alert(1)"].join(":");
    await expect(service.downloadByUrl(scriptSchemeUrl)).rejects.toThrow(
      "Unsafe or cross-origin report download URL",
    );
    expect(getBlobWithMeta).not.toHaveBeenCalled();

    const okBlob = new Blob(["ok"], { type: "text/csv" });
    getBlobWithMeta.mockResolvedValue({ blob: okBlob, filename: "ok.csv" });
    const result = await service.downloadByUrl("/storage/reports/compliance-q3-2026.pdf");
    expect(getBlobWithMeta).toHaveBeenCalledWith(
      "/storage/reports/compliance-q3-2026.pdf",
      undefined,
    );
    expect(result.blob).toBe(okBlob);
  });
});
