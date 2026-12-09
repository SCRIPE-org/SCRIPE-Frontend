import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getCatalogPricingContainer } from "../../../di";
import { useCatalogPriceQuotesViewModel } from "./useCatalogPriceQuotesViewModel";

const mockTenantId = { current: "tenant-alpha" };
const mockPermissions = new Set<string>([
  "catalog-pricing.calculate-quote.view",
  "catalog-pricing.view-commercials.view",
  "catalog-pricing.override-price.manage",
  "branches.view",
  "parties.view",
]);

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: (code: string) => mockPermissions.has(code),
}));

vi.mock("@core/navigation", () => ({
  useNavigationFeatureEnabled: () => false,
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => mockTenantId.current,
}));

vi.mock("../../../di", () => ({
  getCatalogPricingContainer: vi.fn(),
}));

afterEach(() => {
  mockTenantId.current = "tenant-alpha";
  vi.clearAllMocks();
});

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("useCatalogPriceQuotesViewModel", () => {
  it("calculates generic non-Venue offering quote across branch/department scopes with null resourceId", async () => {
    const mockQuote = {
      id: "q-new",
      quoteNumber: "Q-2026-0001",
      offeringId: "off-1",
      schedulableResourceId: null,
      partyId: "party-1",
      quantity: 2,
      requestedStartUtc: "2026-12-10T10:00:00.000Z",
      requestedEndUtc: "2026-12-10T12:00:00.000Z",
      currencyCode: "USD",
      subtotalAmount: 200,
      discountAmount: 0,
      taxAmount: 20,
      roundingAdjustment: 0,
      grandTotal: 220,
      status: "Active",
      expiresAtUtc: "2026-12-11T10:00:00.000Z",
      lines: [],
      trace: [],
      wasIdempotentReplay: false,
      branchId: "br-1",
      siteId: null,
      departmentId: "dept-1",
      sourceEntityTypeKey: null,
      sourceEntityId: null,
    };
    const calculateQuote = vi.fn().mockResolvedValue(mockQuote);

    vi.mocked(getCatalogPricingContainer).mockReturnValue({
      catalogPricingRepository: {
        listQuotes: vi.fn().mockResolvedValue({
          items: [],
          totalCount: 0,
          pageNumber: 1,
          pageSize: 20,
          totalPages: 0,
        }),
        listOfferings: vi.fn().mockResolvedValue({
          items: [
            {
              id: "off-1",
              catalogItemId: "ci-1",
              name: "Workshop Retainer",
              status: "Published",
              defaultCurrencyCode: "USD",
              pricingUnit: "PerSession",
              activeUnitPrice: 100,
              activeCurrencyCode: "USD",
              branchId: "br-1",
              siteId: null,
              departmentId: null,
              schedulableResourceId: null,
            },
          ],
          totalCount: 1,
          pageNumber: 1,
          pageSize: 100,
          totalPages: 1,
        }),
        calculateQuote,
        overrideQuote: vi.fn(),
        getQuoteById: vi.fn().mockResolvedValue(mockQuote),
      },
      scopeLookupRepository: {
        listBranches: vi.fn().mockResolvedValue([{ id: "br-1", name: "Cairo Branch", code: "CAI" }]),
        listSites: vi.fn().mockResolvedValue([]),
        listDepartments: vi
          .fn()
          .mockResolvedValue([{ id: "dept-1", name: "Advisory", branchId: "br-1" }]),
        searchParties: vi.fn().mockResolvedValue([]),
      },
    } as never);

    const { result } = renderHook(
      () =>
        useCatalogPriceQuotesViewModel({
          fallbackError: "error",
          validation: "invalid",
          overrideValidation: "override-invalid",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.publishedOfferings).toHaveLength(1));

    act(() => {
      result.current.setSelectedOfferingId("off-1");
      result.current.setSelectedParty({ id: "party-1", displayName: "Acme Corp" });
      result.current.setQuantity("2");
      result.current.setBranchId("br-1");
      result.current.setDepartmentId("dept-1");
      result.current.setRequestedStartUtc("2026-12-10T10:00");
      result.current.setRequestedEndUtc("2026-12-10T12:00");
      result.current.setExpiresAtUtc("2026-12-11T10:00");
    });

    await act(async () => {
      const response = await result.current.submitCalculateQuote();
      expect(response.ok).toBe(true);
    });

    expect(calculateQuote).toHaveBeenCalledWith(
      expect.objectContaining({
        offeringId: "off-1",
        schedulableResourceId: null,
        partyId: "party-1",
        quantity: 2,
        currencyCode: "USD",
        branchId: "br-1",
        departmentId: "dept-1",
      }),
    );
  });
});
