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
} from "../../domain/entities/CatalogPricing";
import type { ICatalogPricingRepository } from "../../domain/interfaces/ICatalogPricingRepository";
import type { ICatalogPricingService } from "../../domain/interfaces/ICatalogPricingService";

/** Repository wrapping CatalogPricing HTTP transport operations. */
export class CatalogPricingRepository implements ICatalogPricingRepository {
  constructor(private readonly service: ICatalogPricingService) {}

  listOfferings(
    params: ListCatalogOfferingsParams,
  ): Promise<CatalogPagedResult<CatalogOfferingSummary>> {
    return this.service.listOfferings(params);
  }

  getOfferingById(offeringId: string): Promise<CatalogOfferingDetail> {
    return this.service.getOfferingById(offeringId);
  }

  createOffering(input: CreateCatalogOfferingInput): Promise<CatalogOfferingDetail> {
    return this.service.createOffering(input);
  }

  publishOffering(offeringId: string, idempotencyKey?: string): Promise<CatalogOfferingDetail> {
    return this.service.publishOffering(offeringId, idempotencyKey);
  }

  listQuotes(params: ListCatalogPriceQuotesParams): Promise<CatalogPagedResult<CatalogPriceQuote>> {
    return this.service.listQuotes(params);
  }

  getQuoteById(priceQuoteId: string): Promise<CatalogPriceQuote> {
    return this.service.getQuoteById(priceQuoteId);
  }

  calculateQuote(input: CalculateCatalogPriceQuoteInput): Promise<CatalogPriceQuote> {
    return this.service.calculateQuote(input);
  }

  overrideQuote(
    priceQuoteId: string,
    input: OverrideCatalogPriceQuoteInput,
  ): Promise<CatalogPriceQuoteOverrideResult> {
    return this.service.overrideQuote(priceQuoteId, input);
  }

  getTaxCategories(): Promise<CatalogTaxCategory[]> {
    return this.service.getTaxCategories();
  }

  createTaxCategory(input: CreateCatalogTaxCategoryInput): Promise<CatalogTaxCategory> {
    return this.service.createTaxCategory(input);
  }
}
