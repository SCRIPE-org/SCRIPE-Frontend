/** Tenant-isolated TanStack Query keys for sovereign CatalogPricing state. */
export const catalogPricingKeys = {
  all: (tenantScope: string) => ["catalog-pricing", tenantScope] as const,
  offerings: (
    tenantScope: string,
    filters: { status?: string; branchId?: string; page: number; pageSize: number },
  ) => ["catalog-pricing", tenantScope, "offerings", filters] as const,
  offeringDetail: (tenantScope: string, offeringId: string) =>
    ["catalog-pricing", tenantScope, "offering", offeringId] as const,
  quotes: (
    tenantScope: string,
    filters: { status?: string; branchId?: string; page: number; pageSize: number },
  ) => ["catalog-pricing", tenantScope, "quotes", filters] as const,
  quoteDetail: (tenantScope: string, priceQuoteId: string) =>
    ["catalog-pricing", tenantScope, "quote", priceQuoteId] as const,
  taxes: (tenantScope: string) => ["catalog-pricing", tenantScope, "tax-categories"] as const,
  branches: (tenantScope: string) => ["catalog-pricing", tenantScope, "branches"] as const,
  sites: (tenantScope: string) => ["catalog-pricing", tenantScope, "sites"] as const,
  departments: (tenantScope: string, branchId?: string) =>
    ["catalog-pricing", tenantScope, "departments", branchId || "all"] as const,
  contacts: (tenantScope: string, search: string) =>
    ["catalog-pricing", tenantScope, "contacts", search] as const,
};
