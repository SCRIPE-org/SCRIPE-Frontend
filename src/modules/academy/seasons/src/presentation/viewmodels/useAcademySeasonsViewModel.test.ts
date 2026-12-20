import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useAcademySeasonsViewModel } from "./useAcademySeasonsViewModel";
import type { IAcademySeasonsRepository } from "../../domain/interfaces/IAcademySeasonsRepository";
import type { AcademySeason } from "../../domain/entities/AcademySeason";

const permState = vi.hoisted(() => ({ allow: true, tenant: "first", user: "one" }));

vi.mock("@modules/academy/shared", async (original) => ({
  ...(await original<typeof import("@modules/academy/shared")>()),
  useAcademyScope: () => [permState.tenant, permState.user],
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => permState.allow,
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (k: string) => k, language: "en", direction: "ltr" }),
}));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  }),
}));
const locator = vi.hoisted(() => ({ sessionsRepository: { list: vi.fn() } }));
vi.mock("@modules/academy/di", () => ({
  useAcademyServiceLocator: () => locator,
}));

describe("useAcademySeasonsViewModel", () => {
  const mockSeasons: AcademySeason[] = [
    {
      id: "season-1",
      nameEn: "2026/2027 Main Season",
      nameAr: "الموسم الرئيسي 2026/2027",
      startDate: "2026-09-01",
      endDate: "2027-08-31",
      status: "Active",
    },
    {
      id: "season-2",
      nameEn: "2027/2028 Next Season",
      nameAr: "الموسم القادم 2027/2028",
      startDate: "2027-09-01",
      endDate: "2028-08-31",
      status: "Draft",
    },
  ];

  const mockRepo: IAcademySeasonsRepository = {
    fetchSeasons: vi.fn().mockResolvedValue(mockSeasons),
    createSeason: vi.fn(),
    updateSeason: vi.fn(),
  };

  beforeEach(() => {
    permState.allow = true;
    permState.tenant = "first";
    permState.user = "one";
    vi.clearAllMocks();
  });

  it.each(["tenant", "user", "permission"] as const)(
    "ignores a late update when %s changes",
    async (key) => {
      let resolve!: (season: AcademySeason) => void;
      const repo = {
        ...mockRepo,
        updateSeason: vi.fn(
          () =>
            new Promise<AcademySeason>((done) => {
              resolve = done;
            }),
        ),
      };
      const { result, rerender } = renderHook(() => useAcademySeasonsViewModel(repo));
      await waitFor(() => expect(result.current.state.stage).toBe("ready"));
      let pending!: Promise<boolean>;
      const first = mockSeasons[0];
      act(() => {
        result.current.openCreateDialog();
        result.current.handleSearchChange("old");
        pending = result.current.updateSeason(first.id, first);
      });
      if (key === "permission") permState.allow = false;
      else permState[key] = "changed";
      rerender();
      await act(async () => {
        resolve({ ...first, nameEn: "stale" });
        await pending;
      });
      expect(await pending).toBe(false);
      expect(result.current.state.isCreateOpen).toBe(false);
      expect(result.current.state.submitting).toBe(false);
      expect(result.current.searchValue).toBe("");
      expect(result.current.state.seasons.some((s) => s.nameEn === "stale")).toBe(false);
    },
  );
  it("retains the newest season list when reloads resolve out of order", async () => {
    let resolve!: (rows: AcademySeason[]) => void;
    const repo = {
      ...mockRepo,
      fetchSeasons: vi
        .fn()
        .mockReturnValueOnce(
          new Promise<AcademySeason[]>((done) => {
            resolve = done;
          }),
        )
        .mockResolvedValue([mockSeasons[1]]),
    };
    const { result } = renderHook(() => useAcademySeasonsViewModel(repo));
    await act(async () => {
      await result.current.reload();
    });
    await act(async () => {
      resolve([mockSeasons[0]]);
    });
    expect(result.current.state.seasons).toEqual([mockSeasons[1]]);
  });
  const related = {
    fetchPrograms: async () => [],
    fetchGroups: async () => [],
    fetchOfferings: async () => [],
    fetchEnrollments: async () => [],
  };
  it("reads every page of sessions in bounded requests", async () => {
    const sessions = Array.from({ length: 201 }, (_, i) => ({
      id: String(i),
      data: { locationNameAr: "location" },
    }));
    locator.sessionsRepository.list.mockImplementation(async ({ page, pageSize }) => ({
      items: sessions.slice((page - 1) * pageSize, page * pageSize),
      totalCount: sessions.length,
    }));
    const { result } = renderHook(() => useAcademySeasonsViewModel(mockRepo, null, related));
    await waitFor(() => expect(result.current.state.metricsLoaded).toBe(true));
    expect(locator.sessionsRepository.list.mock.calls.map(([p]) => p)).toEqual(
      [1, 2, 3].map((page) => ({ page, pageSize: 100 })),
    );
    expect(result.current.state.sessions).toHaveLength(201);
    expect(result.current.state.sessions.at(-1)).toMatchObject({
      id: "200",
      locationNameAr: "location",
    });
  });
  it("does not request the next page or publish stale metrics after a tenant change", async () => {
    let finish!: (value: unknown) => void;
    locator.sessionsRepository.list
      .mockReturnValueOnce(
        new Promise((resolve) => {
          finish = resolve;
        }),
      )
      .mockResolvedValue({ items: [{ id: "new" }], totalCount: 1 });
    const { result, rerender } = renderHook(() =>
      useAcademySeasonsViewModel(mockRepo, null, related),
    );
    permState.tenant = "second";
    rerender();
    await waitFor(() => expect(result.current.state.metricsLoaded).toBe(true));
    await act(async () => {
      finish({ items: [{ id: "old" }], totalCount: 320 });
    });
    expect(locator.sessionsRepository.list).toHaveBeenCalledTimes(2);
    expect(result.current.state.sessions.map((s) => s.id)).toEqual(["new"]);
  });

  it("loads seasons and auto-selects the active season", async () => {
    const { result } = renderHook(() => useAcademySeasonsViewModel(mockRepo));

    expect(result.current.state.stage).toBe("loading");

    await waitFor(() => {
      expect(result.current.state.stage).toBe("ready");
    });

    expect(result.current.state.seasons).toHaveLength(2);
    expect(result.current.state.selectedSeasonId).toBe("season-1");
  });

  it("skips API fetches when view permission is denied", async () => {
    permState.allow = false;
    const { result } = renderHook(() => useAcademySeasonsViewModel(mockRepo));

    await waitFor(() => {
      expect(result.current.state.stage).toBe("ready");
    });

    expect(mockRepo.fetchSeasons).not.toHaveBeenCalled();
    expect(result.current.state.seasons).toEqual([]);
  });

  it("allows switching the selected season", async () => {
    const { result } = renderHook(() => useAcademySeasonsViewModel(mockRepo));

    await waitFor(() => {
      expect(result.current.state.stage).toBe("ready");
    });

    act(() => {
      result.current.selectSeason("season-2");
    });

    expect(result.current.state.selectedSeasonId).toBe("season-2");
  });

  it("updates season successfully", async () => {
    const updatedSeason: AcademySeason = {
      ...mockSeasons[0],
      nameEn: "Renamed Season",
    };
    (mockRepo.updateSeason as ReturnType<typeof vi.fn>).mockResolvedValueOnce(updatedSeason);

    const { result } = renderHook(() => useAcademySeasonsViewModel(mockRepo));

    await waitFor(() => {
      expect(result.current.state.stage).toBe("ready");
    });

    let success = false;
    await act(async () => {
      success = await result.current.updateSeason("season-1", {
        nameEn: "Renamed Season",
        nameAr: "الموسم المعدل",
        startDate: "2026-09-01",
        endDate: "2027-08-31",
        status: "Active",
      });
    });

    expect(success).toBe(true);
    expect(result.current.state.seasons[0].nameEn).toBe("Renamed Season");
  });
});
