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

/** Transport contract for sovereign CatalogPricing HTTP operations. */
export interface ICatalogPricingService {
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
