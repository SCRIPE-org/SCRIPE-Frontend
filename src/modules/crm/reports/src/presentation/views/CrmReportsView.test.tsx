import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { PAGE_PERMISSIONS } from "@core/common/types/permissions";
import { CRM_PERMISSIONS } from "@modules/crm/shared";
import { CrmReportEntity } from "../../domain/entities/CrmReportEntity";

const {
  mockPostBlobWithMeta,
  mockGetBlobWithMeta,
  mockGet,
  mockPost,
  mockDownloadBlobFile,
  mockToastSuccess,
  mockToastError,
  mockToastInfo,
  mockGetPipelineReport,
  mockGetSettings,
  mockGetAccessScope,
} = vi.hoisted(() => ({
  mockPostBlobWithMeta: vi.fn(),
  mockGetBlobWithMeta: vi.fn(),
  mockGet: vi.fn(),
  mockPost: vi.fn(),
  mockDownloadBlobFile: vi.fn(),
  mockToastSuccess: vi.fn(),
  mockToastError: vi.fn(),
  mockToastInfo: vi.fn(),
  mockGetPipelineReport: vi.fn(),
  mockGetSettings: vi.fn(),
  mockGetAccessScope: vi.fn(),
}));

vi.mock("react-phone-number-input", () => ({
  default: () => null,
  isValidPhoneNumber: () => true,
}));
vi.mock("react-phone-number-input/flags", () => ({ default: {} }));
vi.mock("react-phone-number-input/locale/en.json", () => ({ default: {} }));
vi.mock("react-phone-number-input/locale/ar.json", () => ({ default: {} }));

vi.mock("@modules/crm/di", () => ({
  getCrmContainer: () => ({
    reportsRepository: {
      getPipelineReport: mockGetPipelineReport,
    },
    settingsRepository: {
      getSettings: mockGetSettings,
      getAccessScope: mockGetAccessScope,
    },
  }),
}));

vi.mock("@core/di", () => {
  const apiService = {
    postBlobWithMeta: mockPostBlobWithMeta,
    getBlobWithMeta: mockGetBlobWithMeta,
    get: mockGet,
    post: mockPost,
  };
  return {
    getCoreContainer: () => ({
      apiService,
      reportExportRepository: {
        generateReport: (
          payload: Record<string, unknown>,
          options: { signal?: AbortSignal; idempotencyKey?: string },
        ) => mockPostBlobWithMeta("/v1/reports/generate", payload, options),
        getJobStatus: (jobId: string, signal?: AbortSignal) =>
          mockGet(`/v1/data-transfer/jobs/${encodeURIComponent(jobId)}`, undefined, signal),
        cancelJob: async (jobId: string) => {
          await mockPost(`/v1/data-transfer/jobs/${encodeURIComponent(jobId)}/cancel`, {});
        },
        downloadJobArtifact: (jobId: string, signal?: AbortSignal) =>
          mockGetBlobWithMeta(`/v1/reports/jobs/${encodeURIComponent(jobId)}/download`, { signal }),
      },
    }),
  };
});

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

vi.mock("@core/store/useAppStore", () => {
  const state = {
    isAuthenticated: true,
    _hasHydrated: true,
    user: { id: "user-1", tenantId: "tenant-1", activeTenantId: "tenant-1" },
  };
  const useAppStore = (selector: (s: typeof state) => unknown) => selector(state);
  useAppStore.getState = () => state;
  return { useAppStore };
});

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string | number>) => {
      if (params?.defaultValue) return String(params.defaultValue);
      return key;
    },
    language: "en",
    direction: "ltr",
  }),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
}));

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/crm/reports",
}));

