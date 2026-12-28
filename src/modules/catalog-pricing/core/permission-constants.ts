/**
 * CatalogPricing Module Permissions
 *
 * Canonical permission constants aligned 1:1 with backend `CatalogPricingPermissionProvider`.
 */
export const CATALOG_PRICING_PERMISSIONS = {
  VIEW_COMMERCIALS: "catalog-pricing.view-commercials.view",
  CALCULATE_QUOTE: "catalog-pricing.calculate-quote.view",
  VALIDATE_ELIGIBILITY: "catalog-pricing.validate-eligibility.view",
  CREATE_CATALOG_ITEM: "catalog-pricing.create-catalog-item.manage",
  PUBLISH_OFFERING: "catalog-pricing.publish-offering.manage",
  RETIRE_OFFERING: "catalog-pricing.retire-offering.manage",
  CREATE_PRICE_BOOK_VERSION: "catalog-pricing.create-price-book-version.manage",
  APPLY_DISCOUNT_TAX: "catalog-pricing.apply-discount-tax.manage",
  APPLY_CONTRACT_RATE: "catalog-pricing.apply-contract-rate.manage",
  SET_PRICE_RULE: "catalog-pricing.set-price-rule.manage",
  SNAPSHOT_PRICE: "catalog-pricing.snapshot-price.manage",
  OVERRIDE_PRICE: "catalog-pricing.override-price.manage",

  // Compatibility aliases for SYSTEM_PERMISSIONS
  CATALOG_PRICING_VIEW_COMMERCIALS: "catalog-pricing.view-commercials.view",
  CATALOG_PRICING_CALCULATE_QUOTE: "catalog-pricing.calculate-quote.view",
  CATALOG_PRICING_VALIDATE_ELIGIBILITY: "catalog-pricing.validate-eligibility.view",
  CATALOG_PRICING_CREATE_CATALOG_ITEM: "catalog-pricing.create-catalog-item.manage",
  CATALOG_PRICING_PUBLISH_OFFERING: "catalog-pricing.publish-offering.manage",
  CATALOG_PRICING_RETIRE_OFFERING: "catalog-pricing.retire-offering.manage",
  CATALOG_PRICING_CREATE_PRICE_BOOK_VERSION: "catalog-pricing.create-price-book-version.manage",
  CATALOG_PRICING_APPLY_DISCOUNT_TAX: "catalog-pricing.apply-discount-tax.manage",
  CATALOG_PRICING_APPLY_CONTRACT_RATE: "catalog-pricing.apply-contract-rate.manage",
  CATALOG_PRICING_SET_PRICE_RULE: "catalog-pricing.set-price-rule.manage",
  CATALOG_PRICING_SNAPSHOT_PRICE: "catalog-pricing.snapshot-price.manage",
  CATALOG_PRICING_OVERRIDE_PRICE: "catalog-pricing.override-price.manage",
} as const;
