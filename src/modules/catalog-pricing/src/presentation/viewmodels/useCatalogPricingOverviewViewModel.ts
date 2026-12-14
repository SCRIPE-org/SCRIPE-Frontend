"use client";

import { useQuery } from "@tanstack/react-query";
import { usePermission } from "@core/hooks/use-permission";
import { useNavigationFeatureEnabled } from "@core/navigation";
import { getCatalogPricingContainer } from "../../../di";
import { CATALOG_PRICING_PERMISSIONS } from "../../../permission-constants";
import { catalogPricingKeys } from "../utils/catalogPricingKeys";
import { useCatalogScopeOptions } from "../hooks/useCatalogScopeOptions";

/**
 * ViewModel for `/catalog-pricing` Overview page.
 * Aggregates recent Offerings, Price Quotes, Tax Categories, and Venue capability status
 * without invoking any Venue APIs when Venue is disabled.
 */
export function useCatalogPricingOverviewViewModel() {
  const { catalogPricingRepository } = getCatalogPricingContainer();
  const canViewCommercials = usePermission(CATALOG_PRICING_PERMISSIONS.VIEW_COMMERCIALS);
  const canCalculateQuotes = usePermission(CATALOG_PRICING_PERMISSIONS.CALCULATE_QUOTE);
  const scopeOptions = useCatalogScopeOptions();
  const tenantScope = scopeOptions.tenantScope;

  const venueEnabled = useNavigationFeatureEnabled({
    workspaceKey: "venue",
    featureFlag: "Venue.Enabled",
    routePrefixes: ["/venue/resources"],
    fallbackWhenUnloadedAndUnauthenticated: false,
  });

  const offeringsQuery = useQuery({
    queryKey: catalogPricingKeys.offerings(tenantScope ?? "none", {
      page: 1,
      pageSize: 5,
    }),
    queryFn: () => catalogPricingRepository.listOfferings({ page: 1, pageSize: 5 }),
    enabled: Boolean(tenantScope) && canViewCommercials,
  });

  const quotesQuery = useQuery({
    queryKey: catalogPricingKeys.quotes(tenantScope ?? "none", {
      page: 1,
      pageSize: 5,
    }),
    queryFn: () => catalogPricingRepository.listQuotes({ page: 1, pageSize: 5 }),
    enabled: Boolean(tenantScope) && canCalculateQuotes,
  });

  const activeQuotesQuery = useQuery({
    queryKey: catalogPricingKeys.quotes(tenantScope ?? "none", {
      status: "Active",
      page: 1,
      pageSize: 1,
    }),
    queryFn: () => catalogPricingRepository.listQuotes({ status: "Active", page: 1, pageSize: 1 }),
    enabled: Boolean(tenantScope) && canCalculateQuotes,
  });

  const taxesQuery = useQuery({
    queryKey: catalogPricingKeys.taxes(tenantScope ?? "none"),
    queryFn: () => catalogPricingRepository.getTaxCategories(),
    enabled: Boolean(tenantScope) && canViewCommercials,
  });

  const refetchAll = async () => {
    await Promise.all([
      canViewCommercials ? offeringsQuery.refetch() : Promise.resolve(),
      canViewCommercials ? taxesQuery.refetch() : Promise.resolve(),
      canCalculateQuotes ? quotesQuery.refetch() : Promise.resolve(),
      canCalculateQuotes ? activeQuotesQuery.refetch() : Promise.resolve(),
    ]);
  };

  return {
    canViewCommercials,
    canCalculateQuotes,
    venueEnabled,
    scopeOptions,
    offerings: offeringsQuery.data?.items ?? [],
    totalOfferingsCount: offeringsQuery.data?.totalCount ?? null,
    quotes: quotesQuery.data?.items ?? [],
    totalQuotesCount: quotesQuery.data?.totalCount ?? 0,
    activeQuotesCount: activeQuotesQuery.data?.totalCount ?? null,
    activeQuotesLoading: canCalculateQuotes && activeQuotesQuery.isLoading,
    activeQuotesError: activeQuotesQuery.error ?? null,
    refetchActiveQuotes: () => activeQuotesQuery.refetch(),
    taxCategories: taxesQuery.data ?? [],
    loading:
      (canViewCommercials && (offeringsQuery.isLoading || taxesQuery.isLoading)) ||
      (canCalculateQuotes && quotesQuery.isLoading),
    error: offeringsQuery.error ?? quotesQuery.error ?? taxesQuery.error ?? null,
    refetchAll,
  };
}
