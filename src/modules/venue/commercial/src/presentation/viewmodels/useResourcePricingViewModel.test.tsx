import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { getVenueContainer } from "@modules/venue/di";
import { useResourcePricingViewModel } from "./useResourcePricingViewModel";

vi.mock("@modules/venue/di", () => ({ getVenueContainer: vi.fn() }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  useNavigationStore.setState({
    routesLoaded: false,
    workspaceGroups: [],
    routeDescriptors: new Map(),
  });
});

const resource = { id: "resource-1", name: "Court 1", isPublished: true, isComposite: false };
const configuration = {
  offeringId: "offering-1",
  displayName: "Court rental",
  currencyCode: "EGP",
  unitPrice: 250,
  effectiveFromUtc: "2026-09-19T00:00:00Z",
  minDurationMinutes: 60,
  maxDurationMinutes: 180,
  incrementMinutes: 30,
  taxCategoryId: null,
};

function container() {
  return {
    schedulableResourceRepository: { getAll: vi.fn().mockResolvedValue({ items: [resource] }) },
    commercialPricingRepository: {
      getResourceConfiguration: vi.fn().mockResolvedValue(configuration),
      configureResourcePrice: vi.fn().mockResolvedValue(configuration),
      getTaxCategories: vi.fn().mockResolvedValue([]),
      createTaxCategory: vi.fn(),
    },
  };
}

