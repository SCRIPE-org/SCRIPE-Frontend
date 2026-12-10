import React, { type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAppStore } from "@core/store/useAppStore";
import { useCatalogTenantScope } from "./useCatalogScopeOptions";
import { useCatalogOfferingsViewModel } from "../viewmodels/useCatalogOfferingsViewModel";

const mockContextTenantId: { current: string | null } = { current: null };

const mockCatalogRepo = {
  listOfferings: vi.fn(),
  getOfferingById: vi.fn(),
  createOffering: vi.fn(),
  publishOffering: vi.fn(),
  getTaxCategories: vi.fn(),
  createTaxCategory: vi.fn(),
};

const mockScopeRepo = {
  listBranches: vi.fn().mockResolvedValue([]),
  listSites: vi.fn().mockResolvedValue([]),
  listDepartments: vi.fn().mockResolvedValue([]),
  searchParties: vi.fn().mockResolvedValue([]),
};

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => mockContextTenantId.current,
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
}));

vi.mock("../../../di", () => ({
  getCatalogPricingContainer: () => ({
    catalogPricingRepository: mockCatalogRepo,
    scopeLookupRepository: mockScopeRepo,
  }),
}));

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const messages = {
  fallbackError: "error",
  validation: "validation",
  createdSuccess: "created",
  publishedSuccess: "published",
  taxCreatedSuccess: "tax",
};

describe("useCatalogTenantScope", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockContextTenantId.current = null;
    mockCatalogRepo.listOfferings.mockResolvedValue({
      items: [],
      totalCount: 0,
      pageNumber: 1,
      pageSize: 20,
      totalPages: 0,
    });
    mockCatalogRepo.getTaxCategories.mockResolvedValue([]);
  });

  afterEach(() => {
    useAppStore.setState({ isAuthenticated: false, user: null, tenantCode: null });
    mockContextTenantId.current = null;
  });

  it("enables CatalogPricing queries for direct tenant-admin login with user.tenantId and null TenantContext", async () => {
    useAppStore.setState({
      isAuthenticated: true,
      user: { id: "user-ahly", tenantId: "t-ahly" } as never,
    });

    const { result } = renderHook(() => useCatalogTenantScope(), { wrapper });
    expect(result.current).toBe("t-ahly");

    renderHook(() => useCatalogOfferingsViewModel(messages), { wrapper });

    await waitFor(() => {
      expect(mockCatalogRepo.listOfferings).toHaveBeenCalledTimes(1);
      expect(mockCatalogRepo.getTaxCategories).toHaveBeenCalledTimes(1);
    });
  });

  it("keeps CatalogPricing queries disabled when authenticated platform admin has neither currentTenant nor user.tenantId", async () => {
    useAppStore.setState({
      isAuthenticated: true,
      user: { id: "plat-admin", tenantId: null } as never,
    });

    const { result } = renderHook(() => useCatalogTenantScope(), { wrapper });
    expect(result.current).toBeNull();

    renderHook(() => useCatalogOfferingsViewModel(messages), { wrapper });
    await Promise.resolve();

    expect(mockCatalogRepo.listOfferings).not.toHaveBeenCalled();
    expect(mockCatalogRepo.getTaxCategories).not.toHaveBeenCalled();
  });

  it("prefers TenantContext drill-down tenantId and falls back to standalone when unauthenticated", () => {
    useAppStore.setState({
      isAuthenticated: true,
      user: { id: "plat-admin", tenantId: null } as never,
    });
    mockContextTenantId.current = "t-drilldown";

    const { result: drillResult } = renderHook(() => useCatalogTenantScope(), { wrapper });
    expect(drillResult.current).toBe("t-drilldown");

    mockContextTenantId.current = null;
    useAppStore.setState({ isAuthenticated: false, user: null });
    const { result: unauthResult } = renderHook(() => useCatalogTenantScope(), { wrapper });
    expect(unauthResult.current).toBe("standalone");
  });
});
