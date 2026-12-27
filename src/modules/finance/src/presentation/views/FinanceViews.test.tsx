import type React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en as financeEn } from "../../../locales/finance.en";
import { FinanceOverviewView } from "./FinanceOverviewView";
import { FinancePaymentsView } from "./FinancePaymentsView";
import { FinanceReceivablesView } from "./FinanceReceivablesView";

const mockFinanceRepo = {
  getSummary: vi.fn(),
  getTrend: vi.fn(),
  getPaymentMethods: vi.fn(),
  getByResource: vi.fn(),
  getByTimeOfDay: vi.fn(),
  getInvoices: vi.fn(),
  getInvoiceById: vi.fn(),
  issueInvoice: vi.fn(),
  getPayments: vi.fn(),
  recordPayment: vi.fn(),
  allocatePayment: vi.fn(),
  issueReceipt: vi.fn(),
  refundPayment: vi.fn(),
  getPaymentTimeline: vi.fn(),
};

const mockScopeRepo = {
  listBranches: vi.fn(),
  listSites: vi.fn(),
  listDepartments: vi.fn(),
  searchContacts: vi.fn(),
};

let venueEnabledState = false;
let currentSearchParams = new URLSearchParams();

vi.mock("@core/routing/navigation", () => ({
  usePathname: () => "/finance/receivables",
  useSearchParams: () => currentSearchParams,
}));

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: vi.fn(),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  }),
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => "tenant-ahly",
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (selector: (s: { isAuthenticated: boolean }) => unknown) =>
    selector({ isAuthenticated: true }),
}));

vi.mock("@core/navigation", () => ({
  useNavigationFeatureEnabled: ({ workspaceKey }: { workspaceKey: string }) => {
    if (workspaceKey === "venue") return venueEnabledState;
    return false;
  },
}));

vi.mock("../../../di", () => ({
  getFinanceContainer: () => ({
    financeRepository: mockFinanceRepo,
    scopeLookupRepository: mockScopeRepo,
  }),
}));

