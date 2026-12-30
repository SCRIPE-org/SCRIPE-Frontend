import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { isConfiguredRentalPrice, normalizeIsoCurrencyCode } from "@modules/venue/types";
import { useClickToBookPricing } from "./useClickToBookPricing";

function createBaseProps(overrides?: Partial<Parameters<typeof useClickToBookPricing>[0]>) {
  const tRef = { current: (key: string) => key };
  const commercialPricingRepository = {
    getResourceConfiguration: vi.fn(),
    calculateQuote: vi.fn(),
    overrideQuote: vi.fn(),
    configureResourcePrice: vi.fn(),
    getTaxCategories: vi.fn(),
    createTaxCategory: vi.fn(),
  };

  return {
    commercialPricingRepository,
    selectedResource: { id: "res-1", name: "Court 1" } as never,
    selectedCustomer: { id: "cust-1", displayName: "Player One" } as never,
    startUtc: "2026-12-26T10:00:00Z",
    endUtc: "2026-12-26T11:00:00Z",
    canOverridePrice: false,
    catalogPricingEnabled: true,
    tRef,
    onQuoteLoaded: vi.fn(),
    ...overrides,
    // Keep mock function types visible to tests after spreading overrides.
    mockPricingRepo: commercialPricingRepository,
  };
}

describe("rental price configuration guards", () => {
  it("normalizes valid ISO 4217 codes and rejects malformed values", () => {
    expect(normalizeIsoCurrencyCode(" usd ")).toBe("USD");
    expect(normalizeIsoCurrencyCode("EGP")).toBe("EGP");
    expect(normalizeIsoCurrencyCode("")).toBeNull();
    expect(normalizeIsoCurrencyCode("US")).toBeNull();
    expect(normalizeIsoCurrencyCode("US1")).toBeNull();
    expect(normalizeIsoCurrencyCode(null)).toBeNull();
  });

  it("distinguishes configured (incl. explicit valid 0) from unconfigured and invalid payloads", () => {
    expect(
      isConfiguredRentalPrice({
        configured: true,
        resourceRentalOfferingId: "rro-1",
        schedulableResourceId: "res-1",
        offeringId: "off-1",
        priceBookId: "pb-1",
        priceBookVersionId: "pbv-1",
        displayName: "Standard Court",
        currencyCode: "USD",
        unitPrice: 120,
        effectiveFromUtc: "2026-01-01T00:00:00Z",
        minDurationMinutes: 60,
        maxDurationMinutes: 180,
        incrementMinutes: 30,
        taxCategoryId: null,
      }),
    ).toBe(true);

    expect(
      isConfiguredRentalPrice({
        configured: true,
        resourceRentalOfferingId: "rro-1",
        schedulableResourceId: "res-1",
        offeringId: "off-1",
        priceBookId: "pb-1",
        priceBookVersionId: "pbv-1",
        displayName: "Complimentary Court",
        currencyCode: "EGP",
        unitPrice: 0,
        effectiveFromUtc: "2026-01-01T00:00:00Z",
        minDurationMinutes: null,
        maxDurationMinutes: null,
        incrementMinutes: null,
        taxCategoryId: null,
      }),
    ).toBe(true);

    expect(
      isConfiguredRentalPrice({
        configured: false,
        resourceRentalOfferingId: null,
        schedulableResourceId: "res-1",
        offeringId: null,
        priceBookId: null,
        priceBookVersionId: null,
        displayName: null,
        currencyCode: null,
        unitPrice: null,
        effectiveFromUtc: null,
        minDurationMinutes: null,
        maxDurationMinutes: null,
        incrementMinutes: null,
        taxCategoryId: null,
      }),
    ).toBe(false);

    expect(
      isConfiguredRentalPrice({
        configured: true,
        resourceRentalOfferingId: "rro-1",
        schedulableResourceId: "res-1",
        offeringId: "off-1",
        priceBookId: "pb-1",
        priceBookVersionId: "pbv-1",
        displayName: "Broken Currency",
        currencyCode: "??",
        unitPrice: 50,
        effectiveFromUtc: "2026-01-01T00:00:00Z",
        minDurationMinutes: null,
        maxDurationMinutes: null,
        incrementMinutes: null,
        taxCategoryId: null,
      }),
    ).toBe(false);
  });
});

