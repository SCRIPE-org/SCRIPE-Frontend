import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ACADEMY_PERMISSIONS } from "@modules/academy/shared";
import type { AcademyOperationalMetrics } from "../../domain/entities/AcademyAnalytics";
import type { IAcademyAnalyticsRepository } from "../../domain/interfaces/IAcademyAnalyticsRepository";
import { useAcademyReportsViewModel } from "./useAcademyReportsViewModel";

const mockUsePermission = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();
let mockScope: readonly [string | null, string | null] = ["tenant-a", "user-1"];

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: (perm: string) => mockUsePermission(perm),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (k: string) => k,
    language: "en",
    direction: "ltr",
  }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
  }),
}));

vi.mock("@modules/academy/di", () => ({
  useAcademyServiceLocator: () => ({}),
}));

vi.mock("@modules/academy/shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@modules/academy/shared")>();
  return {
    ...actual,
    useAcademyScope: () => mockScope,
    downloadBlobFile: vi.fn(),
  };
});

function metrics(label: string): AcademyOperationalMetrics {
  return {
    metadata: { asOfUtc: "2026-11-21T00:00:00.000Z", scopedBranchIds: [], scope: label },
  } as unknown as AcademyOperationalMetrics;
}

function repository(getOperationalMetrics: ReturnType<typeof vi.fn>) {
  return {
    getOperationalMetrics,
    getExportUrl: vi.fn(() => "/v1/academy/analytics/operational-export"),
    downloadExport: vi.fn().mockResolvedValue(new Blob(["id\n1"], { type: "text/csv" })),
  } as unknown as IAcademyAnalyticsRepository;
}

describe("useAcademyReportsViewModel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsePermission.mockReturnValue(true);
    mockScope = ["tenant-a", "user-1"];
  });

  it("does not fetch metrics when user lacks academy-overview.view permission", async () => {
    mockUsePermission.mockReturnValue(false);
    const getOperationalMetrics = vi.fn().mockResolvedValue(metrics("blocked"));
    const analyticsRepository = repository(getOperationalMetrics);
    const { result } = renderHook(() => useAcademyReportsViewModel(analyticsRepository));
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.canView).toBe(false);
    expect(getOperationalMetrics).not.toHaveBeenCalled();
  });

  it("guards loadMetrics and clears metrics when tenantId is missing", async () => {
    mockScope = [null, "user-1"];
    const getOperationalMetrics = vi.fn().mockResolvedValue(metrics("blocked"));
    const analyticsRepository = repository(getOperationalMetrics);
    const { result } = renderHook(() => useAcademyReportsViewModel(analyticsRepository));

    await act(async () => {
      await result.current.fetchMetrics({ branchId: "branch-1" });
      await result.current.handleDownloadExport("athletes");
    });

    expect(getOperationalMetrics).not.toHaveBeenCalled();
    expect(analyticsRepository.downloadExport).not.toHaveBeenCalled();
    expect(result.current.metrics).toBeNull();
  });

  it("clears Tenant A metrics on tenantId change before Tenant B loads or fails", async () => {
    let rejectTenantB!: (err: Error) => void;
    const tenantBRequest = new Promise<AcademyOperationalMetrics>((_, reject) => {
      rejectTenantB = reject;
    });
    const getOperationalMetrics = vi
      .fn()
      .mockResolvedValueOnce(metrics("tenant-a"))
      .mockReturnValueOnce(tenantBRequest);

    const analyticsRepository = repository(getOperationalMetrics);
    const { result, rerender } = renderHook(() =>
      useAcademyReportsViewModel(analyticsRepository)
    );
    await waitFor(() =>
      expect(
        (result.current.metrics?.metadata as unknown as { scope: string } | undefined)
          ?.scope
      ).toBe("tenant-a")
    );

    mockScope = ["tenant-b", "user-1"];
    rerender();

    expect(result.current.metrics).toBeNull();

    await act(async () => {
      rejectTenantB(new Error("Forbidden"));
      await Promise.resolve();
    });

    await waitFor(() => expect(result.current.error).toBe("Forbidden"));
    expect(result.current.metrics).toBeNull();
  });

  it("enforces datasetPermissions[dataset] inside handleDownloadExport", async () => {
    mockUsePermission.mockImplementation(
      (perm: string) => perm !== ACADEMY_PERMISSIONS.ACADEMY_TRIALS_VIEW
    );
    const getOperationalMetrics = vi.fn().mockResolvedValue(metrics("tenant-a"));
    const analyticsRepository = repository(getOperationalMetrics);
    const { result } = renderHook(() => useAcademyReportsViewModel(analyticsRepository));
    await waitFor(() => expect(result.current.metrics).not.toBeNull());

    await act(async () => {
      await result.current.handleDownloadExport("trials");
    });

    expect(analyticsRepository.downloadExport).not.toHaveBeenCalled();
    expect(mockToastError).toHaveBeenCalledWith("academy.reports.unauthorized.description");

    await act(async () => {
      await result.current.handleDownloadExport("athletes");
    });

    expect(analyticsRepository.downloadExport).toHaveBeenCalledTimes(1);
    expect(analyticsRepository.downloadExport).toHaveBeenCalledWith("athletes", {
      branchId: undefined,
      programId: undefined,
      seasonId: undefined,
    });
  });

  it("keeps filter edits as drafts until Apply requests the current scope", async () => {
    const getOperationalMetrics = vi.fn().mockResolvedValue(metrics("initial"));
    const analyticsRepository = repository(getOperationalMetrics);
    const { result } = renderHook(() => useAcademyReportsViewModel(analyticsRepository));
    await waitFor(() => expect(getOperationalMetrics).toHaveBeenCalledTimes(1));

    act(() => result.current.setBranchFilter("branch-final"));
    await act(async () => {
      await Promise.resolve();
    });
    expect(getOperationalMetrics).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.fetchMetrics();
    });
    expect(getOperationalMetrics).toHaveBeenLastCalledWith(
      expect.objectContaining({ branchId: "branch-final" })
    );
  });

  it("ignores a stale response that resolves after a newer report scope", async () => {
    let resolveOld!: (value: AcademyOperationalMetrics) => void;
    let resolveNew!: (value: AcademyOperationalMetrics) => void;
    const oldRequest = new Promise<AcademyOperationalMetrics>((resolve) => {
      resolveOld = resolve;
    });
    const newRequest = new Promise<AcademyOperationalMetrics>((resolve) => {
      resolveNew = resolve;
    });
    const getOperationalMetrics = vi
      .fn()
      .mockResolvedValueOnce(metrics("initial"))
      .mockReturnValueOnce(oldRequest)
      .mockReturnValueOnce(newRequest);
    const analyticsRepository = repository(getOperationalMetrics);
    const { result } = renderHook(() => useAcademyReportsViewModel(analyticsRepository));
    await waitFor(() => expect(result.current.metrics).not.toBeNull());

    let oldCompletion!: Promise<void>;
    let newCompletion!: Promise<void>;
    act(() => {
      oldCompletion = result.current.fetchMetrics({ branchId: "old" });
      newCompletion = result.current.fetchMetrics({ branchId: "new" });
    });
    await act(async () => {
      resolveNew(metrics("new"));
      await newCompletion;
    });
    await act(async () => {
      resolveOld(metrics("old"));
      await oldCompletion;
    });
    expect(result.current.metrics).not.toBeNull();
    const metadata = result.current.metrics!.metadata as unknown as { scope: string };
    expect(metadata.scope).toBe("new");
  });
});
