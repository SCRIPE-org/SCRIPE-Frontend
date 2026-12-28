import type {
  CalculateCatalogPriceQuoteInput,
  CatalogOfferingDetail,
  CatalogOfferingSummary,
  CatalogPagedResult,
  CatalogPriceQuote,
  CatalogPriceQuoteOverrideResult,
  CatalogTaxCategory,
  CreateCatalogOfferingInput,
  CreateCatalogTaxCategoryInput,
  ListCatalogOfferingsParams,
  ListCatalogPriceQuotesParams,
  OverrideCatalogPriceQuoteInput,
} from "../entities/CatalogPricing";

/** Repository contract consumed by CatalogPricing ViewModels. */
export interface ICatalogPricingRepository {
  listOfferings(
    params: ListCatalogOfferingsParams,
  ): Promise<CatalogPagedResult<CatalogOfferingSummary>>;
  getOfferingById(offeringId: string): Promise<CatalogOfferingDetail>;
  createOffering(input: CreateCatalogOfferingInput): Promise<CatalogOfferingDetail>;
  publishOffering(offeringId: string, idempotencyKey?: string): Promise<CatalogOfferingDetail>;
  listQuotes(params: ListCatalogPriceQuotesParams): Promise<CatalogPagedResult<CatalogPriceQuote>>;
  getQuoteById(priceQuoteId: string): Promise<CatalogPriceQuote>;
  calculateQuote(input: CalculateCatalogPriceQuoteInput): Promise<CatalogPriceQuote>;
  overrideQuote(
    priceQuoteId: string,
    input: OverrideCatalogPriceQuoteInput,
  ): Promise<CatalogPriceQuoteOverrideResult>;
  getTaxCategories(): Promise<CatalogTaxCategory[]>;
  createTaxCategory(input: CreateCatalogTaxCategoryInput): Promise<CatalogTaxCategory>;
}
