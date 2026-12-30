import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getCatalogPricingContainer } from "../../../di";
import { en as catalogEn } from "../../../locales";
import { CatalogOfferingsView } from "./CatalogOfferingsView";
import { CatalogPriceQuotesView } from "./CatalogPriceQuotesView";
import { CatalogPricingOverviewView } from "./CatalogPricingOverviewView";

const mockPermissions = new Set<string>();
const mockVenueEnabled = { current: false };

vi.mock("@core/routing/navigation", () => ({
  usePathname: () => "/catalog-pricing",
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: (code: string) => mockPermissions.has(code),
}));

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: vi.fn(),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() }),
}));

vi.mock("@core/navigation", () => ({
  useNavigationFeatureEnabled: () => mockVenueEnabled.current,
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => "tenant-1",
}));

function lookupDict(key: string): string {
  const parts = key.split(".");
  let cur: unknown = catalogEn;
  for (const part of parts) {
    if (cur && typeof cur === "object" && part in cur) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof cur === "string" ? cur : key;
}

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: { defaultValue?: string }) => {
      const resolved = lookupDict(key);
      return resolved !== key ? resolved : (params?.defaultValue ?? key);
    },
    direction: "ltr" as const,
  }),
}));

vi.mock("../../../di", () => ({
  getCatalogPricingContainer: vi.fn(),
}));

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

afterEach(() => {
  mockPermissions.clear();
  mockVenueEnabled.current = false;
  vi.clearAllMocks();
});

