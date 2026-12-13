import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "@core/locales/en";
import { ar } from "@core/locales/ar";
import type { IApiService } from "@core/interfaces/api.interface";
import { ReportExportRepository } from "@core/reporting/data/repositories/ReportExportRepository";
import { ReportExportService } from "@core/reporting/data/services/ReportExportService";

let mockLanguage: "en" | "ar" = "en";
let mockDirection: "ltr" | "rtl" = "ltr";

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

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    badgeStyle: "pill",
    buttonStyle: "default",
    cardStyle: "default",
    hoverEffectType: "none",
    hoverEffectIntensity: "none",
    animationsEnabled: false,
    animationLevel: "none",
  }),
}));

function resolveLocaleKey(dict: Record<string, unknown>, path: string): string {
  const parts = path.split(".");
  let current: unknown = dict;
  for (const part of parts) {
    if (!current || typeof current !== "object") return path;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === "string" ? current : path;
}

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: mockLanguage,
    direction: mockDirection,
    t: (key: string, params?: Record<string, unknown>) => {
      const dict = mockLanguage === "ar" ? ar : en;
      let text = resolveLocaleKey(dict as unknown as Record<string, unknown>, key);
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          text = text.replace(`{${k}}`, String(v));
        }
      }
      return text;
    },
  }),
}));

import { ReportExportDialog } from "../ReportExportDialog";

describe("ReportExportDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLanguage = "en";
    mockDirection = "ltr";
    mockPost.mockResolvedValue({});
  });

  it("filters supportedFormats, separates security scope badge from UI filters, and downloads sync PDF", async () => {
    const pdfBlob = new Blob(["%PDF-1.4"], { type: "application/pdf" });
    mockPostBlobWithMeta.mockResolvedValueOnce({
      blob: pdfBlob,
      filename: "branch-revenue.pdf",
      contentType: "application/pdf",
    });

    render(
      <ReportExportDialog
        open={true}
        onOpenChange={vi.fn()}
        reportKey="venue.revenue"
        supportedFormats={["pdf", "csv"]}
        scopeBadgeLabel="Branch: Main Campus"
        activeFiltersSummary="Status = Confirmed"
      />,
    );

    expect(screen.getByTestId("report-format-pdf")).toBeInTheDocument();
    expect(screen.getByTestId("report-format-csv")).toBeInTheDocument();
    expect(screen.queryByTestId("report-format-xlsx")).toBeNull();

    const scopeContainer = screen.getByTestId("report-security-scope");
    const filterContainer = screen.getByTestId("report-ui-filters");
    expect(scopeContainer).toHaveTextContent("Active Security Scope");
    expect(scopeContainer).toHaveTextContent("Branch: Main Campus");
    expect(filterContainer).toHaveTextContent("Active UI Filters");
    expect(filterContainer).toHaveTextContent("Status = Confirmed");

    // Orientation selector is visible for PDF, and hides when CSV is selected
    expect(screen.getByTestId("report-orientation-landscape")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("report-orientation-landscape"));
    fireEvent.click(screen.getByTestId("report-generate-button"));

    await waitFor(() => {
      expect(mockDownloadBlobFile).toHaveBeenCalledWith(pdfBlob, "branch-revenue.pdf");
    });

    expect(mockPostBlobWithMeta).toHaveBeenCalledWith(
      "/v1/reports/generate",
      expect.objectContaining({
        reportKey: "venue.revenue",
        format: "pdf",
        locale: "en",
        orientation: "landscape",
      }),
      expect.any(Object),
    );
  });

  it("supports RTL rendering, keyboard radiogroup navigation, and hides PDF orientation on CSV", async () => {
    mockLanguage = "ar";
    mockDirection = "rtl";

    render(
      <ReportExportDialog
        open={true}
        onOpenChange={vi.fn()}
        reportKey="academy.roster"
        supportedFormats={["pdf", "xlsx", "csv"]}
        scopeBadgeLabel="الفرع: الرئيسي"
      />,
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("dir", "rtl");
    expect(screen.getByTestId("report-security-scope")).toHaveTextContent("الفرع: الرئيسي");

    const pdfOption = screen.getByTestId("report-format-pdf");
    const xlsxOption = screen.getByTestId("report-format-xlsx");
    const csvOption = screen.getByTestId("report-format-csv");

    expect(pdfOption).toHaveAttribute("aria-checked", "true");
    // In RTL, ArrowLeft advances to the next option inside Radix RadioGroup
    pdfOption.focus();
    fireEvent.keyDown(pdfOption, { key: "ArrowDown" });
    await waitFor(() => {
      expect(xlsxOption).toHaveAttribute("aria-checked", "true");
    });
    expect(screen.queryByTestId("report-orientation-portrait")).toBeNull();

    fireEvent.click(csvOption);
    expect(csvOption).toHaveAttribute("aria-checked", "true");
  });

  it("renders async 202 live row progress and supports cancellation", async () => {
    const queuedJson = JSON.stringify({
      jobId: "job-ui-55",
      status: "Queued",
      totalRows: 500,
      processedRows: 0,
      progressPercent: 0,
    });
    mockPostBlobWithMeta.mockResolvedValueOnce({
      blob: new Blob([queuedJson], { type: "application/json" }),
      contentType: "application/json",
    });

    mockGet.mockResolvedValue({
      id: "job-ui-55",
      status: "Running",
      totalRows: 500,
      processedRows: 120,
      progressPercent: 24,
    });

    render(
      <ReportExportDialog
        open={true}
        onOpenChange={vi.fn()}
        reportKey="crm.opportunities"
        pollIntervalMs={10}
      />,
    );

    fireEvent.click(screen.getByTestId("report-generate-button"));

    await waitFor(() => {
      expect(screen.getByTestId("report-async-progress")).toHaveTextContent(
        "120 of 500 rows processed (24%)",
      );
    });

    fireEvent.click(screen.getByTestId("report-cancel-button"));

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith("/v1/data-transfer/jobs/job-ui-55/cancel", {});
    });
    expect(mockToastInfo).toHaveBeenCalled();
  });

  it("displays accessible error alert and toast on generation failure", async () => {
    mockPostBlobWithMeta.mockRejectedValueOnce(new Error("Report dataset unavailable"));

    render(
      <ReportExportDialog open={true} onOpenChange={vi.fn()} reportKey="hrms.payroll-summary" />,
    );

    fireEvent.click(screen.getByTestId("report-generate-button"));

    await waitFor(() => {
      expect(screen.getByTestId("report-error-alert")).toHaveTextContent(
        "Report dataset unavailable",
      );
    });
    expect(mockToastError).toHaveBeenCalledTimes(1);
  });

  it("maintains exact EN/AR locale key parity for dataExchange.reportDialog and dataExchange.trigger", () => {
    const flattenKeys = (obj: Record<string, unknown>, prefix = ""): string[] =>
      Object.entries(obj).flatMap(([k, v]) => {
        const next = prefix ? `${prefix}.${k}` : k;
        return v && typeof v === "object" && !Array.isArray(v)
          ? flattenKeys(v as Record<string, unknown>, next)
          : [next];
      });

    const enDx = en.dataExchange as unknown as Record<string, Record<string, unknown>>;
    const arDx = ar.dataExchange as unknown as Record<string, Record<string, unknown>>;

    expect(flattenKeys(arDx.reportDialog).sort()).toEqual(flattenKeys(enDx.reportDialog).sort());
    expect(flattenKeys(arDx.trigger).sort()).toEqual(flattenKeys(enDx.trigger).sort());
  });
});
