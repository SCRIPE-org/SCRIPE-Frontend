import { act, renderHook, waitFor } from "@testing-library/react";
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
        createBlock: vi.fn().mockResolvedValue("blk-new"),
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
    await waitFor(() => expect(result.current.facility?.id).toBe("fac-1"));
    // Wait two microtask ticks post-profile hydration to ensure profileId changes never double-fire loadData()
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(getByIdMock).toHaveBeenCalledTimes(1);
    expect(getCurrentCalendarMock).toHaveBeenCalledTimes(1);
    expect(getResourceConfigurationMock).toHaveBeenCalledTimes(1);
    expect(getProfileByIdMock).toHaveBeenCalledTimes(1);
    expect(getFacilityByIdMock).toHaveBeenCalledTimes(1);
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

  it("tracks loading/errors without poisoning tab cache on transient failures and allows retry", async () => {
    getBlocksMock
      .mockRejectedValueOnce(new Error("Gateway timeout"))
      .mockResolvedValue([{ id: "blk-recovered", reason: "Resurfaced" }]);

    const { result, rerender } = renderHook(
      ({ tab }: { tab: ResourceDetailTab }) => useResourceDetailViewModel("res-1", tab),
      { initialProps: { tab: "closures" as ResourceDetailTab } },
    );

    await waitFor(() => expect(result.current.tabErrors.closures).toBe("Gateway timeout"));
    expect(result.current.tabLoading.closures).toBe(false);
    expect(result.current.maintenanceBlocks).toEqual([]);

    // Re-entering or calling retryTab retries because failures are not marked loaded
    await act(async () => {
      await result.current.retryTab("closures");
    });

    await waitFor(() => {
      expect(result.current.tabErrors.closures).toBeNull();
      expect(result.current.tabLoading.closures).toBe(false);
      expect(result.current.maintenanceBlocks).toHaveLength(1);
    });

    // Toggling away and back still uses the now-succeeded cache cleanly
    rerender({ tab: "general" });
    rerender({ tab: "closures" });
    await act(async () => {
      await Promise.resolve();
    });
    expect(getBlocksMock).toHaveBeenCalledTimes(4); // 2 failed calls + 2 recovered calls
  });

  it("drops stale async responses from previous resourceId after navigation", async () => {
    let resolveRes1!: (v: unknown) => void;
    let resolveBlocks1!: (v: unknown) => void;

    getByIdMock.mockImplementation((id: string) => {
      if (id === "res-1") {
        return new Promise((resolve) => {
          resolveRes1 = resolve;
        });
      }
      return Promise.resolve({
        id: "res-2",
        facilityResourceProfileId: "prof-2",
        name: "Court 2",
        isComposite: false,
        isPublished: true,
      });
    });

    getBlocksMock.mockImplementation((_kind: string, id: string) => {
      if (id === "res-1") {
        return new Promise((resolve) => {
          resolveBlocks1 = resolve;
        });
      }
      return Promise.resolve([{ id: "blk-res2", reason: "Court 2 Maintenance" }]);
    });

    const { result, rerender } = renderHook(
      ({ resourceId }: { resourceId: string }) =>
        useResourceDetailViewModel(resourceId, "closures"),
      { initialProps: { resourceId: "res-1" } },
    );

    await waitFor(() => expect(getBlocksMock).toHaveBeenCalledWith("blackout", "res-1"));

    // Navigate to res-2 before res-1 settles
    rerender({ resourceId: "res-2" });
    await waitFor(() => {
      expect(result.current.resource?.id).toBe("res-2");
      expect(result.current.maintenanceBlocks[0]?.id).toBe("blk-res2");
    });

    // Late res-1 settlements must NOT overwrite res-2 state
    await act(async () => {
      resolveRes1({
        id: "res-1",
        facilityResourceProfileId: "prof-1",
        name: "Stale Court 1",
        isComposite: false,
        isPublished: false,
      });
      resolveBlocks1([{ id: "blk-stale-1", reason: "Stale Block" }]);
      await Promise.resolve();
    });

    expect(result.current.resource?.id).toBe("res-2");
    expect(result.current.resource?.name).toBe("Court 2");
    expect(result.current.maintenanceBlocks).toEqual([
      { id: "blk-res2", reason: "Court 2 Maintenance" },
    ]);
  });

  it("refreshes in-flight lazy tabs after mutations so slow pre-write reads never overwrite post-write state", async () => {
    let resolveInitialMaint!: (v: unknown) => void;
    let resolveInitialBlack!: (v: unknown) => void;
    let callIdx = 0;

    getBlocksMock.mockImplementation((kind: string) => {
      callIdx += 1;
      if (callIdx <= 2) {
        return new Promise((resolve) => {
          if (kind === "maintenance") resolveInitialMaint = resolve;
          else resolveInitialBlack = resolve;
        });
      }
      return Promise.resolve([
        {
          id: `blk-fresh-${kind}`,
          reason: "Post-Mutation Block",
        },
      ]);
    });

    const { result } = renderHook(() => useResourceDetailViewModel("res-1", "closures"));
    await waitFor(() => expect(getBlocksMock).toHaveBeenCalledTimes(2));

    // Perform mutation while initial closures fetch is still pending (not yet in loadedKeyRef.tabs)
    await act(async () => {
      await result.current.addClosure({
        kind: "maintenance",
        startLocal: "2026-10-01T08:00:00",
        endLocal: "2026-10-01T10:00:00",
        reason: "Turf Fix",
      });
    });

    await waitFor(() =>
      expect(result.current.maintenanceBlocks[0]?.id).toBe("blk-fresh-maintenance"),
    );

    // Settle initial pre-write request late — it must NOT clobber post-mutation rows
    await act(async () => {
      resolveInitialMaint([{ id: "blk-stale-prewrite", reason: "Stale Pre-Write" }]);
      resolveInitialBlack([]);
      await Promise.resolve();
    });

    expect(result.current.maintenanceBlocks).toEqual([
      { id: "blk-fresh-maintenance", reason: "Post-Mutation Block" },
    ]);
  });

  it("does not bleed previous resource profileId into advanced sibling fetch on resourceId switch", async () => {
    getByIdMock.mockImplementation((id: string) =>
      Promise.resolve({
        id,
        facilityResourceProfileId: id === "res-1" ? "prof-1" : "prof-2",
        name: id === "res-1" ? "Court 1" : "Court 2",
        isComposite: false,
        isPublished: true,
      }),
    );

    const { result, rerender } = renderHook(
      ({ resourceId }: { resourceId: string }) =>
        useResourceDetailViewModel(resourceId, "advanced"),
      { initialProps: { resourceId: "res-1" } },
    );

    await waitFor(() =>
      expect(getAllMock).toHaveBeenCalledWith({
        facilityResourceProfileIds: ["prof-1"],
        page: 1,
        pageSize: 100,
      }),
    );

    getAllMock.mockClear();
    rerender({ resourceId: "res-2" });

    await waitFor(() => expect(result.current.resource?.id).toBe("res-2"));
    await waitFor(() =>
      expect(getAllMock).toHaveBeenCalledWith({
        facilityResourceProfileIds: ["prof-2"],
        page: 1,
        pageSize: 100,
      }),
    );
    expect(getAllMock).not.toHaveBeenCalledWith(
      expect.objectContaining({ facilityResourceProfileIds: ["prof-1"] }),
    );
  });
});
