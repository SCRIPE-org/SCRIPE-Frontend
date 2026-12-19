import type React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FINANCE_PERMISSIONS } from "../../../permission-constants";
import { en as financeEn } from "../../../locales/finance.en";
import { FinancePaymentsView } from "./FinancePaymentsView";

const mockFinanceRepo = {
  getInvoices: vi.fn(),
  getInvoiceById: vi.fn(),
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
  searchParties: vi.fn(),
};

let grantedPerms = new Set<string>();
let currentSearchParams = new URLSearchParams();

vi.mock("@core/routing/navigation", () => ({
  usePathname: () => "/finance/payments",
  useSearchParams: () => currentSearchParams,
}));

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: vi.fn(),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: (perm: string) => grantedPerms.has(perm),
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => "tenant-ahly",
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (selector: (s: { isAuthenticated: boolean }) => unknown) =>
    selector({ isAuthenticated: true }),
}));

vi.mock("@core/navigation", () => ({
  useNavigationFeatureEnabled: () => false,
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
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
}

describe("FinancePaymentsView review regressions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentSearchParams = new URLSearchParams();
    grantedPerms = new Set([
      FINANCE_PERMISSIONS.PAYMENTS_VIEW,
      FINANCE_PERMISSIONS.RECEIVABLES_VIEW,
      FINANCE_PERMISSIONS.PAYMENTS_CREATE,
      FINANCE_PERMISSIONS.PAYMENT_ALLOCATIONS_UPDATE,
    ]);
    mockScopeRepo.listBranches.mockResolvedValue([]);
    mockScopeRepo.listSites.mockResolvedValue([]);
    mockScopeRepo.listDepartments.mockResolvedValue([]);
    mockScopeRepo.searchParties.mockResolvedValue([]);
    mockFinanceRepo.getInvoices.mockResolvedValue({
      items: [
        {
          id: "inv-booked",
          invoiceNumber: "INV-BOOK-1",
          status: "Issued",
          payerPartyId: "party-1",
          payerDisplayName: "Booked Member",
          reservationId: "res-1",
          schedulableResourceId: "court-1",
          currencyCode: "EGP",
          totalAmount: 300,
          adjustmentAmount: 0,
          effectiveTotalAmount: 300,
          paidAmount: 0,
          outstandingAmount: 300,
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
          id: "pay-unalloc",
          paymentNumber: "PAY-UNALLOC",
          status: "Recorded",
          method: "Cash",
          currencyCode: "EGP",
          amount: 100,
          allocatedAmount: 0,
          unallocatedAmount: 100,
          payerPartyId: "party-1",
          payerDisplayName: "Member One",
          reservationId: null,
          schedulableResourceId: null,
          facilityResourceProfileId: null,
          recordedAtUtc: "2026-12-01T10:00:00Z",
          externalReference: null,
          reason: "desk",
          scopeLevel: "Tenant",
          branchId: null,
          siteId: null,
          departmentId: null,
          sourceEntityTypeKey: null,
          sourceEntityId: null,
        },
      ],
      totalCount: 1,
    });
  });

  it("resolves facilityResourceProfileId and normalizes Consolidated scope when recording booking-linked payment", async () => {
    currentSearchParams = new URLSearchParams("invoiceId=inv-booked");
    mockFinanceRepo.getInvoiceById.mockResolvedValue({
      id: "inv-booked",
      schedulableResourceId: "court-1",
      facilityResourceProfileId: "profile-court-1",
      lines: [],
    });
    mockFinanceRepo.recordPayment.mockResolvedValue({
      id: "pay-new",
      paymentNumber: "PAY-NEW",
      amount: 300,
      unallocatedAmount: 300,
      currencyCode: "EGP",
      method: "Cash",
    });
    mockFinanceRepo.allocatePayment.mockResolvedValue({});

    renderWithQuery(<FinancePaymentsView />);

    await waitFor(() =>
      expect(screen.getByLabelText("Reason / Notes")).toBeInTheDocument(),
    );
    await waitFor(() =>
      expect((screen.getByLabelText("Amount") as HTMLInputElement).value).toBe("300"),
    );

    fireEvent.change(screen.getByLabelText("Reason / Notes"), {
      target: { value: "Desk settlement" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Record Payment" }));

    await waitFor(() =>
      expect(mockFinanceRepo.recordPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          schedulableResourceId: "court-1",
          facilityResourceProfileId: "profile-court-1",
          scopeLevel: "Tenant",
        }),
      ),
    );
  });

  it("allows allocating existing payments with finance.payment-allocations.update without finance.payments.create", async () => {
    grantedPerms = new Set([
      FINANCE_PERMISSIONS.PAYMENTS_VIEW,
      FINANCE_PERMISSIONS.RECEIVABLES_VIEW,
      FINANCE_PERMISSIONS.PAYMENT_ALLOCATIONS_UPDATE,
    ]);
    mockFinanceRepo.allocatePayment.mockResolvedValue({});

    renderWithQuery(<FinancePaymentsView />);

    await waitFor(() => expect(screen.getByText("PAY-UNALLOC")).toBeInTheDocument());
    expect(
      screen.getByText("You have read-only Finance payments access."),
    ).toBeInTheDocument();

    const recentCard = screen.getByTestId("finance-payment-recent-card");
    fireEvent.click(within(recentCard).getByRole("button", { name: "Allocate" }));

    await waitFor(() =>
      expect(screen.getByTestId("finance-payment-allocate-card")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Submit Allocation" }));

    await waitFor(() =>
      expect(mockFinanceRepo.allocatePayment).toHaveBeenCalledWith(
        "pay-unalloc",
        expect.objectContaining({ invoiceId: "inv-booked", amount: 100 }),
      ),
    );
  });

  it("allows standalone payment capture with finance.payments.create without finance.payment-allocations.update", async () => {
    grantedPerms = new Set([
      FINANCE_PERMISSIONS.PAYMENTS_VIEW,
      FINANCE_PERMISSIONS.RECEIVABLES_VIEW,
      FINANCE_PERMISSIONS.PAYMENTS_CREATE,
    ]);
    mockFinanceRepo.recordPayment.mockResolvedValue({
      id: "pay-standalone",
      paymentNumber: "PAY-STANDALONE",
      amount: 50,
      unallocatedAmount: 50,
      currencyCode: "USD",
      method: "Cash",
    });

    renderWithQuery(<FinancePaymentsView />);

    await waitFor(() => expect(screen.getByLabelText("Or enter Payer ID")).toBeInTheDocument());
    const recentCard = screen.getByTestId("finance-payment-recent-card");
    expect(within(recentCard).queryByRole("button", { name: "Allocate" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Or enter Payer ID"), { target: { value: "party-77" } });
    fireEvent.change(screen.getByLabelText("Amount"), { target: { value: "50" } });
    fireEvent.change(screen.getByLabelText("Reason / Notes"), {
      target: { value: "Standalone receipt" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Record Payment" }));

    await waitFor(() =>
      expect(mockFinanceRepo.recordPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          payerPartyId: "party-77",
          amount: 50,
          currencyCode: "USD",
        }),
      ),
    );
    expect(mockFinanceRepo.allocatePayment).not.toHaveBeenCalled();
  });
});