function resolveEn(key: string, params?: Record<string, string | number>): string {
  const parts = key.split(".");
  let current: unknown = financeEn;
  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return params?.defaultValue ? String(params.defaultValue) : key;
    }
  }
  if (typeof current !== "string") return key;
  if (!params) return current;
  return current
    .replace(/\{\{(\w+)\}\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{{${k}}}`))
    .replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: "en",
    direction: "ltr",
    t: resolveEn,
  }),
}));

function renderWithQuery(node: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
}

describe("Sovereign Finance UI — Operational Scope and Line Settlement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    venueEnabledState = false;
    currentSearchParams = new URLSearchParams();
    mockScopeRepo.listBranches.mockResolvedValue([
      { id: "br-a", name: "Branch Alpha", code: "A" },
      { id: "br-b", name: "Branch Beta", code: "B" },
    ]);
    mockScopeRepo.listSites.mockResolvedValue([{ id: "site-1", name: "Main Site", code: "S1" }]);
    mockScopeRepo.listDepartments.mockResolvedValue([
      { id: "dept-1", name: "Commercial", code: "D1" },
    ]);
    mockScopeRepo.searchContacts.mockResolvedValue([]);
  });

  it("renders FinanceOverviewView cleanly without Venue when Venue.Enabled is false", async () => {
    mockFinanceRepo.getSummary.mockResolvedValue({
      primary: {
        currencyCode: "EGP",
        commercialValue: 2500,
        collected: 1800,
        collectedToday: 400,
        outstanding: 700,
        refunds: 100,
        netCollected: 1700,
        openReceivablesCount: 2,
        paymentsCount: 3,
        unallocatedPaymentsCount: 0,
        unallocatedPaymentsAmount: 0,
      },
      items: [],
    });
    mockFinanceRepo.getTrend.mockResolvedValue([]);
    mockFinanceRepo.getPaymentMethods.mockResolvedValue([
      { method: "BankTransfer", amount: 1800, count: 3, percentage: 100, currencyCode: "EGP" },
    ]);
    mockFinanceRepo.getInvoices.mockResolvedValue({ items: [], totalCount: 0 });
    mockFinanceRepo.getPayments.mockResolvedValue({ items: [], totalCount: 0 });

    renderWithQuery(<FinanceOverviewView />);

    await waitFor(() => expect(screen.getByTestId("finance-overview-view")).toBeInTheDocument());
    await waitFor(() => expect(mockFinanceRepo.getSummary).toHaveBeenCalled());
    expect(mockFinanceRepo.getByResource).not.toHaveBeenCalled();
    expect(screen.queryByTestId("finance-venue-resource-card")).not.toBeInTheDocument();
    expect(screen.queryByText("Venue Money")).not.toBeInTheDocument();
    expect(screen.getByText("2,500.00")).toBeInTheDocument();
    expect(screen.getAllByText("EGP").length).toBeGreaterThanOrEqual(4);
  });

  it("renders consolidated cross-branch invoice lines and redacted 'Other branches (restricted)' row", async () => {
    mockFinanceRepo.getInvoices.mockResolvedValue({
      items: [
        {
          id: "inv-cons",
          invoiceNumber: "INV-CONS-01",
          status: "PartiallyPaid",
          payerContactId: "contact-1",
          payerDisplayName: "Al Ahly Client",
          reservationId: "res-1",
          schedulableResourceId: null,
          currencyCode: "EGP",
          totalAmount: 1000,
          adjustmentAmount: 0,
          effectiveTotalAmount: 1000,
          paidAmount: 200,
          outstandingAmount: 800,
          creditAmount: 0,
          issuedAtUtc: "2026-12-01T10:00:00Z",
          dueAtUtc: null,
          scopeLevel: "Consolidated",
          branchId: null,
          siteId: null,
          departmentId: null,
          sourceEntityTypeKey: null,
          sourceEntityId: null,
        },
      ],
      totalCount: 1,
      totalPages: 1,
    });
    mockFinanceRepo.getInvoiceById.mockResolvedValue({
      id: "inv-cons",
      invoiceNumber: "INV-CONS-01",
      status: "PartiallyPaid",
      customerContactId: "contact-1",
      payerContactId: "contact-1",
      payerDisplayName: "Al Ahly Client",
      reservationId: "res-1",
      priceSnapshotId: null,
      schedulableResourceId: null,
      facilityResourceProfileId: null,
      currencyCode: "EGP",
      subtotalAmount: 1000,
      discountAmount: 0,
      taxAmount: 0,
      totalAmount: 1000,
      adjustmentAmount: 0,
      effectiveTotalAmount: 1000,
      paidAmount: 200,
      outstandingAmount: 800,
      creditAmount: 0,
      issuedAtUtc: "2026-12-01T10:00:00Z",
      dueAtUtc: null,
      source: null,
      sourceReference: null,
      scopeLevel: "Consolidated",
      branchId: null,
      siteId: null,
      departmentId: null,
      sourceEntityTypeKey: null,
      sourceEntityId: null,
      hasRedactedLines: true,
      redactedLinesAmount: 600,
      redactedLinesCount: 2,
      lines: [
        {
          id: "line-a",
          invoiceId: "inv-cons",
          description: "Branch Alpha Membership Fee",
          lineType: "Charge",
          quantity: 1,
          unitAmount: 400,
          discountAmount: 0,
          taxAmount: 0,
          totalAmount: 400,
          sortOrder: 1,
          priceSnapshotLineId: null,
          scopeLevel: "Branch",
          branchId: "br-a",
          siteId: null,
          departmentId: null,
          facilityResourceProfileId: null,
          sourceEntityTypeKey: null,
          sourceEntityId: null,
          allocatedAmount: 200,
          refundedAmount: 0,
          outstandingAmount: 200,
          isRedacted: false,
        },
        {
          id: "redacted",
          invoiceId: "inv-cons",
          description: "Other branches (restricted)",
          lineType: "Charge",
          quantity: 1,
          unitAmount: 600,
          discountAmount: 0,
          taxAmount: 0,
          totalAmount: 600,
          sortOrder: 2,
          priceSnapshotLineId: null,
          scopeLevel: "Consolidated",
          branchId: null,
          siteId: null,
          departmentId: null,
          facilityResourceProfileId: null,
          sourceEntityTypeKey: null,
          sourceEntityId: null,
          allocatedAmount: 0,
          refundedAmount: 0,
          outstandingAmount: 600,
          isRedacted: true,
        },
      ],
    });

    renderWithQuery(<FinanceReceivablesView />);

    await waitFor(() => expect(screen.getByText("INV-CONS-01")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Invoice Details" }));

    await waitFor(() =>
      expect(screen.getByTestId("finance-redacted-line-row")).toBeInTheDocument(),
    );
    expect(screen.getByText("Branch Alpha Membership Fee")).toBeInTheDocument();
    expect(screen.getByText("Other branches (restricted)")).toBeInTheDocument();
    expect(screen.getByTestId("finance-redacted-reconciliation")).toBeInTheDocument();
    expect(screen.queryByText("View Booking")).not.toBeInTheDocument();
  });

  it("submits line-level allocations excluding restricted redacted lines on FinancePaymentsView", async () => {
    mockFinanceRepo.getInvoices.mockResolvedValue({
      items: [
        {
          id: "inv-cons",
          invoiceNumber: "INV-CONS-01",
          status: "PartiallyPaid",
          payerContactId: "contact-1",
          payerDisplayName: "Client One",
          reservationId: null,
          schedulableResourceId: null,
          currencyCode: "EGP",
          totalAmount: 1000,
          adjustmentAmount: 0,
          effectiveTotalAmount: 1000,
          paidAmount: 200,
          outstandingAmount: 800,
          creditAmount: 0,
          issuedAtUtc: "2026-12-01T10:00:00Z",
          dueAtUtc: null,
          scopeLevel: "Consolidated",
          branchId: null,
          siteId: null,
          departmentId: null,
          sourceEntityTypeKey: null,
          sourceEntityId: null,
        },
      ],
      totalCount: 1,
    });
    mockFinanceRepo.getPayments.mockResolvedValue({
      items: [
        {
          id: "pay-1",
          paymentNumber: "PAY-001",
          status: "Recorded",
          method: "Cash",
          currencyCode: "EGP",
          amount: 150,
          allocatedAmount: 0,
          unallocatedAmount: 150,
          payerContactId: "contact-1",
          payerDisplayName: "Client One",
          reservationId: null,
          schedulableResourceId: null,
          facilityResourceProfileId: null,
          recordedAtUtc: "2026-12-01T11:00:00Z",
          externalReference: null,
          reason: "desk",
          scopeLevel: "Branch",
          branchId: "br-a",
          siteId: null,
          departmentId: null,
          sourceEntityTypeKey: null,
          sourceEntityId: null,
        },
      ],
      totalCount: 1,
    });
    mockFinanceRepo.getInvoiceById.mockResolvedValue({
      id: "inv-cons",
      invoiceNumber: "INV-CONS-01",
      status: "PartiallyPaid",
      customerContactId: "contact-1",
      payerContactId: "contact-1",
      payerDisplayName: "Client One",
      reservationId: null,
      priceSnapshotId: null,
      schedulableResourceId: null,
      facilityResourceProfileId: null,
      currencyCode: "EGP",
      subtotalAmount: 1000,
      discountAmount: 0,
      taxAmount: 0,
      totalAmount: 1000,
      adjustmentAmount: 0,
      effectiveTotalAmount: 1000,
      paidAmount: 200,
      outstandingAmount: 800,
      creditAmount: 0,
      issuedAtUtc: "2026-12-01T10:00:00Z",
      dueAtUtc: null,
      source: null,
      sourceReference: null,
      scopeLevel: "Consolidated",
      branchId: null,
      siteId: null,
      departmentId: null,
      sourceEntityTypeKey: null,
      sourceEntityId: null,
      hasRedactedLines: true,
      redactedLinesAmount: 600,
      redactedLinesCount: 1,
      lines: [
        {
          id: "line-a",
          invoiceId: "inv-cons",
          description: "Branch Alpha Tuition",
          lineType: "Charge",
          quantity: 1,
          unitAmount: 400,
          discountAmount: 0,
          taxAmount: 0,
          totalAmount: 400,
          sortOrder: 1,
          priceSnapshotLineId: null,
          scopeLevel: "Branch",
          branchId: "br-a",
          siteId: null,
          departmentId: null,
          facilityResourceProfileId: null,
          sourceEntityTypeKey: null,
          sourceEntityId: null,
          allocatedAmount: 200,
          refundedAmount: 0,
          outstandingAmount: 200,
          isRedacted: false,
        },
        {
          id: "redacted",
          invoiceId: "inv-cons",
          description: "Other branches (restricted)",
          lineType: "Charge",
          quantity: 1,
          unitAmount: 600,
          discountAmount: 0,
          taxAmount: 0,
          totalAmount: 600,
          sortOrder: 2,
          priceSnapshotLineId: null,
          scopeLevel: "Consolidated",
          branchId: null,
          siteId: null,
          departmentId: null,
          facilityResourceProfileId: null,
          sourceEntityTypeKey: null,
          sourceEntityId: null,
          allocatedAmount: 0,
          refundedAmount: 0,
          outstandingAmount: 600,
          isRedacted: true,
        },
      ],
    });
    mockFinanceRepo.allocatePayment.mockResolvedValue({
      id: "alloc-1",
      paymentId: "pay-1",
      invoiceId: "inv-cons",
      amount: 100,
      allocatedAtUtc: "2026-12-01T12:00:00Z",
      lineAllocations: [
        { invoiceLineId: "line-a", amount: 100, branchId: "br-a", facilityResourceProfileId: null },
      ],
    });
    mockFinanceRepo.issueReceipt.mockResolvedValue({
      id: "rec-1",
      paymentId: "pay-1",
      receiptNumber: "RCP-1",
      issuedAtUtc: "2026-12-01T12:00:00Z",
    });

    renderWithQuery(<FinancePaymentsView />);

    await waitFor(() => expect(screen.getByText("PAY-001")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Allocate" }));

    await waitFor(() =>
      expect(screen.getByTestId("finance-payment-allocate-card")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "Specify line-level allocations" }));

    await waitFor(() =>
      expect(screen.getByTestId("finance-alloc-line-line-a")).toBeInTheDocument(),
    );
    expect(screen.queryByTestId("finance-alloc-line-redacted")).not.toBeInTheDocument();

    fireEvent.change(
      screen.getByRole("spinbutton", { name: "Allocate amount Branch Alpha Tuition" }),
      {
        target: { value: "100" },
      },
    );
    fireEvent.click(screen.getByRole("button", { name: "Submit Allocation" }));

    await waitFor(() =>
      expect(mockFinanceRepo.allocatePayment).toHaveBeenCalledWith(
        "pay-1",
        expect.objectContaining({
          invoiceId: "inv-cons",
          amount: 100,
          lineAllocations: [{ invoiceLineId: "line-a", amount: 100 }],
        }),
      ),
    );
  });

  it("submits line-level refunds excluding restricted redacted lines on FinancePaymentsView", async () => {
    mockFinanceRepo.getInvoices.mockResolvedValue({
      items: [
        {
          id: "inv-cons",
          invoiceNumber: "INV-CONS-01",
          status: "PartiallyPaid",
          payerContactId: "contact-1",
          payerDisplayName: "Client One",
          reservationId: null,
          schedulableResourceId: null,
          currencyCode: "EGP",
          totalAmount: 1000,
          adjustmentAmount: 0,
          effectiveTotalAmount: 1000,
          paidAmount: 200,
          outstandingAmount: 800,
          creditAmount: 0,
          issuedAtUtc: "2026-12-01T10:00:00Z",
          dueAtUtc: null,
          scopeLevel: "Consolidated",
          branchId: null,
          siteId: null,
          departmentId: null,
          sourceEntityTypeKey: null,
          sourceEntityId: null,
        },
      ],
      totalCount: 1,
    });
    mockFinanceRepo.getPayments.mockResolvedValue({
      items: [
        {
          id: "pay-1",
          paymentNumber: "PAY-001",
          status: "Allocated",
          method: "Cash",
          currencyCode: "EGP",
          amount: 200,
          allocatedAmount: 200,
          unallocatedAmount: 0,
          payerContactId: "contact-1",
          payerDisplayName: "Client One",
          reservationId: null,
          schedulableResourceId: null,
          facilityResourceProfileId: null,
          recordedAtUtc: "2026-12-01T11:00:00Z",
          externalReference: null,
          reason: "desk",
          scopeLevel: "Branch",
          branchId: "br-a",
          siteId: null,
          departmentId: null,
          sourceEntityTypeKey: null,
          sourceEntityId: null,
        },
      ],
      totalCount: 1,
    });
    mockFinanceRepo.getInvoiceById.mockResolvedValue({
      id: "inv-cons",
      invoiceNumber: "INV-CONS-01",
      status: "PartiallyPaid",
      customerContactId: "contact-1",
      payerContactId: "contact-1",
      payerDisplayName: "Client One",
      reservationId: null,
      priceSnapshotId: null,
      schedulableResourceId: null,
      facilityResourceProfileId: null,
      currencyCode: "EGP",
      subtotalAmount: 1000,
      discountAmount: 0,
      taxAmount: 0,
      totalAmount: 1000,
      adjustmentAmount: 0,
      effectiveTotalAmount: 1000,
      paidAmount: 200,
      outstandingAmount: 800,
      creditAmount: 0,
      issuedAtUtc: "2026-12-01T10:00:00Z",
      dueAtUtc: null,
      source: null,
      sourceReference: null,
      scopeLevel: "Consolidated",
      branchId: null,
      siteId: null,
      departmentId: null,
      sourceEntityTypeKey: null,
      sourceEntityId: null,
      hasRedactedLines: true,
      redactedLinesAmount: 600,
      redactedLinesCount: 1,
      lines: [
        {
          id: "line-a",
          invoiceId: "inv-cons",
          description: "Branch Alpha Tuition",
          lineType: "Charge",
          quantity: 1,
          unitAmount: 400,
          discountAmount: 0,
          taxAmount: 0,
          totalAmount: 400,
          sortOrder: 1,
          priceSnapshotLineId: null,
          scopeLevel: "Branch",
          branchId: "br-a",
          siteId: null,
          departmentId: null,
          facilityResourceProfileId: null,
          sourceEntityTypeKey: null,
          sourceEntityId: null,
          allocatedAmount: 200,
          refundedAmount: 0,
          outstandingAmount: 200,
          isRedacted: false,
        },
        {
          id: "redacted",
          invoiceId: "inv-cons",
          description: "Other branches (restricted)",
          lineType: "Charge",
          quantity: 1,
          unitAmount: 600,
          discountAmount: 0,
          taxAmount: 0,
          totalAmount: 600,
          sortOrder: 2,
          priceSnapshotLineId: null,
          scopeLevel: "Consolidated",
          branchId: null,
          siteId: null,
          departmentId: null,
          facilityResourceProfileId: null,
          sourceEntityTypeKey: null,
          sourceEntityId: null,
          allocatedAmount: 0,
          refundedAmount: 0,
          outstandingAmount: 600,
          isRedacted: true,
        },
      ],
    });
    mockFinanceRepo.refundPayment.mockResolvedValue({
      id: "ref-1",
      paymentId: "pay-1",
      invoiceId: "inv-cons",
      currencyCode: "EGP",
      amount: 75,
      reason: "Customer adjustment",
      refundedAtUtc: "2026-12-01T13:00:00Z",
      lineRefunds: [
        { invoiceLineId: "line-a", amount: 75, branchId: "br-a", facilityResourceProfileId: null },
      ],
    });

    renderWithQuery(<FinancePaymentsView />);

    await waitFor(() => expect(screen.getByText("PAY-001")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Refund" }));

    await waitFor(() =>
      expect(screen.getByTestId("finance-payment-refund-card")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "Specify line-level refunds" }));

    await waitFor(() =>
      expect(screen.getByTestId("finance-refund-line-line-a")).toBeInTheDocument(),
    );
    expect(screen.queryByTestId("finance-refund-line-redacted")).not.toBeInTheDocument();

    const refundCard = screen.getByTestId("finance-payment-refund-card");
    fireEvent.change(within(refundCard).getByLabelText("Reason / Notes"), {
      target: { value: "Customer adjustment" },
    });
    fireEvent.change(
      within(refundCard).getByRole("spinbutton", { name: "Refund amount Branch Alpha Tuition" }),
      {
        target: { value: "75" },
      },
    );
    fireEvent.click(within(refundCard).getByRole("button", { name: "Submit Refund" }));

    await waitFor(() =>
      expect(mockFinanceRepo.refundPayment).toHaveBeenCalledWith(
        "pay-1",
        expect.objectContaining({
          invoiceId: "inv-cons",
          amount: 75,
          reason: "Customer adjustment",
          lineRefunds: [{ invoiceLineId: "line-a", amount: 75 }],
        }),
      ),
    );
  });
});