describe("Sovereign CatalogPricing views", () => {
  it("renders Overview in standalone mode without Venue link when Venue is disabled", async () => {
    mockPermissions.add("catalog-pricing.view-commercials.view");
    mockPermissions.add("catalog-pricing.calculate-quote.view");

    vi.mocked(getCatalogPricingContainer).mockReturnValue({
      catalogPricingRepository: {
        listOfferings: vi.fn().mockResolvedValue({
          items: [
            {
              id: "off-1",
              catalogItemId: "ci-1",
              name: "Enterprise Advisory",
              status: "Published",
              defaultCurrencyCode: "USD",
              pricingUnit: "PerSession",
              activeUnitPrice: 250,
              activeCurrencyCode: "USD",
              branchId: null,
              siteId: null,
              departmentId: null,
              schedulableResourceId: null,
            },
          ],
          totalCount: 1,
          pageNumber: 1,
          pageSize: 5,
          totalPages: 1,
        }),
        listQuotes: vi.fn().mockResolvedValue({
          items: [],
          totalCount: 0,
          pageNumber: 1,
          pageSize: 5,
          totalPages: 0,
        }),
        getTaxCategories: vi.fn().mockResolvedValue([]),
      },
      scopeLookupRepository: {
        listBranches: vi.fn(),
        listSites: vi.fn(),
        listDepartments: vi.fn(),
        searchContacts: vi.fn(),
      },
    } as never);

    renderWithQuery(<CatalogPricingOverviewView />);

    await waitFor(() => expect(screen.getByText("Enterprise Advisory")).toBeTruthy());
    expect(screen.getByText("Standalone Catalog & Pricing")).toBeTruthy();
    expect(screen.queryByText("Venue Resource Rates")).toBeNull();
  });

  it("renders branch-scoped offerings cleanly when Venue is disabled", async () => {
    mockPermissions.add("catalog-pricing.view-commercials.view");
    mockPermissions.add("branches.view");

    const listOfferings = vi.fn().mockResolvedValue({
      items: [
        {
          id: "off-2",
          catalogItemId: "ci-2",
          name: "Branch Package",
          status: "Published",
          defaultCurrencyCode: "USD",
          pricingUnit: "Flat",
          activeUnitPrice: 400,
          activeCurrencyCode: "USD",
          branchId: "br-1",
          siteId: null,
          departmentId: null,
          schedulableResourceId: null,
        },
      ],
      totalCount: 1,
      pageNumber: 1,
      pageSize: 20,
      totalPages: 1,
    });

    vi.mocked(getCatalogPricingContainer).mockReturnValue({
      catalogPricingRepository: {
        listOfferings,
        getTaxCategories: vi.fn().mockResolvedValue([]),
      },
      scopeLookupRepository: {
        listBranches: vi.fn().mockResolvedValue([{ id: "br-1", name: "Downtown HQ", code: "HQ" }]),
        listSites: vi.fn(),
        listDepartments: vi.fn(),
        searchContacts: vi.fn(),
      },
    } as never);

    renderWithQuery(<CatalogOfferingsView />);

    await waitFor(() => expect(screen.getByText("Branch Package")).toBeTruthy());
    expect(screen.getByText("Branch: Downtown HQ")).toBeTruthy();
  });

  it("blocks Price Quotes view cleanly when caller lacks catalog-pricing.calculate-quote.view", () => {
    vi.mocked(getCatalogPricingContainer).mockReturnValue({
      catalogPricingRepository: {
        listQuotes: vi.fn(),
      },
      scopeLookupRepository: {
        listBranches: vi.fn(),
        listSites: vi.fn(),
        listDepartments: vi.fn(),
        searchContacts: vi.fn(),
      },
    } as never);

    renderWithQuery(<CatalogPriceQuotesView />);

    expect(screen.getByText("Quote access required")).toBeTruthy();
  });

  it("queries status=Active for the activeQuotes KPI card and neutralizes unauthorized KPIs", async () => {
    mockPermissions.add("catalog-pricing.calculate-quote.view");

    const listQuotes = vi.fn().mockImplementation(async (params: { status?: string }) => ({
      items: [],
      totalCount: params?.status === "Active" ? 3 : 12,
      pageNumber: 1,
      pageSize: params?.status === "Active" ? 1 : 5,
      totalPages: 1,
    }));

    vi.mocked(getCatalogPricingContainer).mockReturnValue({
      catalogPricingRepository: {
        listOfferings: vi.fn(),
        listQuotes,
        getTaxCategories: vi.fn(),
      },
      scopeLookupRepository: {
        listBranches: vi.fn(),
        listSites: vi.fn(),
        listDepartments: vi.fn(),
        searchContacts: vi.fn(),
      },
    } as never);

    renderWithQuery(<CatalogPricingOverviewView />);

    await waitFor(() => expect(screen.getByText("3")).toBeTruthy());
    expect(listQuotes).toHaveBeenCalledWith({ status: "Active", page: 1, pageSize: 1 });
    expect(screen.queryByText("12")).toBeNull();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
  });

  it("isolates activeQuotes failures to the Active Quotes KPI card when other overview queries succeed", async () => {
    mockPermissions.add("catalog-pricing.view-commercials.view");
    mockPermissions.add("catalog-pricing.calculate-quote.view");

    const listQuotes = vi.fn().mockImplementation(async (params: { status?: string }) => {
      if (params?.status === "Active") {
        throw new Error("Active quotes telemetry timeout");
      }
      return {
        items: [],
        totalCount: 0,
        pageNumber: 1,
        pageSize: 5,
        totalPages: 0,
      };
    });

    vi.mocked(getCatalogPricingContainer).mockReturnValue({
      catalogPricingRepository: {
        listOfferings: vi.fn().mockResolvedValue({
          items: [],
          totalCount: 0,
          pageNumber: 1,
          pageSize: 5,
          totalPages: 0,
        }),
        listQuotes,
        getTaxCategories: vi.fn().mockResolvedValue([
          { id: "tax-1", name: "VAT", code: "VAT", ratePercent: 14, isInclusive: false },
          { id: "tax-2", name: "Zero", code: "ZERO", ratePercent: 0, isInclusive: false },
        ]),
      },
      scopeLookupRepository: {
        listBranches: vi.fn(),
        listSites: vi.fn(),
        listDepartments: vi.fn(),
        searchContacts: vi.fn(),
      },
    } as never);

    renderWithQuery(<CatalogPricingOverviewView />);

    await waitFor(() => expect(screen.getByTestId("catalog-pricing-overview")).toBeTruthy());
    expect(screen.getByText("Catalog & Pricing Overview")).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();
    expect(screen.getByText(/Unable to load commercial data/i)).toBeTruthy();
    expect(screen.getByText(/Retry/i)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^retry$/i })).toBeNull();

    listQuotes.mockResolvedValueOnce({
      items: [],
      totalCount: 4,
      pageNumber: 1,
      pageSize: 1,
      totalPages: 1,
    });
    const retryBtn = screen.getByRole("button", { name: /Active Quotes/i });
    fireEvent.click(retryBtn);
    await waitFor(() => expect(screen.getByText("4")).toBeTruthy());
  });
});