describe("useResourcePricingViewModel", () => {
  it("loads only published non-composite resources and their server configuration", async () => {
    const value = container();
    vi.mocked(getVenueContainer).mockReturnValue(value as never);
    const { result } = renderHook(() =>
      useResourcePricingViewModel({
        messages: { fallbackError: "unavailable", validation: "invalid" },
      }),
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    await waitFor(() => expect(result.current.currencyCode).toBe("EGP"));
    expect(result.current.resources).toEqual([resource]);
    expect(value.commercialPricingRepository.getResourceConfiguration).toHaveBeenCalledWith(
      "resource-1",
    );
    expect(result.current.currencyCode).toBe("EGP");
  });

  it("creates a tenant tax category and selects it for subsequent rate configuration", async () => {
    const value = container();
    value.commercialPricingRepository.createTaxCategory.mockResolvedValue({
      id: "tax-1",
      name: "VAT",
      code: "VAT14",
      ratePercentage: 0.14,
      isInclusive: false,
      status: "Active",
    });
    vi.mocked(getVenueContainer).mockReturnValue(value as never);
    const { result } = renderHook(() =>
      useResourcePricingViewModel({
        messages: { fallbackError: "unavailable", validation: "invalid" },
      }),
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => {
      result.current.setNewTaxName("VAT");
      result.current.setNewTaxCode("vat14");
      result.current.setNewTaxRate("14");
    });

    await act(async () => {
      await result.current.createTax();
    });

    expect(value.commercialPricingRepository.createTaxCategory).toHaveBeenCalledWith({
      name: "VAT",
      code: "VAT14",
      ratePercentage: 0.14,
      isInclusive: false,
    });
    expect(result.current.taxCategoryId).toBe("tax-1");
  });

  it("submits explicit currency, effective time, and rate configuration through the repository", async () => {
    const value = container();
    vi.mocked(getVenueContainer).mockReturnValue(value as never);
    const { result } = renderHook(() =>
      useResourcePricingViewModel({
        messages: { fallbackError: "unavailable", validation: "invalid" },
      }),
    );
    await waitFor(() => expect(result.current.currencyCode).toBe("EGP"));

    await act(async () => {
      await result.current.save();
    });

    expect(value.commercialPricingRepository.configureResourcePrice).toHaveBeenCalledWith(
      expect.objectContaining({
        schedulableResourceId: "resource-1",
        currencyCode: "EGP",
        unitPrice: 250,
        effectiveFromUtc: "2026-09-19T00:00:00.000Z",
      }),
    );
  });

  it("reuses the configuration key after an ambiguous pricing response", async () => {
    const value = container();
    value.commercialPricingRepository.configureResourcePrice
      .mockRejectedValueOnce(new Error("pricing response was lost after commit"))
      .mockResolvedValueOnce(configuration);
    vi.mocked(getVenueContainer).mockReturnValue(value as never);
    const { result } = renderHook(() =>
      useResourcePricingViewModel({
        messages: { fallbackError: "unavailable", validation: "invalid" },
      }),
    );
    await waitFor(() => expect(result.current.currencyCode).toBe("EGP"));

    await act(async () => result.current.save());
    expect(result.current.error).toBe("pricing response was lost after commit");
    await act(async () => result.current.save());

    const calls = value.commercialPricingRepository.configureResourcePrice.mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[1][0].idempotencyKey).toBe(calls[0][0].idempotencyKey);
    expect(result.current.success).toBe(true);
  });

  it("renews the intent when the payload changes or a prior save succeeds", async () => {
    const value = container();
    value.commercialPricingRepository.configureResourcePrice
      .mockRejectedValueOnce(new Error("network unavailable"))
      .mockResolvedValue(configuration)
      .mockResolvedValue(configuration);
    vi.mocked(getVenueContainer).mockReturnValue(value as never);
    const randomUUID = vi
      .fn()
      .mockReturnValueOnce("first-intent")
      .mockReturnValueOnce("edited-intent")
      .mockReturnValueOnce("next-intent");
    vi.stubGlobal("crypto", { randomUUID } as unknown as Crypto);
    const { result } = renderHook(() =>
      useResourcePricingViewModel({
        messages: { fallbackError: "unavailable", validation: "invalid" },
      }),
    );
    await waitFor(() => expect(result.current.currencyCode).toBe("EGP"));

    await act(async () => result.current.save());
    act(() => result.current.setUnitPrice("275"));
    await act(async () => result.current.save());
    await act(async () => result.current.save());

    const calls = value.commercialPricingRepository.configureResourcePrice.mock.calls;
    expect(calls.map(([input]) => input.idempotencyKey)).toEqual([
      "first-intent",
      "edited-intent",
      "next-intent",
    ]);
    expect(randomUUID).toHaveBeenCalledTimes(3);
  });

  it("skips Venue schedulableResourceRepository.getAll when Venue.Enabled is disabled in navigation (NEW-01)", async () => {
    const value = container();
    vi.mocked(getVenueContainer).mockReturnValue(value as never);
    useNavigationStore.setState({
      routesLoaded: true,
      workspaceGroups: [],
      routeDescriptors: new Map([
        [
          "/venue/resources",
          {
            route: "/venue/resources",
            accessState: "feature_disabled",
            workspaceKey: "venue",
            requiredFeature: "Venue.Enabled",
            requiresTenantContext: true,
          },
        ],
      ]),
    });

    const { result } = renderHook(() =>
      useResourcePricingViewModel({
        messages: { fallbackError: "unavailable", validation: "invalid" },
      }),
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.venueEnabled).toBe(false);
    expect(value.schedulableResourceRepository.getAll).not.toHaveBeenCalled();
    expect(value.commercialPricingRepository.getTaxCategories).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBeNull();
  });

  it("clears form state cleanly with no error banner when server returns configured=false", async () => {
    const value = container();
    value.commercialPricingRepository.getResourceConfiguration.mockResolvedValue({
      configured: false,
      resourceRentalOfferingId: null,
      schedulableResourceId: "resource-1",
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
    vi.mocked(getVenueContainer).mockReturnValue(value as never);

    const { result } = renderHook(() =>
      useResourcePricingViewModel({
        messages: { fallbackError: "unavailable", validation: "invalid" },
      }),
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    await waitFor(() => expect(result.current.configurationLoading).toBe(false));
    expect(result.current.configuration).toBeNull();
    expect(result.current.currencyCode).toBe("");
    expect(result.current.unitPrice).toBe("");
    expect(result.current.error).toBeNull();
  });

  it("surfaces 404/403/500/503 errors honestly instead of swallowing 404 as unconfigured", async () => {
    const value = container();
    const err = Object.assign(new Error("Resource not found"), { details: { statusCode: 404 } });
    value.commercialPricingRepository.getResourceConfiguration.mockRejectedValue(err);
    vi.mocked(getVenueContainer).mockReturnValue(value as never);

    const { result } = renderHook(() =>
      useResourcePricingViewModel({
        messages: { fallbackError: "unavailable", validation: "invalid" },
      }),
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    await waitFor(() => expect(result.current.configurationLoading).toBe(false));
    expect(result.current.configuration).toBeNull();
    expect(result.current.error).toBe("Resource not found");
  });
});
