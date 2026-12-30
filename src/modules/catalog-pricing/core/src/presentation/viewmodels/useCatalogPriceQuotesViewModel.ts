"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { usePermission } from "@core/hooks/use-permission";
import { useNavigationFeatureEnabled } from "@core/navigation";
import { getCatalogPricingContainer } from "../../../di";
import { CATALOG_PRICING_PERMISSIONS } from "../../../permission-constants";
import { useCatalogQuoteCalculator } from "../hooks/useCatalogQuoteCalculator";
import { useCatalogQuoteOverride } from "../hooks/useCatalogQuoteOverride";
import { useCatalogScopeOptions } from "../hooks/useCatalogScopeOptions";
import { catalogPricingKeys } from "../utils/catalogPricingKeys";

/** Localized notification and validation messages for Price Quote workflows. */
export interface CatalogPriceQuotesMessages {
  fallbackError: string;
  validation: string;
  overrideValidation: string;
}

/**
 * ViewModel for `/catalog-pricing/quotes` — calculates server quotes for generic non-Venue
 * Offerings across Branch/Site/Department scopes (never calling Venue resource endpoints when
 * Venue is disabled) and supports price overrides.
 */
export function useCatalogPriceQuotesViewModel(messages: CatalogPriceQuotesMessages) {
  const { catalogPricingRepository } = getCatalogPricingContainer();
  const { fallbackError, validation, overrideValidation } = messages;

  const canCalculateQuote = usePermission(CATALOG_PRICING_PERMISSIONS.CALCULATE_QUOTE);
  const canViewCommercials = usePermission(CATALOG_PRICING_PERMISSIONS.VIEW_COMMERCIALS);
  const canOverridePrice = usePermission(CATALOG_PRICING_PERMISSIONS.OVERRIDE_PRICE);
  const canSearchContacts = usePermission(SYSTEM_PERMISSIONS.CONTACT_VIEW);

  const venueEnabled = useNavigationFeatureEnabled({
    workspaceKey: "venue",
    featureFlag: "Venue.Enabled",
    routePrefixes: ["/venue/resources"],
    fallbackWhenUnloadedAndUnauthenticated: false,
  });

  const [statusFilter, setStatusFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [branchId, setBranchId] = useState("");
  const [siteId, setSiteId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [inspectedQuoteId, setInspectedQuoteId] = useState<string | null>(null);

  const scopeOptions = useCatalogScopeOptions(branchId);
  const tenantScope = scopeOptions.tenantScope;

  const listFilters = {
    status: statusFilter || undefined,
    branchId: branchFilter || undefined,
    page,
    pageSize,
  };

  const quotesQuery = useQuery({
    queryKey: catalogPricingKeys.quotes(tenantScope ?? "none", listFilters),
    queryFn: () => catalogPricingRepository.listQuotes(listFilters),
    enabled: Boolean(tenantScope) && canCalculateQuote,
  });

  const quoteDetailQuery = useQuery({
    queryKey: catalogPricingKeys.quoteDetail(tenantScope ?? "none", inspectedQuoteId ?? ""),
    queryFn: () => catalogPricingRepository.getQuoteById(inspectedQuoteId!),
    enabled: Boolean(tenantScope) && canCalculateQuote && Boolean(inspectedQuoteId),
  });

  const offeringsQuery = useQuery({
    queryKey: catalogPricingKeys.offerings(tenantScope ?? "none", {
      status: "Published",
      page: 1,
      pageSize: 100,
    }),
    queryFn: () =>
      catalogPricingRepository.listOfferings({
        status: "Published",
        page: 1,
        pageSize: 100,
      }),
    enabled: Boolean(tenantScope) && canViewCommercials,
  });

  const offeringItems = offeringsQuery.data?.items;
  const publishedOfferings = useMemo(() => offeringItems ?? [], [offeringItems]);

  const offeringNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const offering of publishedOfferings) {
      map.set(offering.id, offering.name);
    }
    return map;
  }, [publishedOfferings]);

  const handleBranchChange = useCallback((nextBranch: string) => {
    setBranchId(nextBranch);
    setDepartmentId("");
  }, []);

  const calculatorHook = useCatalogQuoteCalculator({
    tenantScope,
    canSearchContacts,
    venueEnabled,
    publishedOfferings,
    branchId,
    onBranchChange: handleBranchChange,
    siteId,
    setSiteId,
    departmentId,
    setDepartmentId,
    fallbackError,
    validation,
    onQuoteCalculated: (quote) => setInspectedQuoteId(quote.id),
  });

  const overrideHook = useCatalogQuoteOverride({
    tenantScope,
    fallbackError,
    overrideValidation,
  });

  return {
    canCalculateQuote,
    canViewCommercials,
    canOverridePrice,
    canSearchContacts,
    venueEnabled,
    scopeOptions,
    statusFilter,
    setStatusFilter: (val: string) => {
      setStatusFilter(val);
      setPage(1);
    },
    branchFilter,
    setBranchFilter: (val: string) => {
      setBranchFilter(val);
      setPage(1);
    },
    page,
    setPage,
    quotes: quotesQuery.data?.items ?? [],
    totalCount: quotesQuery.data?.totalCount ?? 0,
    totalPages: Math.max(quotesQuery.data?.totalPages ?? 1, 1),
    loading: quotesQuery.isLoading,
    error: quotesQuery.error ?? null,
    refetch: quotesQuery.refetch,
    publishedOfferings,
    offeringNameById,
    inspectedQuoteId,
    setInspectedQuoteId,
    inspectedQuote: quoteDetailQuery.data ?? null,
    detailLoading: quoteDetailQuery.isLoading,
    ...calculatorHook,
    ...overrideHook,
  };
}
