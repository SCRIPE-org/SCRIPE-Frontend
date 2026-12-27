import { describe, expect, it, vi } from "vitest";
import { CatalogPricingService } from "./CatalogPricingService";

describe("CatalogPricingService", () => {
  it("lists offerings with optional status and branchId query filters", async () => {
    const get = vi
      .fn()
      .mockResolvedValue({ items: [], totalCount: 0, pageNumber: 1, pageSize: 20, totalPages: 0 });
    const service = new CatalogPricingService({ get } as never);

    await service.listOfferings({ status: "Published", branchId: "br-1", page: 2, pageSize: 10 });

    expect(get).toHaveBeenCalledWith(
      "/v1/catalog-pricing/offerings?status=Published&branchId=br-1&page=2&pageSize=10",
    );
  });

  it("creates branch/site/department-scoped offering with idempotency intent", async () => {
    const postWithRetry = vi.fn().mockResolvedValue({ id: "off-1", name: "Consulting Pack" });
    const service = new CatalogPricingService({ postWithRetry } as never);

    await service.createOffering({
      name: "Consulting Pack",
      defaultCurrencyCode: "USD",
      pricingUnit: "PerSession",
      branchId: "br-1",
      siteId: "site-1",
      departmentId: "dept-1",
      initialUnitPrice: 120,
      idempotencyKey: "key-offer-1",
    });

    expect(postWithRetry).toHaveBeenCalledWith(
      "/v1/catalog-pricing/offerings",
      expect.objectContaining({
        name: "Consulting Pack",
        defaultCurrencyCode: "USD",
        pricingUnit: "PerSession",
        branchId: "br-1",
        siteId: "site-1",
        departmentId: "dept-1",
        initialUnitPrice: 120,
      }),
      undefined,
      { idempotencyKey: "key-offer-1" },
    );
  });

  it("calculates generic non-Venue offering quote with null schedulableResourceId and org scopes", async () => {
    const postWithRetry = vi.fn().mockResolvedValue({ id: "q-1", grandTotal: 250 });
    const service = new CatalogPricingService({ postWithRetry } as never);

    await service.calculateQuote({
      offeringId: "off-1",
      schedulableResourceId: null,
      contactId: "contact-1",
      quantity: 2,
      requestedStartUtc: "2026-12-10T10:00:00.000Z",
      requestedEndUtc: "2026-12-10T12:00:00.000Z",
      currencyCode: "USD",
      expiresAtUtc: "2026-12-11T10:00:00.000Z",
      branchId: "br-1",
      siteId: null,
      departmentId: "dept-1",
      idempotencyKey: "key-quote-1",
    });

    expect(postWithRetry).toHaveBeenCalledWith(
      "/v1/catalog-pricing/price-quotes/calculate",
      expect.objectContaining({
        offeringId: "off-1",
        schedulableResourceId: null,
        contactId: "contact-1",
        branchId: "br-1",
        departmentId: "dept-1",
      }),
      undefined,
      { idempotencyKey: "key-quote-1" },
    );
  });

  it("applies quote override via kebab-case endpoint with idempotency key", async () => {
    const postWithRetry = vi.fn().mockResolvedValue({ id: "ov-1" });
    const service = new CatalogPricingService({ postWithRetry } as never);

    await service.overrideQuote("q-1", {
      adjustmentAmount: -15,
      reason: "Corporate agreement discount",
      idempotencyKey: "key-ov-1",
    });

    expect(postWithRetry).toHaveBeenCalledWith(
      "/v1/catalog-pricing/price-quotes/q-1/override",
      { adjustmentAmount: -15, reason: "Corporate agreement discount" },
      undefined,
      { idempotencyKey: "key-ov-1" },
    );
  });
});
