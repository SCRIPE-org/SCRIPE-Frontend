import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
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
import type { ICatalogPricingService } from "../../domain/interfaces/ICatalogPricingService";
import { CATALOG_PRICING_ENDPOINTS } from "./catalog-pricing.endpoints";

/** Transport-only service for sovereign CatalogPricing offerings, quotes, and tax categories. */
export class CatalogPricingService implements ICatalogPricingService {
  constructor(private readonly api: IApiService) {}

  listOfferings(
    params: ListCatalogOfferingsParams,
  ): Promise<CatalogPagedResult<CatalogOfferingSummary>> {
    const url = buildUrl(CATALOG_PRICING_ENDPOINTS.OFFERINGS, {
      status: params.status?.trim() || undefined,
      branchId: params.branchId?.trim() || undefined,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
    });
    return this.api.get<CatalogPagedResult<CatalogOfferingSummary>>(url);
  }

  getOfferingById(offeringId: string): Promise<CatalogOfferingDetail> {
    return this.api.get<CatalogOfferingDetail>(
      CATALOG_PRICING_ENDPOINTS.OFFERING_BY_ID(offeringId),
    );
  }

  createOffering(input: CreateCatalogOfferingInput): Promise<CatalogOfferingDetail> {
    const { idempotencyKey, ...payload } = input;
    return this.postIntent<CatalogOfferingDetail>(
      CATALOG_PRICING_ENDPOINTS.OFFERINGS,
      {
        catalogItemId: payload.catalogItemId || null,
        name: payload.name,
        description: payload.description || null,
        defaultCurrencyCode: payload.defaultCurrencyCode,
        pricingUnit: payload.pricingUnit,
        branchId: payload.branchId || null,
        siteId: payload.siteId || null,
        departmentId: payload.departmentId || null,
        taxCategoryId: payload.taxCategoryId || null,
        initialUnitPrice:
          typeof payload.initialUnitPrice === "number" ? payload.initialUnitPrice : null,
      },
      idempotencyKey,
    );
  }

  publishOffering(offeringId: string, idempotencyKey?: string): Promise<CatalogOfferingDetail> {
    return this.postIntent<CatalogOfferingDetail>(
      CATALOG_PRICING_ENDPOINTS.OFFERING_PUBLISH(offeringId),
      {},
      idempotencyKey,
    );
  }

  listQuotes(params: ListCatalogPriceQuotesParams): Promise<CatalogPagedResult<CatalogPriceQuote>> {
    const url = buildUrl(CATALOG_PRICING_ENDPOINTS.PRICE_QUOTES, {
      status: params.status?.trim() || undefined,
      branchId: params.branchId?.trim() || undefined,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
    });
    return this.api.get<CatalogPagedResult<CatalogPriceQuote>>(url);
  }

  getQuoteById(priceQuoteId: string): Promise<CatalogPriceQuote> {
    return this.api.get<CatalogPriceQuote>(
      CATALOG_PRICING_ENDPOINTS.PRICE_QUOTE_BY_ID(priceQuoteId),
    );
  }

  calculateQuote(input: CalculateCatalogPriceQuoteInput): Promise<CatalogPriceQuote> {
    return this.postIntent<CatalogPriceQuote>(
      CATALOG_PRICING_ENDPOINTS.CALCULATE_QUOTE,
      {
        offeringId: input.offeringId,
        schedulableResourceId: input.schedulableResourceId || null,
        contactId: input.contactId,
        quantity: input.quantity,
        requestedStartUtc: input.requestedStartUtc,
        requestedEndUtc: input.requestedEndUtc,
        currencyCode: input.currencyCode,
        expiresAtUtc: input.expiresAtUtc,
        branchId: input.branchId || null,
        siteId: input.siteId || null,
        departmentId: input.departmentId || null,
        sourceEntityTypeKey: input.sourceEntityTypeKey || null,
        sourceEntityId: input.sourceEntityId || null,
      },
      input.idempotencyKey,
    );
  }

  overrideQuote(
    priceQuoteId: string,
    input: OverrideCatalogPriceQuoteInput,
  ): Promise<CatalogPriceQuoteOverrideResult> {
    const { idempotencyKey, ...payload } = input;
    return this.postIntent<CatalogPriceQuoteOverrideResult>(
      CATALOG_PRICING_ENDPOINTS.OVERRIDE_QUOTE(priceQuoteId),
      payload,
      idempotencyKey,
    );
  }

  getTaxCategories(): Promise<CatalogTaxCategory[]> {
    return this.api.get<CatalogTaxCategory[]>(CATALOG_PRICING_ENDPOINTS.TAX_CATEGORIES);
  }

  createTaxCategory(input: CreateCatalogTaxCategoryInput): Promise<CatalogTaxCategory> {
    return this.api.post<CatalogTaxCategory>(CATALOG_PRICING_ENDPOINTS.TAX_CATEGORIES, input);
  }

  private postIntent<T>(endpoint: string, payload: unknown, idempotencyKey?: string): Promise<T> {
    const intent = idempotencyKey ? { idempotencyKey } : undefined;
    return (
      this.api.postWithRetry?.(endpoint, payload, undefined, intent) ??
      this.api.post(endpoint, payload, undefined, intent)
    );
  }
}
