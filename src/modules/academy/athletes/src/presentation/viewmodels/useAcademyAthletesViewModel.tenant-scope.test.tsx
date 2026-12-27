import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AcademyAthlete } from "../../domain/entities/AcademyAthlete";
import type { IAcademyAthletesRepository } from "../../domain/interfaces/IAcademyAthletesRepository";
import { useAcademyAthletesViewModel } from "./useAcademyAthletesViewModel";

const scopeState = vi.hoisted(() => ({
  impersonatedTenantId: null as string | null,
  user: { id: "user-1", tenantId: "tenant-direct-1" } as {
    id: string;
    tenantId?: string | null;
  } | null,
}));

vi.mock("@core/providers/tenant-context-provider", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@core/providers/tenant-context-provider")>();
  return {
    ...actual,
    useCurrentTenantId: () => scopeState.impersonatedTenantId,
  };
});

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: <T,>(selector: (state: { user: typeof scopeState.user }) => T) =>
    selector({ user: scopeState.user }),
}));

vi.mock("@core/providers/i18n-provider", () => {
  const i18n = {
    language: "en" as const,
    direction: "ltr" as const,
    t: (key: string) => key,
  };
  return { useI18n: () => i18n };
});

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
}));

vi.mock("@core/hooks/use-enhanced-toast", () => {
  const toast = {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  };
  return { useEnhancedToast: () => toast };
});

vi.mock("@modules/academy/di", () => ({
  useAcademyServiceLocator: () => ({
    athletesRepository: undefined,
  }),
}));

function makeAthlete(overrides: Partial<AcademyAthlete>): AcademyAthlete {
  return {
    id: "ath-1",
    contactId: "contact-1",
    athleteProfileId: "profile-1",
    membershipNumber: "ATH-00001",
    firstNameEn: "Tariq",
    lastNameEn: "Hassan",
    firstNameAr: "طارق",
    lastNameAr: "حسن",
    dateOfBirth: "2014-05-10",
    gender: "Male",
    isMinor: true,
    medicalClearanceSigned: true,
    guardianConsentSigned: true,
    status: "Active",
    intakeDate: "2026-11-01",
    participations: [],
    ...overrides,
  };
}

function buildRepository(): IAcademyAthletesRepository {
  return {
    getAthletes: vi.fn(),
    getAthleteById: vi.fn(),
    getSports: vi.fn().mockResolvedValue([
      {
        id: "sport-1",
        code: "FOOTBALL",
        nameEn: "Football",
        nameAr: "كرة القدم",
        isActive: true,
      },
    ]),
    searchGuardians: vi.fn().mockResolvedValue([]),
    registerChild: vi.fn(),
    registerAdult: vi.fn(),
    linkSibling: vi.fn(),
    addSportParticipation: vi.fn(),
    getAthleteQr: vi.fn(),
    rotateAthleteQr: vi.fn(),
    getAthleteCard: vi.fn(),
  };
}

describe("useAcademyAthletesViewModel tenant isolation", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("resolves tenantId from user.tenantId for direct tenant users when useCurrentTenantId is null and loads data cleanly", async () => {
    scopeState.impersonatedTenantId = null;
    scopeState.user = { id: "user-1", tenantId: "tenant-direct-1" };

    const repo = buildRepository();
    vi.mocked(repo.getAthletes).mockResolvedValue([makeAthlete({ id: "ath-direct-1" })]);

    const { result } = renderHook(() => useAcademyAthletesViewModel(repo));

    await waitFor(() => {
      expect(result.current.athletes).toHaveLength(1);
    });

    expect(result.current.tenantId).toBe("tenant-direct-1");
    expect(result.current.athletes[0].id).toBe("ath-direct-1");
    expect(repo.getAthletes).toHaveBeenCalledTimes(1);
  });

  it("clears stale Tenant A athletes immediately when tenant switches to Tenant B and Tenant B fails with 403", async () => {
    scopeState.impersonatedTenantId = "tenant-a";
    scopeState.user = { id: "user-1", tenantId: null };

    const repo = buildRepository();
    vi.mocked(repo.getAthletes)
      .mockResolvedValueOnce([
        makeAthlete({
          id: "ath-tenant-a",
          membershipNumber: "ATH-00099",
          firstNameEn: "Tenant A Athlete",
          lastNameEn: "Alpha",
        }),
      ])
      .mockRejectedValueOnce(new Error("403 Forbidden"));

    const { result, rerender } = renderHook(() => useAcademyAthletesViewModel(repo));

    await waitFor(() => {
      expect(result.current.athletes).toHaveLength(1);
    });
    expect(result.current.athletes[0].id).toBe("ath-tenant-a");

    await act(async () => {
      scopeState.impersonatedTenantId = "tenant-b";
      rerender();
    });

    await waitFor(() => {
      expect(result.current.error).toBe("403 Forbidden");
    });

    expect(result.current.tenantId).toBe("tenant-b");
    expect(result.current.athletes).toEqual([]);
  });
});
