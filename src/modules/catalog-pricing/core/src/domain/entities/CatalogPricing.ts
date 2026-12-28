/** Billing unit convention supported by CatalogPricing Offerings. */
export type PricingUnit = "PerHour" | "PerSession" | "PerParticipant" | "PerDay" | "Flat";

/** Lifecycle status of a commercial Offering. */
export type OfferingStatus = "Draft" | "Published" | "Retired";

/** Lifecycle status of a server-authoritative Price Quote. */
export type PriceQuoteStatus = "Active" | "Expired" | "Converted";

/** Standard paginated list envelope returned by CatalogPricing endpoints. */
export interface CatalogPagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber?: number;
  page?: number;
  pageSize: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

/** Summary row returned by `GET /api/v1/catalog-pricing/offerings`. */
export interface CatalogOfferingSummary {
  id: string;
  catalogItemId: string;
  name: string;
  status: OfferingStatus | string;
  defaultCurrencyCode: string;
  pricingUnit: PricingUnit | string;
  activeUnitPrice: number | null;
  activeCurrencyCode: string | null;
  branchId: string | null;
  siteId: string | null;
  departmentId: string | null;
  schedulableResourceId: string | null;
}

/** Detailed representation returned by `GET /api/v1/catalog-pricing/offerings/{id}`. */
export interface CatalogOfferingDetail {
  id: string;
  catalogItemId: string;
  name: string;
  description: string | null;
  status: OfferingStatus | string;
  defaultCurrencyCode: string;
  pricingUnit: PricingUnit | string;
  publishedAtUtc: string | null;
  retiredAtUtc: string | null;
  createdAt: string;
  modifiedAt: string | null;
  activeUnitPrice: number | null;
  activeCurrencyCode: string | null;
  taxCategoryId: string | null;
  branchId: string | null;
  siteId: string | null;
  departmentId: string | null;
  schedulableResourceId: string | null;
}

/** Command input for creating a generic or scope-bound commercial Offering. */
export interface CreateCatalogOfferingInput {
  catalogItemId?: string | null;
  name: string;
  description?: string | null;
  defaultCurrencyCode: string;
  pricingUnit: PricingUnit;
  branchId?: string | null;
  siteId?: string | null;
  departmentId?: string | null;
  taxCategoryId?: string | null;
  initialUnitPrice?: number | null;
  idempotencyKey?: string;
}

/** Query parameters for listing Offerings. */
export interface ListCatalogOfferingsParams {
  status?: string;
  branchId?: string;
  page?: number;
  pageSize?: number;
}

/** Calculated line item inside a Price Quote response. */
export interface CatalogPriceQuoteLine {
  description: string;
  lineType: string;
  amount: number;
  sortOrder: number;
}

/** Pricing engine trace step inside a Price Quote response. */
export interface CatalogPriceQuoteTrace {
  tier: string;
  applied: boolean;
  reason: string;
  amount: number | null;
}

/** Full Price Quote representation returned by calculate/list/detail endpoints. */
export interface CatalogPriceQuote {
  id: string;
  quoteNumber: string;
  offeringId: string;
  schedulableResourceId: string | null;
  contactId: string;
  quantity: number;
  requestedStartUtc: string;
  requestedEndUtc: string;
  currencyCode: string;
  subtotalAmount: number;
  discountAmount: number;
  taxAmount: number;
  roundingAdjustment: number;
  grandTotal: number;
  status: PriceQuoteStatus | string;
  expiresAtUtc: string;
  lines: CatalogPriceQuoteLine[];
  trace: CatalogPriceQuoteTrace[];
  wasIdempotentReplay: boolean;
  branchId: string | null;
  siteId: string | null;
  departmentId: string | null;
  sourceEntityTypeKey: string | null;
  sourceEntityId: string | null;
}

/** Query parameters for listing Price Quotes. */
export interface ListCatalogPriceQuotesParams {
  status?: string;
  branchId?: string;
  page?: number;
  pageSize?: number;
}

/** Request payload for calculating a server-authoritative Price Quote. */
export interface CalculateCatalogPriceQuoteInput {
  offeringId: string;
  schedulableResourceId?: string | null;
  contactId: string;
  quantity: number;
  requestedStartUtc: string;
  requestedEndUtc: string;
  currencyCode: string;
  expiresAtUtc: string;
  branchId?: string | null;
  siteId?: string | null;
  departmentId?: string | null;
  sourceEntityTypeKey?: string | null;
  sourceEntityId?: string | null;
  idempotencyKey?: string;
}

/** Request payload for overriding an active Price Quote total. */
export interface OverrideCatalogPriceQuoteInput {
  adjustmentAmount: number;
  reason: string;
  idempotencyKey?: string;
}

/** Server response returned after overriding a Price Quote. */
export interface CatalogPriceQuoteOverrideResult {
  id: string;
  priceQuoteId: string;
  originalGrandTotal: number;
  adjustmentAmount: number;
  overriddenGrandTotal: number;
  reason: string;
  appliedAtUtc: string;
  wasIdempotentReplay: boolean;
}

/** Tenant Tax Category configuration entry. */
export interface CatalogTaxCategory {
  id: string;
  name: string;
  code: string;
  ratePercentage: number;
  isInclusive: boolean;
  status: string;
}

/** Input payload for creating a tenant Tax Category. */
export interface CreateCatalogTaxCategoryInput {
  name: string;
  code: string;
  ratePercentage: number;
  isInclusive: boolean;
}

/** Minimal OrganizationCore scope option (Branch, Site, or Department). */
export interface CatalogScopeOption {
  id: string;
  name: string;
  code?: string | null;
  branchId?: string | null;
}

/** Minimal Contacts customer lookup result for quote calculation. */
export interface CatalogContactLookupOption {
  id: string;
  displayName: string;
  contactKind?: string | null;
  email?: string | null;
  phone?: string | null;
}