import { CrmReportsView } from "./CrmReportsView";

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("CrmReportsView Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSettings.mockResolvedValue({
      effectiveBaseCurrencyCode: "SAR",
      effectiveAutoConvertToBase: true,
      effectiveShowDualCurrencyBadges: true,
      tenantSettings: { baseCurrencyCode: "SAR" },
      userPreferences: {},
      exchangeRatesUsdBase: {},
    });
    mockGetAccessScope.mockResolvedValue({
      effectiveScope: "managed_teams",
      provenanceLabel: "Sales Director Grant",
      hasRestrictedPipelines: false,
      canFilterByOwner: true,
      canFilterByTeam: true,
      canViewUnassigned: false,
    });
    mockGetPipelineReport.mockResolvedValue(
      new CrmReportEntity({
        generatedAtUtc: "2026-11-04T09:00:00Z",
        pipelineId: "pipe-default",
        pipelineNameEn: "Standard Commercial Pipeline",
        pipelineNameAr: "المسار التجاري القياسي",
        isAmountMasked: false,
        currencyBreakdowns: [
          {
            currencyCode: "SAR",
            openDealsCount: 4,
            wonDealsCount: 2,
            lostDealsCount: 1,
            totalOpenValue: 1850000,
            totalWeightedForecastValue: 920000,
            totalWonValue: 1100000,
            totalLostValue: 250000,
            stages: [
              {
                stageKey: "default.discovery",
                labelEn: "Discovery",
                labelAr: "استكشاف",
                sortOrder: 1,
                probabilityPercent: 10,
                requiresVerifiedContact: false,
                dealCount: 2,
                totalAmount: 650000,
                weightedForecastAmount: 65000,
              },
              {
                stageKey: "default.proposal",
                labelEn: "Proposal",
                labelAr: "عرض تجاري",
                sortOrder: 4,
                probabilityPercent: 60,
                requiresVerifiedContact: true,
                dealCount: 2,
                totalAmount: 1200000,
                weightedForecastAmount: 720000,
              },
            ],
          },
          {
            currencyCode: "USD",
            openDealsCount: 1,
            wonDealsCount: 0,
            lostDealsCount: 0,
            totalOpenValue: 400000,
            totalWeightedForecastValue: 160000,
            totalWonValue: 0,
            totalLostValue: 0,
            stages: [
              {
                stageKey: "default.solution_fit",
                labelEn: "Solution Fit",
                labelAr: "ملاءمة الحل",
                sortOrder: 3,
                probabilityPercent: 40,
                requiresVerifiedContact: false,
                dealCount: 1,
                totalAmount: 400000,
                weightedForecastAmount: 160000,
              },
            ],
          },
        ],
        leadFunnel: {
          totalLeads: 10,
          newCount: 3,
          workingCount: 3,
          qualifiedCount: 2,
          convertedCount: 1,
          disqualifiedCount: 1,
          qualificationRatePercent: 30,
          conversionRatePercent: 10,
        },
        winLoss: {
          totalClosedDeals: 3,
          wonCount: 2,
          lostCount: 1,
          winRatePercent: 66.7,
          avgCycleDays: 18,
        },
        activities: {
          totalActivitiesCount: 14,
          callsCount: 5,
          meetingsCount: 4,
          communicationsSentCount: 3,
          followUpsCreatedCount: 2,
        },
      }),
    );
  });

  it("renders currency-isolated pipeline breakdowns, lead funnel, and switches currency buckets without mixing totals", async () => {
    renderWithQuery(<CrmReportsView />);

    await waitFor(
      () => {
        expect(screen.getByTestId("crm-reports-view")).toBeDefined();
        expect(screen.getByText("SAR 1,850,000")).toBeDefined();
        expect(screen.getByText("66.7%")).toBeDefined();
      },
      { timeout: 10000 },
    );

    const usdBtn = screen.getByTestId("currency-bucket-btn-USD");
    fireEvent.click(usdBtn);

    await waitFor(
      () => {
        expect(screen.getAllByText("USD 400,000")[0]).toBeDefined();
      },
      { timeout: 10000 },
    );
  });

  it("opens ReportExportDialog for crm.commercial-pipeline with active security scope and PDF/XLSX/CSV support", async () => {
    const pdfBlob = new Blob(["%PDF-1.4"], { type: "application/pdf" });
    mockPostBlobWithMeta.mockResolvedValueOnce({
      blob: pdfBlob,
      filename: "crm-commercial-pipeline.pdf",
      contentType: "application/pdf",
    });

    renderWithQuery(<CrmReportsView />);

    await waitFor(() => {
      expect(screen.getByTestId("currency-bucket-btn-CONVERTED")).toBeDefined();
      expect(screen.getByTestId("export-reports-btn")).toBeDefined();
    });

    fireEvent.click(screen.getByTestId("currency-bucket-btn-CONVERTED"));
    fireEvent.click(screen.getByTestId("export-reports-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("report-security-scope")).toBeInTheDocument();
      expect(screen.getByTestId("report-format-pdf")).toBeInTheDocument();
      expect(screen.getByTestId("report-format-xlsx")).toBeInTheDocument();
      expect(screen.getByTestId("report-format-csv")).toBeInTheDocument();
    });

    expect(screen.getByTestId("report-security-scope")).toHaveTextContent(
      "role.recordScopeManagedTeams (Sales Director Grant)",
    );

    fireEvent.click(screen.getByTestId("report-generate-button"));

    await waitFor(() => {
      expect(mockDownloadBlobFile).toHaveBeenCalledWith(pdfBlob, "crm-commercial-pipeline.pdf");
    });

    expect(mockPostBlobWithMeta).toHaveBeenCalledWith(
      "/v1/reports/generate",
      expect.objectContaining({
        reportKey: "crm.commercial-pipeline",
        format: "pdf",
        locale: "en",
        filters: {
          pipelineId: "pipe-default",
          currency: "SAR",
        },
      }),
      expect.any(Object),
    );
  });

  it("enforces REPORTS_READ permission in PAGE_PERMISSIONS for /crm/reports and LEADS_READ for /crm/leads/[id]", () => {
    expect(PAGE_PERMISSIONS["/crm/reports"]).toEqual([CRM_PERMISSIONS.REPORTS_READ]);
    expect(PAGE_PERMISSIONS["/crm/leads/[id]"]).toEqual([CRM_PERMISSIONS.LEADS_READ]);
  });
});
