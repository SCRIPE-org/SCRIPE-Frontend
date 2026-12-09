/** Wire DTO representations aligned with CatalogPricing ASP.NET Core endpoints. */
export type {
  CatalogOfferingSummary as OfferingListItemDto,
  CatalogOfferingDetail as OfferingDto,
  CreateCatalogOfferingInput as CreateOfferingRequestDto,
  CatalogPriceQuote as PriceQuoteDto,
  CalculateCatalogPriceQuoteInput as CalculatePriceQuoteRequestDto,
  OverrideCatalogPriceQuoteInput as OverridePriceQuoteRequestDto,
  CatalogPriceQuoteOverrideResult as PriceQuoteOverrideResponseDto,
  CatalogTaxCategory as TaxCategoryDto,
  CreateCatalogTaxCategoryInput as CreateTaxCategoryRequestDto,
  CatalogPagedResult as CatalogPagedResponseDto,
} from "../../domain/entities/CatalogPricing";
