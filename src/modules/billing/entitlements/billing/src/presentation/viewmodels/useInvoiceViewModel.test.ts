import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DownloadInterceptedError } from "@core/errors/download-intercepted";
import type { InvoiceListItem } from "../../domain/entities/Invoice";

const {
  mockItemsRef,
  mockDownloadInvoicePdf,
  mockDownloadInvoicePdfWithMeta,
  mockSendInvoiceEmail,
  mockDownloadBlobFile,
  mockToast,
  mockToastSuccess,
  mockToastError,
  mockToastDismiss,
} = vi.hoisted(() => ({
  mockItemsRef: { current: [] as InvoiceListItem[] },
  mockDownloadInvoicePdf: vi.fn(),
  mockDownloadInvoicePdfWithMeta: vi.fn(),
  mockSendInvoiceEmail: vi.fn(),
  mockDownloadBlobFile: vi.fn(),
  mockToastDismiss: vi.fn(),
  mockToast: vi.fn(),
  mockToastSuccess: vi.fn(),
  mockToastError: vi.fn(),
}));

vi.mock("@core/crud/hooks/useCrudViewModel", () => ({
  useCrudViewModel: () => ({
    items: mockItemsRef.current,
    loading: false,
    pagination: { itemsCount: mockItemsRef.current.length, pageSize: 10, page: 1, pagesCount: 1 },
  }),
}));

vi.mock("@core/common/file-download", () => ({
  downloadBlobFile: mockDownloadBlobFile,
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    toast: mockToast,
    success: mockToastSuccess,
    error: mockToastError,
  }),
}));

vi.mock("@modules/entitlements/di", () => ({
  entitlementsContainer: {
    billingRepository: {
      getInvoices: vi.fn(),
      downloadInvoicePdf: mockDownloadInvoicePdf,
      downloadInvoicePdfWithMeta: mockDownloadInvoicePdfWithMeta,
      sendInvoiceEmail: mockSendInvoiceEmail,
    },
  },
}));

import { useInvoiceViewModel } from "./useInvoiceViewModel";

function makeInvoice(index: number): InvoiceListItem {
  return {
    id: `inv-id-${index}`,
    invoiceNumber: `INV-2026-00${index}`,
    tenantName: "Al-Ahly SC",
    total: 500,
    currency: "SAR",
    status: "Paid",
    billingCycle: "monthly",
    dueDate: "2026-12-31",
    createdAt: "2026-12-01",
  } as unknown as InvoiceListItem;
}

describe("useInvoiceViewModel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockToast.mockReturnValue({ dismiss: mockToastDismiss });
    mockItemsRef.current = [];
  });

  it("downloads a single invoice PDF using Content-Disposition filename and downloadBlobFile", async () => {
    const pdfBlob = new Blob(["%PDF-1.7"], { type: "application/pdf" });
    mockDownloadInvoicePdfWithMeta.mockResolvedValueOnce({
      blob: pdfBlob,
      filename: "server-invoice-001.pdf",
      contentType: "application/pdf",
    });

    const { result } = renderHook(() => useInvoiceViewModel());
    await act(async () => {
      await result.current.handleDownloadPdf(makeInvoice(1));
    });

    expect(mockDownloadInvoicePdfWithMeta).toHaveBeenCalledWith("inv-id-1");
    expect(mockDownloadBlobFile).toHaveBeenCalledWith(pdfBlob, "server-invoice-001.pdf");
    expect(mockToastDismiss).toHaveBeenCalledTimes(1);
    expect(mockToastSuccess).toHaveBeenCalledTimes(1);
  });

  it("treats DownloadInterceptedError as a successful browser download", async () => {
    mockDownloadInvoicePdfWithMeta.mockRejectedValueOnce(new DownloadInterceptedError());

    const { result } = renderHook(() => useInvoiceViewModel());
    await act(async () => {
      await result.current.handleDownloadPdf(makeInvoice(2));
    });

    expect(mockToastSuccess).toHaveBeenCalledTimes(1);
    expect(mockToastError).not.toHaveBeenCalled();
  });

  it("executes bulk PDF downloads with bounded concurrency (<= 3 in-flight) and aggregates results", async () => {
    const items = [1, 2, 3, 4, 5, 6, 7].map(makeInvoice);
    mockItemsRef.current = items;

    let activeCount = 0;
    let maxObservedConcurrency = 0;

    mockDownloadInvoicePdfWithMeta.mockImplementation(async (id: string) => {
      activeCount += 1;
      maxObservedConcurrency = Math.max(maxObservedConcurrency, activeCount);
      await new Promise((resolve) => setTimeout(resolve, 10));
      activeCount -= 1;
      if (id === "inv-id-4") {
        throw new Error("Transient 500");
      }
      if (id === "inv-id-5") {
        throw new DownloadInterceptedError();
      }
      return {
        blob: new Blob([id], { type: "application/pdf" }),
        filename: `${id}.pdf`,
      };
    });

    const { result } = renderHook(() => useInvoiceViewModel());
    await act(async () => {
      await result.current.handleBulkDownloadPdf();
    });

    expect(mockDownloadInvoicePdfWithMeta).toHaveBeenCalledTimes(7);
    expect(maxObservedConcurrency).toBeGreaterThan(1);
    expect(maxObservedConcurrency).toBeLessThanOrEqual(3);
    expect(mockDownloadBlobFile).toHaveBeenCalledTimes(5);
    expect(mockToastError).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "billing.actions.bulkDownloadPartial",
        description: "6 common.success, 1 common.failed",
      }),
    );
  });
});
