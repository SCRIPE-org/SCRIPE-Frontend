import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getVenueContainer } from "@modules/venue/di";
import { useResourceDetailViewModel, type ResourceDetailTab } from "./useResourceDetailViewModel";

vi.mock("@modules/venue/di", () => ({ getVenueContainer: vi.fn() }));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ language: "en", direction: "ltr", t: (k: string) => k }),
}));

describe("useResourceDetailViewModel concurrency, checklist reset, and failed-tab recovery", () => {
  const getByIdMock = vi.fn();
  const getAllMock = vi.fn();
  const getCurrentCalendarMock = vi.fn();
  const getResourceConfigurationMock = vi.fn();
  const getTaxCategoriesMock = vi.fn();
  const getBlocksMock = vi.fn();
  const createBlockMock = vi.fn();
  const getProfileByIdMock = vi.fn();
  const getFacilityByIdMock = vi.fn();
  const getChecklistMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    getByIdMock.mockImplementation((id: string) =>
      Promise.resolve({
        id,
        facilityResourceProfileId: id === "res-1" ? "prof-1" : "prof-2",
        name: id === "res-1" ? "Court 1" : "Court 2",
        isComposite: false,
        isPublished: true,
        capacity: { maxConcurrentUsage: 2, allocationMode: "SingleUnit" },
        slotPolicy: { slotDurationMinutes: 60, startIncrementMinutes: 60 },
      }),
    );
    getAllMock.mockResolvedValue({ items: [] });
    getCurrentCalendarMock.mockResolvedValue({ id: "cal-1", windows: [] });
    getResourceConfigurationMock.mockResolvedValue({ id: "price-1", unitPrice: 400 });
    getTaxCategoriesMock.mockResolvedValue([]);
    getBlocksMock.mockResolvedValue([]);
    createBlockMock.mockResolvedValue("blk-created");
    getProfileByIdMock.mockResolvedValue({ id: "prof-1", facilityId: "fac-1", name: "Padel" });
    getFacilityByIdMock.mockResolvedValue({ id: "fac-1", name: "Main Club" });
    getChecklistMock.mockResolvedValue({ canPublish: true, blockers: [] });

    vi.mocked(getVenueContainer).mockReturnValue({
      schedulableResourceRepository: {
        getById: getByIdMock,
        getAll: getAllMock,
        getPublicationChecklist: getChecklistMock,
      },
      availabilityRepository: {
        getCurrentCalendar: getCurrentCalendarMock,
        getBlocks: getBlocksMock,
        createBlock: createBlockMock,
      },
      commercialPricingRepository: {
        getResourceConfiguration: getResourceConfigurationMock,
        getTaxCategories: getTaxCategoriesMock,
      },
      facilityResourceProfileRepository: { getById: getProfileByIdMock },
      facilityRepository: { getById: getFacilityByIdMock },
    } as never);
  });

  it("ignores obsolete post-mutation loadData(true) from previous resource so new resource finishes loading cleanly", async () => {
    let resolveRes1CreateBlock!: (id: string) => void;
    createBlockMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRes1CreateBlock = resolve;
        }),
    );

    let resolveRes2GetById!: (res: unknown) => void;
    getByIdMock.mockImplementation((id: string) => {
      if (id === "res-1") {
        return Promise.resolve({
          id: "res-1",
          facilityResourceProfileId: "prof-1",
          name: "Court 1",
          isComposite: false,
          isPublished: true,
        });
      }
      return new Promise((resolve) => {
        resolveRes2GetById = resolve;
      });
    });

    const { result, rerender } = renderHook(
      ({ resourceId }: { resourceId: string }) =>
        useResourceDetailViewModel(resourceId, "closures"),
      { initialProps: { resourceId: "res-1" } },
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    const staleAddClosure = result.current.addClosure;

    // Start mutation on res-1, then switch to res-2 before mutation finishes
    let pendingMutation!: Promise<boolean>;
    act(() => {
      pendingMutation = staleAddClosure({
        kind: "maintenance",
        startLocal: "2026-10-01T08:00:00",
        endLocal: "2026-10-01T10:00:00",
        reason: "Turf Care",
      });
    });

    rerender({ resourceId: "res-2" });
    await waitFor(() => expect(typeof resolveRes2GetById).toBe("function"));

    // Resolve old res-1 mutation -> stale loadData(true) must NOT invalidate res-2 epoch or lock spinner
    await act(async () => {
      resolveRes1CreateBlock("blk-old");
      await pendingMutation;
    });

    await act(async () => {
      resolveRes2GetById({
        id: "res-2",
        facilityResourceProfileId: "prof-2",
        name: "Court 2",
        isComposite: false,
        isPublished: true,
      });
      await Promise.resolve();
    });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.resource?.id).toBe("res-2");
    expect(result.current.resource?.name).toBe("Court 2");
  });

  it("resets checklistLoading and ignores stale checklist response when resourceId switches mid-check", async () => {
    let resolveRes1Checklist!: (v: unknown) => void;
    getChecklistMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRes1Checklist = resolve;
        }),
    );

    const { result, rerender } = renderHook(
      ({ resourceId }: { resourceId: string }) =>
        useResourceDetailViewModel(resourceId, "advanced"),
      { initialProps: { resourceId: "res-1" } },
    );

    await waitFor(() => expect(result.current.loading).toBe(false));

    let checklistPromise!: Promise<unknown>;
    act(() => {
      checklistPromise = result.current.loadChecklist();
    });
    expect(result.current.checklistLoading).toBe(true);

    rerender({ resourceId: "res-2" });
    await waitFor(() => expect(result.current.checklistLoading).toBe(false));
    expect(result.current.checklist).toBeNull();

    await act(async () => {
      resolveRes1Checklist({ canPublish: false, blockers: [{ message: "Old Blocker" }] });
      await checklistPromise;
    });

    expect(result.current.checklistLoading).toBe(false);
    expect(result.current.checklist).toBeNull();
  });

  it("recovers an errored closures tab when addClosure succeeds", async () => {
    getBlocksMock
      .mockRejectedValueOnce(new Error("Transient 503"))
      .mockResolvedValue([{ id: "blk-new", reason: "Recovered Closure" }]);

    const { result, rerender } = renderHook(
      ({ tab }: { tab: ResourceDetailTab }) => useResourceDetailViewModel("res-1", tab),
      { initialProps: { tab: "closures" as ResourceDetailTab } },
    );

    await waitFor(() => expect(result.current.tabErrors.closures).toBe("Transient 503"));

    await act(async () => {
      const ok = await result.current.addClosure({
        kind: "maintenance",
        startLocal: "2026-10-01T08:00:00",
        endLocal: "2026-10-01T10:00:00",
        reason: "Recovered Closure",
      });
      expect(ok).toBe(true);
    });

    await waitFor(() => {
      expect(result.current.tabErrors.closures).toBeNull();
      expect(result.current.maintenanceBlocks[0]?.id).toBe("blk-new");
    });

    // Keeps closures cached on subsequent tab toggles after recovery
    const callsAfterRecovery = getBlocksMock.mock.calls.length;
    rerender({ tab: "general" });
    rerender({ tab: "closures" });
    await act(async () => {
      await Promise.resolve();
    });
    expect(getBlocksMock).toHaveBeenCalledTimes(callsAfterRecovery);
  });
});
