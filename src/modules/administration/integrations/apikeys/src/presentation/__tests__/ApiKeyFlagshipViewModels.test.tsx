import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";
import { inferScopePreset, resolveScopeCodesForPreset } from "../viewmodels/apiKeyScopePresets";

const { listRepo, detailRepo, scope, toast, restrictSet, permissionFlags } = vi.hoisted(() => ({
  listRepo: {
    getAll: vi.fn(),
    create: vi.fn(),
    revoke: vi.fn(),
    getDashboardSummary: vi.fn(),
    getOwnerOptions: vi.fn(),
  },
  detailRepo: {
    getById: vi.fn(),
    update: vi.fn(),
    rotate: vi.fn(),
    getStats: vi.fn(),
    getChartData: vi.fn(),
    getActivity: vi.fn(),
    getInsights: vi.fn(),
    deletePermanently: vi.fn(),
  },
  scope: { tenantScope: "scope-a", tenantSegment: "tenant-a", epoch: 1, isScopeReady: true },
  toast: { success: vi.fn(), error: vi.fn() },
  restrictSet: new Set<string>(),
  permissionFlags: { allowed: true },
}));

vi.mock("@modules/integrations/di", () => ({
  integrationsContainer: {
    apiKeyRepository: listRepo,
    apiKeyDetailRepository: detailRepo,
  },
}));
vi.mock("@core/cache", () => ({
  useModuleQueryScope: () => scope,
  isContextEpochStale: (epoch: number) => epoch !== scope.epoch,
}));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => toast,
}));
vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => permissionFlags.allowed,
}));
vi.mock("@core/hooks/use-permission-catalog", () => ({
  usePermissionCatalog: () => ({
    data: [{ code: "reports.view" }, { code: "events.read" }, { code: "webhooks.view" }],
    isPending: false,
    isFetching: false,
    isPaused: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));
vi.mock("@core/hooks/use-restricted-fields", () => ({
  useIsFieldRestricted: () => (field: string) => restrictSet.has(field),
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, language: "en", direction: "ltr" }),
}));

import {
  apiKeyDashboardKeys,
  useApiKeyDashboardSummary,
} from "../viewmodels/useApiKeyDashboardSummary";
import { apiKeyInsightsKeys, useApiKeyInsights } from "../viewmodels/useApiKeyInsights";
import { useApiKeyEditViewModel } from "../viewmodels/useApiKeyEditViewModel";
import { apiKeyOwnerOptionsKeys, useApiKeyOwnerOptions } from "../viewmodels/useApiKeyOwnerOptions";

function createWrapper(
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

function makeDetail(overrides: Partial<ConstructorParameters<typeof ApiKeyDetail>[0]> = {}) {
  return new ApiKeyDetail({
    id: "enc-key-1",
    name: "Production Sync",
    description: "Main backend key",
    prefix: "7f2a9c4e",
    scopes: "reports.view,events.read",
    createdAt: "2026-12-01T00:00:00Z",
    expiresAt: "2027-03-01T00:00:00Z",
    revokedAt: null,
    isActive: true,
    rateLimitPerMinute: 300,
    monthlyQuota: 100_000,
    alertThresholdPercent: 80,
    ipWhitelist: "203.0.113.0/24",
    lastUsedAt: "2026-12-30T10:00:00Z",
    lastUsedFromIp: "203.0.113.10",
    environment: "Production",
    ...overrides,
  });
}

describe("apiKeyScopePresets", () => {
  const catalog = [
    "reports.view",
    "events.read",
    "crm.create",
    "crm.update",
    "apikeys.revoke",
    "webhooks.view",
    "webhooks.manage",
  ];

  it("derives presets strictly from the live catalog and excludes privileged verbs", () => {
    expect(resolveScopeCodesForPreset("read_only", catalog)).toEqual([
      "reports.view",
      "events.read",
      "webhooks.view",
    ]);
    expect(resolveScopeCodesForPreset("standard", catalog)).toEqual([
      "reports.view",
      "events.read",
      "crm.create",
      "crm.update",
      "webhooks.view",
    ]);
    expect(resolveScopeCodesForPreset("integrations", catalog)).toEqual([
      "events.read",
      "webhooks.view",
    ]);
    expect(resolveScopeCodesForPreset("custom", catalog, ["crm.create"])).toEqual(["crm.create"]);
  });

  it("infers matching presets and falls back to custom on individual toggles", () => {
    expect(inferScopePreset(["reports.view", "events.read", "webhooks.view"], catalog)).toBe(
      "read_only",
    );
    expect(inferScopePreset(["events.read", "webhooks.view"], catalog)).toBe("integrations");
    expect(inferScopePreset(["reports.view"], catalog)).toBe("custom");
  });
});

describe("useApiKeyDashboardSummary", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    restrictSet.clear();
    Object.assign(scope, {
      tenantScope: "scope-a",
      tenantSegment: "tenant-a",
      epoch: 1,
      isScopeReady: true,
    });
    listRepo.getDashboardSummary.mockResolvedValue({
      days: 30,
      totalKeys: 12,
      activeKeys: 9,
      activeSharePct: 75,
      nearLimitCount: 1,
      expiredKeys: 1,
      revokedKeys: 2,
      totalRequestsPeriod: 4800,
      previousPeriodRequests: 3200,
      deltaPct: 50,
      dailyTrend: [],
      topKeys: [],
      perKeyUsage: [
        {
          keyId: "enc-key-1",
          requestsInPeriod: 2400,
          currentCycleHits: 850,
          monthlyQuota: 1000,
          quotaUsedPercent: 85,
          alertThresholdPercent: 80,
          isNearLimit: true,
        },
      ],
      nearLimitKeyIds: ["enc-key-1"],
    });
  });

  it("indexes perKeyUsage and nearLimitKeyIds and purges only the active scope on access loss", async () => {
    const { client, wrapper } = createWrapper();
    const siblingKey = apiKeyDashboardKeys.scoped("scope-b", 30, "Production");
    client.setQueryData(siblingKey, { totalKeys: 99 });

    const { result, rerender } = renderHook(
      (canView: boolean) => useApiKeyDashboardSummary(30, "Production", canView),
      { wrapper, initialProps: true },
    );

    await waitFor(() => expect(result.current.summary?.totalKeys).toBe(12));
    expect(listRepo.getDashboardSummary).toHaveBeenCalledWith({
      days: 30,
      environment: "Production",
    });
    expect(result.current.usageByKeyId.get("enc-key-1")?.quotaUsedPercent).toBe(85);
    expect(result.current.nearLimitKeyIds.has("enc-key-1")).toBe(true);

    rerender(false);
    expect(result.current.summary).toBeNull();
    expect(
      client.getQueryData(apiKeyDashboardKeys.scoped("scope-a", 30, "Production")),
    ).toBeUndefined();
    expect(client.getQueryData(siblingKey)).toEqual({ totalKeys: 99 });
  });

  it.each([404, 501])("degrades gracefully when backend returns HTTP %i", async (status) => {
    listRepo.getDashboardSummary.mockRejectedValueOnce({ status, message: "not ready" });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useApiKeyDashboardSummary(30, undefined, true), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isUnavailable).toBe(true));
    expect(result.current.summary).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("evicts active-scope summary cache on HTTP 403 while preserving sibling scopes", async () => {
    const { client, wrapper } = createWrapper();
    const ownKey = apiKeyDashboardKeys.scoped("scope-a", 30, "Production");
    const siblingKey = apiKeyDashboardKeys.scoped("scope-b", 30, "Production");
    client.setQueryData(siblingKey, { totalKeys: 77 });
    listRepo.getDashboardSummary.mockRejectedValueOnce({ status: 403, message: "forbidden" });

    const { result } = renderHook(() => useApiKeyDashboardSummary(30, "Production", true), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isDenied).toBe(true));
    expect(result.current.summary).toBeNull();
    expect(client.getQueryData(ownKey)).toBeUndefined();
    expect(client.getQueryData(siblingKey)).toEqual({ totalKeys: 77 });
  });
});

