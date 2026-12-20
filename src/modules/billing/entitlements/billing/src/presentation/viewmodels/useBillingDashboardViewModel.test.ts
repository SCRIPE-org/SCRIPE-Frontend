import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetDashboard, mockDownloadInvoicePdfWithMeta, mockDownloadBlobFile } = vi.hoisted(
  () => ({
    mockGetDashboard: vi.fn(),
    mockDownloadInvoicePdfWithMeta: vi.fn(),
    mockDownloadBlobFile: vi.fn(),
  }),
);

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({
    data: null,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock("@modules/entitlements/di", () => ({
  entitlementsContainer: {
    billingRepository: {
      getDashboard: mockGetDashboard,
      downloadInvoicePdf: vi.fn(),
      downloadInvoicePdfWithMeta: mockDownloadInvoicePdfWithMeta,
    },
  },
}));

vi.mock("@core/common/file-download", () => ({
  downloadBlobFile: mockDownloadBlobFile,
}));

vi.mock("@/core/common/logger", () => ({
  appLogger: { error: vi.fn() },
}));

import { useBillingDashboardViewModel } from "./useBillingDashboardViewModel";

describe("useBillingDashboardViewModel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("downloads invoice PDF via downloadBlobFile using server filename or fallback", async () => {
    const pdfBlob = new Blob(["%PDF-1.7"], { type: "application/pdf" });
    mockDownloadInvoicePdfWithMeta.mockResolvedValueOnce({
      blob: pdfBlob,
      filename: undefined,
    });

    const { result } = renderHook(() => useBillingDashboardViewModel());

    await act(async () => {
      await result.current.downloadInvoicePdf("inv-99", "INV-0099");
    });

    expect(mockDownloadInvoicePdfWithMeta).toHaveBeenCalledWith("inv-99");
    expect(mockDownloadBlobFile).toHaveBeenCalledWith(pdfBlob, "invoice-INV-0099.pdf");
  });
});
