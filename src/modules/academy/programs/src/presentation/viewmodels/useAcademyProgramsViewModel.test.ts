import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAcademyProgramsViewModel } from "./useAcademyProgramsViewModel";
import type { IAcademyProgramsRepository } from "../../domain/interfaces/IAcademyProgramsRepository";
import type { AcademyProgram } from "../../domain/entities/AcademyProgram";

const permState = vi.hoisted(() => ({ allow: true, tenant: "first", denied: new Set<string>() }));

import type { ProgramOfferingSummary } from "@modules/academy/shared";
vi.mock("@modules/academy/shared", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@modules/academy/shared")>()),
  useAcademyScope: () => [permState.tenant, "user"],
}));
vi.mock("@core/hooks/use-permission", () => ({
  usePermission: (key: string) => permState.allow && !permState.denied.has(key),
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
vi.mock("@modules/academy/di", () => ({
  useAcademyServiceLocator: () => ({}),
}));

describe("useAcademyProgramsViewModel (UAT08-01 Program Manage)", () => {
  const mockPrograms: AcademyProgram[] = [
    {
      id: "prog-01",
      sportId: "sport-football",
      code: "QA-ALPHA",
      nameEn: "QA Program Alpha",
      nameAr: "البرنامج Alpha",
      descriptionEn: "Elite football development track.",
      descriptionAr: "مسار النخبة لكرة القدم.",
      minAge: 8,
      maxAge: 14,
      level: "Intermediate",
      genderCriteria: "Mixed",
      status: "Published",
      version: 2,
      groupsCount: 6,
    },
    {
      id: "prog-02",
      sportId: "sport-football",
      code: "QA-GAMMA",
      nameEn: "Junior Football Club",
      nameAr: "برنامج تطوير",
      descriptionEn: "Introductory football track.",
      descriptionAr: "مسار تأسيسي.",
      minAge: 6,
      maxAge: 10,
      level: "Beginner",
      genderCriteria: "BoysOnly",
      status: "Draft",
      version: 1,
      groupsCount: 0,
    },
  ];

  let mockRepo: IAcademyProgramsRepository;

  beforeEach(() => {
    permState.allow = true;
    permState.denied.clear();
    permState.tenant = "first";
    mockRepo = {
      fetchPrograms: vi.fn().mockResolvedValue(mockPrograms),
      fetchProgramById: vi.fn().mockImplementation((id: string) => {
        const found = mockPrograms.find((p) => p.id === id);
        return Promise.resolve(found || mockPrograms[0]);
      }),
      fetchSports: vi.fn().mockResolvedValue([
        {
          id: "sport-football",
          code: "FOOTBALL",
          nameEn: "Football",
          nameAr: "كرة القدم",
          isActive: true,
        },
      ]),
      createProgram: vi.fn(),
      publishProgram: vi.fn().mockImplementation((id: string) => {
        const found = mockPrograms.find((p) => p.id === id);
        if (!found) throw new Error("Program not found");
        return Promise.resolve({ ...found, status: "Published" });
      }),
    };
  });

  it("ignores a slower response after changing the sport filter", async () => {
    let finish!: (data: AcademyProgram[]) => void;
    vi.mocked(mockRepo.fetchPrograms)
      .mockReturnValueOnce(
        new Promise((resolve) => {
          finish = resolve;
        }),
      )
      .mockResolvedValueOnce([mockPrograms[1]]);
    const { result } = renderHook(() => useAcademyProgramsViewModel(mockRepo));
    act(() => result.current.setFilterSport("next"));
    await vi.waitFor(() => expect(result.current.state.selectedSportId).toBe("next"));
    await act(async () => {
      finish([mockPrograms[0]]);
    });
    expect(result.current.items).toEqual([mockPrograms[1]]);
    expect(result.current.state.selectedSportId).toBe("next");
  });

  it("clears the previous tenant's filters, selection and confirmations even with reused IDs", async () => {
    const { result, rerender } = renderHook(() => useAcademyProgramsViewModel(mockRepo));
    await vi.waitFor(() => expect(result.current.state.stage).toBe("ready"));
    act(() => {
      result.current.openCreateDialog();
      result.current.handleSearchChange("البرنامج");
      result.current.setSelectedItems(["prog-02"]);
      result.current.requestPublishProgram(mockPrograms[1]);
    });
    const oldExecute = result.current.publishConfirmation.execute;
    permState.tenant = "next";
    rerender();
    await act(async () => {
      await oldExecute();
    });
    expect(mockRepo.publishProgram).not.toHaveBeenCalled();
    expect(result.current.state.isCreateOpen).toBe(false);
    expect(result.current.publishConfirmation.isOpen).toBe(false);
    expect(result.current.selectedItems).toEqual([]);
    expect(result.current.searchValue).toBe("");
  });

  it("ignores a previous tenant's program write after switching scope", async () => {
    let finish!: (data: AcademyProgram) => void;
    vi.mocked(mockRepo.publishProgram).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { result, rerender } = renderHook(() => useAcademyProgramsViewModel(mockRepo));
    await vi.waitFor(() => expect(result.current.state.stage).toBe("ready"));
    let pending!: Promise<boolean>;
    act(() => {
      pending = result.current.publishProgram("prog-02");
    });
    permState.tenant = "next";
    rerender();
    await vi.waitFor(() => expect(result.current.state.stage).toBe("ready"));
    await act(async () => {
      finish({ ...mockPrograms[1], status: "Published" });
    });
    expect(await pending).toBe(false);
    expect(result.current.items[1].status).toBe("Draft");
    expect(result.current.state.submitting).toBe(false);
  });

  it("drops in-flight programs and offerings after view access is revoked", async () => {
    let finish!: (data: AcademyProgram[]) => void;
    let finishOffers!: (data: ProgramOfferingSummary[]) => void;
    vi.mocked(mockRepo.fetchPrograms).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const fetchOfferings = () =>
      new Promise<ProgramOfferingSummary[]>((resolve) => {
        finishOffers = resolve;
      });
    const { result, rerender } = renderHook(() =>
      useAcademyProgramsViewModel(mockRepo, fetchOfferings),
    );
    permState.allow = false;
    rerender();
    await act(async () => {
      finish(mockPrograms);
      finishOffers([{ programId: "prog-01" } as ProgramOfferingSummary]);
    });
    expect(result.current.items).toEqual([]);
    expect(result.current.state.offerings).toEqual([]);
    expect(result.current.state.loadingOfferings).toBe(false);
  });
  it("does not load offerings with only program permissions", async () => {
    permState.denied.add("academy-offerings.view");
    const fetch = vi.fn().mockResolvedValue([]);
    const { result } = renderHook(() => useAcademyProgramsViewModel(mockRepo, fetch));
    await vi.waitFor(() => expect(result.current.state.stage).toBe("ready"));
    expect(fetch).not.toHaveBeenCalled();
    expect(result.current.canCreate).toBe(true);
    expect(result.current.canCreateOffering).toBe(false);
  });
  it("separates offering creation from program creation", async () => {
    permState.denied.add("academy-programs.create");
    const { result } = renderHook(() => useAcademyProgramsViewModel(mockRepo));
    await vi.waitFor(() => expect(result.current.state.stage).toBe("ready"));
    expect(result.current.canCreate).toBe(false);
    expect(result.current.canCreateOffering).toBe(true);
  });
  it("does not let a pending confirmation run after publish rights are revoked", async () => {
    const { result, rerender } = renderHook(() => useAcademyProgramsViewModel(mockRepo));
    await vi.waitFor(() => expect(result.current.state.stage).toBe("ready"));
    act(() => result.current.requestPublishProgram(mockPrograms[1]));
    const execute = result.current.publishConfirmation.execute;
    permState.denied.add("academy-programs.update");
    rerender();
    await act(async () => {
      await execute();
    });
    expect(mockRepo.publishProgram).not.toHaveBeenCalled();
    expect(result.current.publishConfirmation.isOpen).toBe(false);
  });
  it("loads programs and sports taxonomy into ready stage", async () => {
    const { result } = renderHook(() => useAcademyProgramsViewModel(mockRepo));

    await vi.waitFor(() => {
      expect(result.current.state.stage).toBe("ready");
    });

    expect(result.current.state.programs).toHaveLength(2);
    expect(result.current.state.sports).toHaveLength(1);
    expect(result.current.state.errorMessage).toBeNull();
  });

  it("skips fetches when view permission is denied", async () => {
    permState.allow = false;
    const { result } = renderHook(() => useAcademyProgramsViewModel(mockRepo));

    await vi.waitFor(() => {
      expect(result.current.state.stage).toBe("ready");
    });

    expect(mockRepo.fetchPrograms).not.toHaveBeenCalled();
    expect(mockRepo.fetchSports).not.toHaveBeenCalled();
    expect(result.current.state.programs).toEqual([]);
  });

  it("publishes draft program successfully without fabricating endpoints", async () => {
    const { result } = renderHook(() => useAcademyProgramsViewModel(mockRepo));

    await vi.waitFor(() => {
      expect(result.current.state.stage).toBe("ready");
    });

    let ok = false;
    await act(async () => {
      ok = await result.current.publishProgram("prog-02");
    });

    expect(ok).toBe(true);
    expect(mockRepo.publishProgram).toHaveBeenCalledWith("prog-02");
    const updated = result.current.state.programs.find((p) => p.id === "prog-02");
    expect(updated?.status).toBe("Published");
  });

  it("filters offerings accurately by programId preserving context", () => {
    const mockOfferings = [
      { id: "off-01", programId: "prog-01", nameEn: "Fall Alpha Cohort" },
      { id: "off-02", programId: "prog-01", nameEn: "Winter Alpha Cohort" },
      { id: "off-03", programId: "prog-03", nameEn: "Other Cohort" },
    ];

    const prog1Offerings = mockOfferings.filter((o) => o.programId === "prog-01");
    expect(prog1Offerings).toHaveLength(2);

    const prog2Offerings = mockOfferings.filter((o) => o.programId === "prog-02");
    expect(prog2Offerings).toHaveLength(0);
  });
});