describe("useApiKeyInsights", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    restrictSet.clear();
    Object.assign(scope, {
      tenantScope: "scope-a",
      tenantSegment: "tenant-a",
      epoch: 1,
      isScopeReady: true,
    });
    detailRepo.getInsights.mockResolvedValue({
      keyId: "enc-key-1",
      days: 30,
      totalRequests: 1200,
      previousPeriodRequests: 1000,
      deltaPct: 20,
      successRatePct: 99,
      errorRatePct: 1,
      blockedHits: 2,
      avgLatencyMs: 45,
      monthlyQuota: 10_000,
      currentMonthHits: 1200,
      quotaUsedPercent: 12,
      quotaResetDay: 1,
      cycleStartUtc: "2026-12-01T00:00:00Z",
      cycleEndUtc: "2027-01-01T00:00:00Z",
      dailyVolume: [],
      recentActivity: [
        {
          id: "act-1",
          endpoint: "/api/v1/events",
          method: "GET",
          statusCode: 200,
          responseTimeMs: 32,
          ipAddress: "203.0.113.5",
          requestedAt: "2026-12-31T00:00:00Z",
        },
      ],
      auditTimeline: [],
      owner: {
        userId: "enc-owner",
        displayName: "Seif Moustafa",
        email: "seif@example.com",
        initials: "SM",
      },
      creator: {
        userId: "enc-creator",
        displayName: "Admin",
        email: "admin@example.com",
        initials: "AD",
      },
      securityPosture: {
        score: 80,
        maxScore: 100,
        grade: "strong",
        checks: [],
        recommendations: [],
      },
    });
  });

  it("masks FLS-restricted owner email and activity IP address client-side", async () => {
    restrictSet.add("ownerEmail");
    restrictSet.add("ipAddress");
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useApiKeyInsights("enc-key-1", 30, true), { wrapper });

    await waitFor(() => expect(result.current.insights?.keyId).toBe("enc-key-1"));
    expect(result.current.insights?.owner?.email).toBeNull();
    expect(result.current.insights?.creator?.email).toBeNull();
    expect(result.current.insights?.recentActivity[0].ipAddress).toBeNull();
  });

  it("fails closed and purges only active scope on HTTP 403", async () => {
    const { client, wrapper } = createWrapper();
    const sibling = apiKeyInsightsKeys.scoped("enc-key-1", 30, "scope-b");
    client.setQueryData(sibling, { keyId: "enc-key-1" });
    detailRepo.getInsights.mockRejectedValueOnce({ status: 403, message: "denied" });

    const { result } = renderHook(() => useApiKeyInsights("enc-key-1", 30, true), { wrapper });
    await waitFor(() => expect(result.current.isDenied).toBe(true));
    expect(result.current.insights).toBeNull();
    expect(
      client.getQueryData(apiKeyInsightsKeys.scoped("enc-key-1", 30, "scope-a")),
    ).toBeUndefined();
    expect(client.getQueryData(sibling)).toEqual({ keyId: "enc-key-1" });
  });
});

