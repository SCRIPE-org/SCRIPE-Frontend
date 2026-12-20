import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VenueReportsView } from "./VenueReportsView";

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

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      const labels: Record<string, string> = {
        "venueReports.title": "Reports & Data Hub",
        "venueReports.categories.financial": "Financial Summary",
        "venueReports.categories.bookings": "Bookings Ledger",
        "venueReports.categories.utilization": "Court Utilization",
        "venueReports.categories.payments": "Payments & Collections",
        "venueReports.ui.financialReport": "Financial Report",
        "venueReports.ui.bookingOperations": "Booking Operations",
        "venueReports.ui.courtPerformance": "Court Performance",
        "venueReports.ui.collectionsReport": "Payments & Collections",
        "venueReports.ui.exportReport": "Export Report",
        "venueReports.ui.exportDialogDesc":
          "Generate an executive PDF, styled Excel workbook, or UTF-8 CSV venue utilization report from the backend.",
        "venueReports.importAction": "Import Data",
      };
      return labels[key] ?? (typeof opts?.defaultValue === "string" ? opts.defaultValue : key);
    },
    language: "en",
    direction: "ltr",
  }),
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useTenantContext: () => ({
    currentTenant: { id: "test-tenant", name: "SCRIPE Venue Test Club" },
  }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
    info: mockToastInfo,
  }),
}));

vi.mock("@modules/venue/di", () => ({
  getVenueContainer: () => ({
    siteRepository: {
      getAll: vi.fn().mockResolvedValue({ items: [] }),
    },
    schedulableResourceRepository: {
      getAll: vi.fn().mockResolvedValue({
        items: [{ id: "res-1", name: "Center Court 1" }],
      }),
    },
    customerRepository: {
      search: vi.fn().mockResolvedValue([]),
    },
    moneyRepository: {
      getInvoices: vi.fn().mockResolvedValue({ items: [] }),
      getPayments: vi.fn().mockResolvedValue({ items: [] }),
      getSummary: vi.fn().mockResolvedValue({ items: [] }),
      getByResource: vi.fn().mockResolvedValue([]),
    },
    venueReportsRepository: {
      getBookings: vi.fn().mockResolvedValue([]),
    },
  }),
}));

vi.mock("@/core/services/api-factory", () => ({
  getModuleApiService: () => ({
    get: vi.fn().mockResolvedValue({ items: [] }),
    post: vi.fn().mockResolvedValue({}),
  }),
}));

describe("VenueReportsView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders authoritative reports workspace with category tabs and export/import triggers", () => {
    render(<VenueReportsView />);

    expect(screen.getByTestId("venue-reports-view")).toBeInTheDocument();
    expect(screen.getByText("Reports & Data Hub")).toBeInTheDocument();

    // Four authoritative categories
    expect(screen.getByText("Financial Report")).toBeInTheDocument();
    expect(screen.getByText("Booking Operations")).toBeInTheDocument();
    expect(screen.getByText("Court Performance")).toBeInTheDocument();
    expect(screen.getByText("Payments & Collections")).toBeInTheDocument();

    // Export and Import actions
    expect(screen.getByTestId("export-reports-btn")).toBeInTheDocument();
    expect(screen.getByText("Import Data")).toBeInTheDocument();
  });

  it("opens ReportExportDialog for venue.utilization with PDF/XLSX/CSV support and downloads canonical artifact", async () => {
    const pdfBlob = new Blob(["%PDF-1.4"], { type: "application/pdf" });
    mockPostBlobWithMeta.mockResolvedValueOnce({
      blob: pdfBlob,
      filename: "venue-utilization.pdf",
      contentType: "application/pdf",
    });

    render(<VenueReportsView />);

    fireEvent.click(screen.getByTestId("export-reports-btn"));

    await waitFor(() => {
      expect(screen.getByTestId("report-format-pdf")).toBeInTheDocument();
      expect(screen.getByTestId("report-format-xlsx")).toBeInTheDocument();
      expect(screen.getByTestId("report-format-csv")).toBeInTheDocument();
      expect(screen.getByTestId("report-ui-filters")).toHaveTextContent("Financial Summary");
    });

    fireEvent.click(screen.getByTestId("report-generate-button"));

    await waitFor(() => {
      expect(mockDownloadBlobFile).toHaveBeenCalledWith(pdfBlob, "venue-utilization.pdf");
    });

    expect(mockPostBlobWithMeta).toHaveBeenCalledWith(
      "/v1/reports/generate",
      expect.objectContaining({
        reportKey: "venue.utilization",
        format: "pdf",
        locale: "en",
        filters: {
          category: "financial",
        },
      }),
      expect.any(Object),
    );
  });
});
