import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getCatalogPricingContainer } from "../../../di";
import { useCatalogOfferingsViewModel } from "./useCatalogOfferingsViewModel";

const mockPermissions = new Set<string>([
  "catalog-pricing.view-commercials.view",
  "catalog-pricing.publish-offering.manage",
  "catalog-pricing.apply-discount-tax.manage",
  "branches.view",
  "sites.view",
  "departments.view",
]);

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: (code: string) => mockPermissions.has(code),
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => "tenant-beta",
}));

vi.mock("../../../di", () => ({
  getCatalogPricingContainer: vi.fn(),
}));

afterEach(() => {
  vi.clearAllMocks();
});

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("useCatalogOfferingsViewModel", () => {
  it("creates and publishes an OrganizationCore branch/site/department-scoped offering", async () => {
    const createOffering = vi.fn().mockResolvedValue({ id: "off-new", name: "Annual Retainer" });
    const publishOffering = vi.fn().mockResolvedValue({ id: "off-new", status: "Published" });

    vi.mocked(getCatalogPricingContainer).mockReturnValue({
      catalogPricingRepository: {
        listOfferings: vi.fn().mockResolvedValue({
          items: [],
          totalCount: 0,
          pageNumber: 1,
          pageSize: 20,
          totalPages: 0,
        }),
        getOfferingById: vi.fn(),
        createOffering,
        publishOffering,
        getTaxCategories: vi.fn().mockResolvedValue([]),
        createTaxCategory: vi.fn(),
      },
      scopeLookupRepository: {
        listBranches: vi.fn().mockResolvedValue([{ id: "br-1", name: "Alexandria", code: "ALX" }]),
        listSites: vi.fn().mockResolvedValue([{ id: "site-1", name: "Smouha Hub" }]),
        listDepartments: vi
          .fn()
          .mockResolvedValue([{ id: "dept-1", name: "Coaching", branchId: "br-1" }]),
        searchContacts: vi.fn(),
      },
    } as never);

    const { result } = renderHook(
      () =>
        useCatalogOfferingsViewModel({
          fallbackError: "error",
          validation: "invalid",
          createdSuccess: "created",
          publishedSuccess: "published",
          taxCreatedSuccess: "tax-created",
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => {
      result.current.setName("Annual Retainer");
      result.current.setCurrencyCode("EGP");
      result.current.setPricingUnit("Flat");
      result.current.setInitialUnitPrice("500");
      result.current.setBranchId("br-1");
      result.current.setSiteId("site-1");
      result.current.setDepartmentId("dept-1");
    });

    await act(async () => {
      const created = await result.current.submitCreateOffering();
      expect(created.ok).toBe(true);
    });

    expect(createOffering).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Annual Retainer",
        defaultCurrencyCode: "EGP",
        pricingUnit: "Flat",
        initialUnitPrice: 500,
        branchId: "br-1",
        siteId: "site-1",
        departmentId: "dept-1",
      }),
    );

    await act(async () => {
      const published = await result.current.publishOffering("off-new");
      expect(published.ok).toBe(true);
    });

    expect(publishOffering).toHaveBeenCalledWith("off-new", expect.any(String));
  });
});