describe("useApiKeyEditViewModel", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    restrictSet.clear();
    Object.assign(scope, {
      tenantScope: "scope-a",
      tenantSegment: "tenant-a",
      epoch: 1,
      isScopeReady: true,
    });
    detailRepo.getById.mockResolvedValue(makeDetail());
    detailRepo.getStats.mockResolvedValue({
      totalHits: 10,
      lastUsedAt: null,
      lastUsedFromIp: null,
    });
    detailRepo.getChartData.mockResolvedValue([]);
    detailRepo.getActivity.mockResolvedValue({ items: [], totalCount: 0 });
    detailRepo.getInsights.mockResolvedValue({
      keyId: "enc-key-1",
      days: 7,
      totalRequests: 10,
      previousPeriodRequests: 5,
      deltaPct: 100,
      successRatePct: 100,
      errorRatePct: 0,
      blockedHits: 0,
      avgLatencyMs: 20,
      monthlyQuota: 100_000,
      currentMonthHits: 10,
      quotaUsedPercent: 0.01,
      quotaResetDay: 1,
      cycleStartUtc: null,
      cycleEndUtc: null,
      dailyVolume: [],
      recentActivity: [],
      auditTimeline: [],
      owner: { userId: "enc-owner", displayName: "Seif", email: null, initials: "SE" },
      creator: null,
      securityPosture: {
        score: 100,
        maxScore: 100,
        grade: "strong",
        checks: [],
        recommendations: [],
      },
    });
    detailRepo.update.mockResolvedValue(undefined);
  });

  it("tracks dirty flagship edits, rejects bad CORS origins, keeps environment immutable, and saves only changed fields", async () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useApiKeyEditViewModel("enc-key-1"), { wrapper });
    await waitFor(() => expect(result.current.draft?.name).toBe("Production Sync"));

    expect(result.current.environment).toBe("Production");
    expect(result.current.isDirty).toBe(false);
    expect(result.current.ownerOptions).toHaveLength(1);

    act(() => {
      result.current.selectUseCase("analytics");
      result.current.applyRateLimitProfile("high_volume");
      result.current.updateField("allowedOrigins", "http://insecure.club.com");
    });
    expect(result.current.isDirty).toBe(true);
    expect(result.current.validation.originErrors).toHaveLength(1);
    expect(await result.current.save()).toBe(false);
    expect(detailRepo.update).not.toHaveBeenCalled();

    act(() => {
      result.current.updateField("allowedOrigins", "https://bi.club.com");
      result.current.updateField("notifyOnUnusualActivity", true);
    });
    expect(result.current.validation.hasValidationErrors).toBe(false);

    let saved = false;
    await act(async () => {
      saved = await result.current.save();
    });
    expect(saved).toBe(true);
    expect(detailRepo.update).toHaveBeenCalledTimes(1);
    const [, sentPatch] = detailRepo.update.mock.calls[0];
    expect(sentPatch).toEqual({
      useCase: "analytics",
      iconKey: "bar-chart-3",
      iconColor: "amber",
      rateLimitPerMinute: 1000,
      allowedOrigins: "https://bi.club.com",
      notifyOnUnusualActivity: true,
    });
    expect(sentPatch).not.toHaveProperty("environment");
  });

  it("blocks smuggling immutable environment through detailVm.update()", async () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useApiKeyEditViewModel("enc-key-1"), { wrapper });
    await waitFor(() => expect(result.current.detail).toBeDefined());

    const allowed = await result.current.detailVm.update({
      name: "Tampered",
      environment: "Development",
    } as never);
    expect(allowed).toBe(false);
    expect(detailRepo.update).not.toHaveBeenCalled();
  });

  it("sends empty strings when clearing ipWhitelist/allowedOrigins, rejects clearing baseline limits or bad bounds, and invalidates insights cache", async () => {
    detailRepo.getById.mockResolvedValueOnce(
      makeDetail({ allowedOrigins: "https://app.club.com" }),
    );
    const { client, wrapper } = createWrapper();
    const ownInsightsKey = apiKeyInsightsKeys.scoped("enc-key-1", 7, "scope-a");
    const otherInsightsKey = apiKeyInsightsKeys.scoped("enc-key-1", 7, "scope-b");
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useApiKeyEditViewModel("enc-key-1"), { wrapper });
    await waitFor(() => expect(result.current.draft?.allowedOrigins).toBe("https://app.club.com"));
    client.setQueryData(otherInsightsKey, { keyId: "enc-key-1" });

    // Reject blanking an already-set baseline limit, zero limits, and out-of-range numeric bounds.
    act(() => {
      result.current.applyRateLimitProfile("platform_default");
      result.current.updateField("monthlyQuota", "0");
      result.current.updateField("alertThresholdPercent", "101");
    });
    expect(result.current.canClearRateLimit).toBe(false);
    expect(result.current.draft?.rateLimitPerMinute).toBe("300");
    expect(result.current.validation.monthlyQuotaInvalid).toBe(true);
    expect(result.current.validation.alertThresholdInvalid).toBe(true);

    act(() => {
      result.current.updateField("rateLimitPerMinute", "0");
    });
    expect(result.current.validation.rateLimitInvalid).toBe(true);
    act(() => {
      result.current.updateField("rateLimitPerMinute", "");
    });
    expect(result.current.validation.rateLimitInvalid).toBe(true);
    expect(await result.current.save()).toBe(false);

    // Clear IP whitelist and CORS origins -> must send "" (not null) to satisfy BE != null patch guard.
    act(() => {
      result.current.reset();
    });
    act(() => {
      result.current.updateField("ipWhitelist", "");
      result.current.updateField("allowedOrigins", "");
    });
    expect(result.current.validation.hasValidationErrors).toBe(false);
    invalidateSpy.mockClear();

    let saved = false;
    await act(async () => {
      saved = await result.current.save();
    });
    expect(saved).toBe(true);
    const [, sentPatch] = detailRepo.update.mock.calls[0];
    expect(sentPatch).toEqual({ ipWhitelist: "", allowedOrigins: "" });
    expect(
      invalidateSpy.mock.calls.some(([arg]) => {
        const filters = arg as {
          queryKey?: readonly unknown[];
          predicate?: (q: { queryKey: readonly unknown[] }) => boolean;
        };
        return (
          filters.queryKey?.[0] === "apikey-insights" &&
          filters.queryKey?.[1] === "enc-key-1" &&
          filters.predicate?.({ queryKey: ownInsightsKey }) === true &&
          filters.predicate?.({ queryKey: otherInsightsKey }) === false
        );
      }),
    ).toBe(true);
  });

  it("masks FLS-restricted email across injected ownerOptions and detail fallback", async () => {
    restrictSet.add("ownerEmail");
    detailRepo.getById.mockResolvedValueOnce(
      makeDetail({
        ownerUserId: "enc-owner-2",
        ownerName: "Owner Two",
        ownerEmail: "owner2@example.com",
      }),
    );
    const { wrapper } = createWrapper();
    const { result } = renderHook(
      () =>
        useApiKeyEditViewModel("enc-key-1", {
          ownerOptions: [
            {
              userId: "enc-opt-1",
              displayName: "Steward One",
              email: "steward@example.com",
              initials: "SO",
            },
          ],
        }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.detail).toBeDefined());
    expect(result.current.ownerOptions[0].email).toBeNull();

    const fallback = renderHook(() => useApiKeyEditViewModel("enc-key-1"), { wrapper });
    await waitFor(() => expect(fallback.result.current.ownerOptions).toHaveLength(1));
    expect(fallback.result.current.ownerOptions[0].email).toBeNull();
  });

  it("emits empty string when clearing owner/useCase/icon fields and refreshes default icons on use-case switch", async () => {
    detailRepo.getById.mockResolvedValueOnce(
      makeDetail({
        useCase: "system_integration",
        iconKey: "layers",
        iconColor: "sky",
        ownerUserId: "enc-owner-1",
      }),
    );
    detailRepo.update.mockResolvedValueOnce(makeDetail({ ownerUserId: null }));
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useApiKeyEditViewModel("enc-key-1"), { wrapper });
    await waitFor(() => expect(result.current.draft?.ownerUserId).toBe("enc-owner-1"));

    act(() => {
      result.current.selectUseCase("analytics");
    });
    expect(result.current.draft?.iconKey).toBe("bar-chart-3");
    expect(result.current.draft?.iconColor).toBe("amber");

    act(() => {
      result.current.updateField("ownerUserId", null);
      result.current.updateField("useCase", null);
      result.current.updateField("iconKey", null);
      result.current.updateField("iconColor", null);
    });
    await act(async () => {
      await result.current.save();
    });
    expect(detailRepo.update).toHaveBeenCalledWith(
      "enc-key-1",
      expect.objectContaining({
        ownerUserId: "",
        useCase: "",
        iconKey: "",
        iconColor: "",
      }),
      expect.stringMatching(/\S/),
    );
  });
  it("allows editing non-restricted fields when name is FLS-restricted and never patches restricted fields", async () => {
    restrictSet.add("name");
    detailRepo.getById.mockResolvedValueOnce(makeDetail({ name: "", description: "Before" }));
    detailRepo.update.mockResolvedValueOnce(makeDetail({ name: "", description: "After" }));
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useApiKeyEditViewModel("enc-key-1"), { wrapper });
    await waitFor(() => expect(result.current.draft).not.toBeNull());
    expect(result.current.validation.nameError).toBeNull();
    expect(result.current.validation.hasValidationErrors).toBe(false);

    act(() => {
      result.current.updateField("description", "After");
    });
    await act(async () => {
      await result.current.save();
    });
    expect(detailRepo.update).toHaveBeenCalledWith(
      "enc-key-1",
      { description: "After" },
      expect.stringMatching(/\S/),
    );
  });
});

