/**
 * Rental price configuration returned by `GET /v1/catalog-pricing/resource-rental-prices/{id}`.
 *
 * `configured === true` guarantees an active published price entry (including explicit valid `0`)
 * with a 3-letter ISO currency code. `configured === false` represents an authorized resource that
 * has no rental rate configured yet (nullable pricing fields — never fabricated `0` or `"SAR"`).
 */
export interface ResourceRentalPriceConfiguration {
  configured?: boolean;
  resourceRentalOfferingId: string | null;
  schedulableResourceId: string;
  offeringId: string | null;
  priceBookId: string | null;
  priceBookVersionId: string | null;
  displayName: string | null;
  currencyCode: string | null;
  unitPrice: number | null;
  effectiveFromUtc: string | null;
  minDurationMinutes: number | null;
  maxDurationMinutes: number | null;
  incrementMinutes: number | null;
  taxCategoryId: string | null;
}

/** Narrowed configured rental price with verified non-null ISO currency and finite unit price. */
export interface ConfiguredResourceRentalPriceConfiguration extends ResourceRentalPriceConfiguration {
  configured: true;
  offeringId: string;
  displayName: string;
  currencyCode: string;
  unitPrice: number;
  effectiveFromUtc: string;
}

const ISO_CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/;

/** Normalizes and validates a 3-letter uppercase ISO 4217 currency code, returning `null` if invalid. */
export function normalizeIsoCurrencyCode(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toUpperCase();
  return ISO_CURRENCY_CODE_PATTERN.test(normalized) ? normalized : null;
}

/**
 * Type guard verifying a resource rental price payload represents a real configured rate.
 * Explicit valid `unitPrice === 0` is accepted when paired with `offeringId` and a valid ISO currency.
 */
export function isConfiguredRentalPrice(
  config: ResourceRentalPriceConfiguration | null | undefined,
): config is ConfiguredResourceRentalPriceConfiguration {
  if (!config || config.configured === false) return false;
  if (typeof config.offeringId !== "string" || config.offeringId.trim().length === 0) return false;
  if (typeof config.effectiveFromUtc !== "string" || config.effectiveFromUtc.trim().length === 0) {
    return false;
  }
  if (typeof config.unitPrice !== "number" || !Number.isFinite(config.unitPrice)) return false;
  if (!normalizeIsoCurrencyCode(config.currencyCode)) return false;
  return true;
}

/**
 * Documentation for module export
 */
export interface ConfigureResourceRentalPriceInput {
  schedulableResourceId: string;
  displayName: string;
  currencyCode: string;
  unitPrice: number;
  effectiveFromUtc: string;
  minDurationMinutes: number | null;
  maxDurationMinutes: number | null;
  incrementMinutes: number | null;
  taxCategoryId: string | null;
  idempotencyKey?: string;
}

/**
 * Documentation for module export
 */
export interface TaxCategory {
  id: string;
  name: string;
  code: string;
  ratePercentage: number;
  isInclusive: boolean;
  status: string;
}

/**
 * Documentation for module export
 */
export interface CreateTaxCategoryInput {
  name: string;
  code: string;
  ratePercentage: number;
  isInclusive: boolean;
}

/**
 * Documentation for module export
 */
export interface CalculatePriceQuoteInput {
  offeringId: string;
  resourceId?: string | null;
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

/**
 * Documentation for module export
 */
export interface PriceQuoteLineItem {
  description: string;
  lineType: string;
  amount: number;
  sortOrder: number;
}

/**
 * Documentation for module export
 */
export interface PriceQuoteTraceItem {
  tier: string;
  applied: boolean;
  reason: string;
  amount: number | null;
}

/**
 * Documentation for module export
 */
export interface PriceQuote {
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
  status: string;
  expiresAtUtc: string;
  lines?: PriceQuoteLineItem[];
  trace?: PriceQuoteTraceItem[];
  branchId?: string | null;
  siteId?: string | null;
  departmentId?: string | null;
  sourceEntityTypeKey?: string | null;
  sourceEntityId?: string | null;
  wasIdempotentReplay: boolean;
}

/**
 * Documentation for module export
 */
export interface OverridePriceQuoteInput {
  adjustmentAmount: number;
  reason: string;
  idempotencyKey?: string;
}

/**
 * Documentation for module export
 */
export interface PriceQuoteOverride {
  id: string;
  priceQuoteId: string;
  originalGrandTotal: number;
  adjustmentAmount: number;
  overriddenGrandTotal: number;
  reason: string;
  appliedAtUtc: string;
  wasIdempotentReplay: boolean;
}