describe("useClickToBookPricing", () => {
  it("calculates quotes using the exact configured multi-currency code without fabricating fallbacks", async () => {
    const props = createBaseProps();
    props.mockPricingRepo.getResourceConfiguration.mockResolvedValue({
      configured: true,
      resourceRentalOfferingId: "rro-1",
      schedulableResourceId: "res-1",
      offeringId: "off-1",
      priceBookId: "pb-1",
      priceBookVersionId: "pbv-1",
      displayName: "VIP Court",
      currencyCode: "usd",
      unitPrice: 95,
      effectiveFromUtc: "2026-01-01T00:00:00Z",
      minDurationMinutes: 60,
      maxDurationMinutes: 180,
      incrementMinutes: 30,
      taxCategoryId: null,
    });
    props.mockPricingRepo.calculateQuote.mockResolvedValue({
      id: "quote-1",
      currencyCode: "USD",
      grandTotal: 95,
    });

    const { result } = renderHook(() => useClickToBookPricing(props));
    await act(async () => {
      await result.current.fetchAuthoritativeQuote();
    });

    expect(props.commercialPricingRepository.calculateQuote).toHaveBeenCalledWith(
      expect.objectContaining({ currencyCode: "USD", offeringId: "off-1" }),
    );
    expect(result.current.quote?.currencyCode).toBe("USD");
    expect(result.current.quote?.grandTotal).toBe(95);
    expect(result.current.quoteError).toBeNull();
    expect(props.onQuoteLoaded).toHaveBeenCalledWith(95);
  });

  it("supports an explicit valid 0 price when configured=true with a valid ISO currency", async () => {
    const props = createBaseProps();
    props.mockPricingRepo.getResourceConfiguration.mockResolvedValue({
      configured: true,
      offeringId: "off-free",
      currencyCode: "EUR",
      unitPrice: 0,
      effectiveFromUtc: "2026-01-01T00:00:00Z",
    });
    props.mockPricingRepo.calculateQuote.mockResolvedValue({
      id: "quote-free",
      currencyCode: "EUR",
      grandTotal: 0,
    });

    const { result } = renderHook(() => useClickToBookPricing(props));
    await act(async () => {
      await result.current.fetchAuthoritativeQuote();
    });

    expect(result.current.quote?.grandTotal).toBe(0);
    expect(result.current.quote?.currencyCode).toBe("EUR");
    expect(result.current.quoteError).toBeNull();
  });

  it("handles configured=false honestly without calling calculateQuote or fabricating currency/zero", async () => {
    const props = createBaseProps();
    props.mockPricingRepo.getResourceConfiguration.mockResolvedValue({
      configured: false,
      resourceRentalOfferingId: null,
      schedulableResourceId: "res-1",
      offeringId: null,
      priceBookId: null,
      priceBookVersionId: null,
      displayName: null,
      currencyCode: null,
      unitPrice: null,
      effectiveFromUtc: null,
      minDurationMinutes: null,
      maxDurationMinutes: null,
      incrementMinutes: null,
      taxCategoryId: null,
    });

    const { result } = renderHook(() => useClickToBookPricing(props));
    await act(async () => {
      await result.current.fetchAuthoritativeQuote();
    });

    expect(props.commercialPricingRepository.calculateQuote).not.toHaveBeenCalled();
    expect(result.current.quote).toBeNull();
    expect(result.current.quoteError).toBe("operationsCalendar.clickToBook.pricing.notConfigured");
    expect(props.onQuoteLoaded).not.toHaveBeenCalled();
  });

  it("fails closed when configured payload or quote returns missing/invalid ISO currency", async () => {
    const props = createBaseProps();
    props.mockPricingRepo.getResourceConfiguration.mockResolvedValue({
      configured: true,
      offeringId: "off-1",
      currencyCode: "INVALID",
      unitPrice: 120,
      effectiveFromUtc: "2026-01-01T00:00:00Z",
    });

    const { result } = renderHook(() => useClickToBookPricing(props));
    await act(async () => {
      await result.current.fetchAuthoritativeQuote();
    });

    expect(props.commercialPricingRepository.calculateQuote).not.toHaveBeenCalled();
    expect(result.current.quote).toBeNull();
    expect(result.current.quoteError).toBe(
      "operationsCalendar.clickToBook.pricing.invalidCurrency",
    );
  });

  it("surfaces 403/404/500/503 errors honestly without fabricating 0 or currency", async () => {
    for (const status of [403, 404, 500, 503]) {
      const props = createBaseProps();
      props.mockPricingRepo.getResourceConfiguration.mockRejectedValue(new Error(`HTTP ${status}`));
      const { result } = renderHook(() => useClickToBookPricing(props));
      await act(async () => {
        await result.current.fetchAuthoritativeQuote();
      });
      expect(result.current.quote).toBeNull();
      expect(result.current.quoteError).toBe(`HTTP ${status}`);
      expect(props.onQuoteLoaded).not.toHaveBeenCalled();
    }
  });

  it("discards stale in-flight quote responses after reset/resource switch", async () => {
    let resolveStale!: (val: unknown) => void;
    const stalePromise = new Promise((resolve) => {
      resolveStale = resolve;
    });

    const props = createBaseProps();
    props.mockPricingRepo.getResourceConfiguration.mockReturnValueOnce(stalePromise);

    const { result } = renderHook(() => useClickToBookPricing(props));
    let pendingCall!: Promise<void>;
    act(() => {
      pendingCall = result.current.fetchAuthoritativeQuote();
    });

    act(() => {
      result.current.resetPricingState();
    });

    await act(async () => {
      resolveStale({
        configured: true,
        offeringId: "off-stale",
        currencyCode: "USD",
        unitPrice: 999,
        effectiveFromUtc: "2026-01-01T00:00:00Z",
      });
      await pendingCall;
    });

    await waitFor(() => {
      expect(props.commercialPricingRepository.calculateQuote).not.toHaveBeenCalled();
      expect(result.current.quote).toBeNull();
    });
  });
});