describe("useApiKeyOwnerOptions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    permissionFlags.allowed = true;
    Object.assign(scope, {
      tenantScope: "scope-a",
      tenantSegment: "tenant-a",
      epoch: 1,
      isScopeReady: true,
    });
    listRepo.getOwnerOptions.mockResolvedValue([
      { userId: "enc-u1", displayName: "Seif Moustafa", initials: "SM" },
    ]);
  });

  it("loads owner options when authorized and purges active scope when permission is lost", async () => {
    const { client, wrapper } = createWrapper();
    const siblingKey = apiKeyOwnerOptionsKeys.scoped("scope-b");
    client.setQueryData(siblingKey, [{ userId: "enc-keep", displayName: "Keep", initials: "KP" }]);

    const { result, rerender } = renderHook(() => useApiKeyOwnerOptions(true), { wrapper });
    await waitFor(() => expect(result.current.options).toHaveLength(1));

    permissionFlags.allowed = false;
    rerender();
    expect(result.current.options).toEqual([]);
    expect(client.getQueryData(apiKeyOwnerOptionsKeys.scoped("scope-a"))).toBeUndefined();
    expect(client.getQueryData(siblingKey)).toEqual([
      { userId: "enc-keep", displayName: "Keep", initials: "KP" },
    ]);
  });

  it.each([403, 404, 501])("falls back cleanly to [] on HTTP %i", async (status) => {
    listRepo.getOwnerOptions.mockRejectedValueOnce({ status, message: "unavailable" });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useApiKeyOwnerOptions(true), { wrapper });
    await waitFor(() => expect(result.current.isUnavailable).toBe(true));
    expect(result.current.options).toEqual([]);
  });

  it("evicts active-scope owner options on HTTP 403 while preserving sibling scopes", async () => {
    const { client, wrapper } = createWrapper();
    const ownKey = apiKeyOwnerOptionsKeys.scoped("scope-a");
    const siblingKey = apiKeyOwnerOptionsKeys.scoped("scope-b");
    client.setQueryData(siblingKey, [{ userId: "enc-keep", displayName: "Keep", initials: "KP" }]);
    listRepo.getOwnerOptions.mockRejectedValueOnce({ status: 403, message: "forbidden" });

    const { result } = renderHook(() => useApiKeyOwnerOptions(true), { wrapper });
    await waitFor(() => expect(result.current.isUnavailable).toBe(true));
    expect(result.current.options).toEqual([]);
    expect(client.getQueryData(ownKey)).toBeUndefined();
    expect(client.getQueryData(siblingKey)).toEqual([
      { userId: "enc-keep", displayName: "Keep", initials: "KP" },
    ]);
  });
});
