import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * Sovereign CatalogPricing HTTP endpoints (strict kebab-case matching ASP.NET controllers).
 */
export const CATALOG_PRICING_ENDPOINTS = {
  OFFERINGS: `${V1}/catalog-pricing/offerings`,
  OFFERING_BY_ID: (offeringId: string) =>
    `${V1}/catalog-pricing/offerings/${encodeURIComponent(offeringId)}`,
  OFFERING_PUBLISH: (offeringId: string) =>
    `${V1}/catalog-pricing/offerings/${encodeURIComponent(offeringId)}/publish`,
  PRICE_QUOTES: `${V1}/catalog-pricing/price-quotes`,
  PRICE_QUOTE_BY_ID: (priceQuoteId: string) =>
    `${V1}/catalog-pricing/price-quotes/${encodeURIComponent(priceQuoteId)}`,
  CALCULATE_QUOTE: `${V1}/catalog-pricing/price-quotes/calculate`,
  OVERRIDE_QUOTE: (priceQuoteId: string) =>
    `${V1}/catalog-pricing/price-quotes/${encodeURIComponent(priceQuoteId)}/override`,
  TAX_CATEGORIES: `${V1}/catalog-pricing/tax-categories`,
  ORGANIZATION_BRANCHES: `${V1}/branches`,
  ORGANIZATION_DEPARTMENTS: `${V1}/departments`,
  ORGANIZATION_SITES: `${V1}/sites`,
  CONTACTS: `${V1}/contacts`,
} as const;
