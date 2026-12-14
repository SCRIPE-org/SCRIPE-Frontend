import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getVenueContainer } from "@modules/venue/di";
import { useResourceDetailViewModel, type ResourceDetailTab } from "./useResourceDetailViewModel";

vi.mock("@modules/venue/di", () => ({ getVenueContainer: vi.fn() }));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ language: "en", direction: "ltr", t: (k: string) => k }),
}));

describe("useResourceDetailViewModel parallel core & lazy tab queries", () => {
  const getByIdMock = vi.fn();
  const getAllMock = vi.fn();
  const getCurrentCalendarMock = vi.fn();
  const getResourceConfigurationMock = vi.fn();
  const getTaxCategoriesMock = vi.fn();
  const getBlocksMock = vi.fn();
  const getProfileByIdMock = vi.fn();
  const getFacilityByIdMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    getByIdMock.mockResolvedValue({
      id: "res-1",
      facilityResourceProfileId: "prof-1",
      name: "Court 1",
      isComposite: false,
      isPublished: true,
      capacity: { maxConcurrentUsage: 2, allocationMode: "SingleUnit" },
      slotPolicy: { slotDurationMinutes: 60, startIncrementMinutes: 60 },
    });
    getAllMock.mockResolvedValue({
      items: [
        { id: "res-1", name: "Court 1" },
        { id: "res-2", name: "Court 2" },
      ],
    });
    getCurrentCalendarMock.mockResolvedValue({ id: "cal-1", windows: [] });
    getResourceConfigurationMock.mockResolvedValue({ id: "price-1", unitPrice: 400 });
    getTaxCategoriesMock.mockResolvedValue([{ id: "tax-1", displayName: "VAT 14%" }]);
    getBlocksMock.mockResolvedValue([{ id: "blk-1", reason: "Maintenance" }]);
    getProfileByIdMock.mockResolvedValue({ id: "prof-1", facilityId: "fac-1", name: "Padel" });
    getFacilityByIdMock.mockResolvedValue({ id: "fac-1", name: "Main Club" });

    vi.mocked(getVenueContainer).mockReturnValue({
      schedulableResourceRepository: { getById: getByIdMock, getAll: getAllMock },
      availabilityRepository: {
        getCurrentCalendar: getCurrentCalendarMock,
        getBlocks: getBlocksMock,
      },
      commercialPricingRepository: {
        getResourceConfiguration: getResourceConfigurationMock,
        getTaxCategories: getTaxCategoriesMock,
      },
      facilityResourceProfileRepository: { getById: getProfileByIdMock },
      facilityRepository: { getById: getFacilityByIdMock },
    } as never);
  });

  it("fires core resource/calendar/pricing in parallel and skips inactive tab queries on general tab", async () => {
    let resolveResource!: (v: unknown) => void;
    getByIdMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveResource = resolve;
        }),
    );

    const { result, rerender } = renderHook(
      ({ tab }: { tab: ResourceDetailTab }) => useResourceDetailViewModel("res-1", tab),
      { initialProps: { tab: "general" as ResourceDetailTab } },
    );

    // Calendar and pricing start immediately in parallel before resource getById even resolves
    await waitFor(() => {
      expect(getByIdMock).toHaveBeenCalledTimes(1);
      expect(getCurrentCalendarMock).toHaveBeenCalledTimes(1);
      expect(getResourceConfigurationMock).toHaveBeenCalledTimes(1);
    });

    resolveResource({
      id: "res-1",
      facilityResourceProfileId: "prof-1",
      name: "Court 1",
      isComposite: false,
      isPublished: true,
    });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(getTaxCategoriesMock).not.toHaveBeenCalled();
    expect(getBlocksMock).not.toHaveBeenCalled();
    expect(getAllMock).not.toHaveBeenCalled();

    // Activate pricing once and toggle back-and-forth without duplicate fetches
    rerender({ tab: "pricing" });
    await waitFor(() => expect(result.current.taxCategories).toHaveLength(1));
    expect(getTaxCategoriesMock).toHaveBeenCalledTimes(1);

    rerender({ tab: "general" });
    rerender({ tab: "pricing" });
    await waitFor(() => expect(result.current.taxCategories).toHaveLength(1));
    expect(getTaxCategoriesMock).toHaveBeenCalledTimes(1);

    // Activate advanced tab lazily loads sibling resources
    rerender({ tab: "advanced" });
    await waitFor(() => expect(result.current.availableParentResources).toHaveLength(1));
    expect(getAllMock).toHaveBeenCalledTimes(1);
  });

  it("loads closures immediately when deep-linked onto ?tab=closures without fetching pricing or siblings", async () => {
    const { result } = renderHook(() => useResourceDetailViewModel("res-1", "closures"));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.maintenanceBlocks).toHaveLength(1);
      expect(result.current.blackoutBlocks).toHaveLength(1);
    });
    expect(getBlocksMock).toHaveBeenCalledWith("maintenance", "res-1");
    expect(getBlocksMock).toHaveBeenCalledWith("blackout", "res-1");
    expect(getTaxCategoriesMock).not.toHaveBeenCalled();
    expect(getAllMock).not.toHaveBeenCalled();
  });
});
