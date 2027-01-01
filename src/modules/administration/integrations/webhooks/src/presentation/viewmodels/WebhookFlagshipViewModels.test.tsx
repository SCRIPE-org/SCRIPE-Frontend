import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WebhookSubscription } from "../../domain/entities/Webhook";
import { en } from "../../../locales/webhooks.en";
import { ar } from "../../../locales/webhooks.ar";

const {
  repo,
  scope,
  success,
  toastError,
  operationSuccess,
  operationError,
  routerPush,
  permissionFlags,
  restrictSet,
} = vi.hoisted(() => ({
  repo: {
    getAll: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    toggle: vi.fn(),
    rotateSecret: vi.fn(),
    test: vi.fn(),
    getDeliveryLogs: vi.fn(),
    getAvailableEvents: vi.fn(),
    getAnalytics: vi.fn(),
    getHealthSummary: vi.fn(),
    getDashboardSummary: vi.fn(),
    getOwnerOptions: vi.fn(),
    getDeadLetters: vi.fn(),
    replayDeadLetter: vi.fn(),
    replayAllDeadLetters: vi.fn(),
  },
  scope: { tenantScope: "scope-a", tenantSegment: "tenant-a", epoch: 1, isScopeReady: true },
  success: vi.fn(),
  toastError: vi.fn(),
  operationSuccess: vi.fn(),
  operationError: vi.fn(),
  routerPush: vi.fn(),
  permissionFlags: { allowed: true },
  restrictSet: new Set<string>(),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success, error: toastError, operationSuccess, operationError }),
}));
vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: routerPush }),
}));
vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => permissionFlags.allowed,
}));
vi.mock("@core/hooks/use-restricted-fields", () => ({
  useIsFieldRestricted: () => (field: string) => restrictSet.has(field),
}));
vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (
    selector?: (state: { _hasHydrated: boolean; user: { tenantId: string } }) => unknown,
  ) => {
    const state = { _hasHydrated: true, user: { tenantId: "tenant-a" } };
    return selector ? selector(state) : state;
  },
}));
vi.mock("@core/cache", () => ({
  UNRESOLVED_SCOPE_SEGMENT: "unresolved",
  useModuleQueryScope: () => scope,
  useEffectiveQueryScope: () => ({
    ...scope,
    isReady: scope.isScopeReady,
    scopeKey: scope.tenantScope,
    scope: { actorId: "viewer" },
  }),
  keepPreviousDataWithinScope: () => undefined,
  getContextCacheEpoch: () => scope.epoch,
  isContextEpochStale: (epoch: number) => epoch !== scope.epoch,
  runWithContextEpochFence: (_epoch: number, fetcher: () => unknown) => fetcher(),
}));
vi.mock("@modules/integrations/di", () => ({
  integrationsContainer: { webhookRepository: repo },
}));

import {
  useWebhookDashboardSummary,
  webhookDashboardKeys,
} from "../viewmodels/useWebhookDashboardSummary";
import {
  useWebhookOwnerOptions,
  webhookOwnerOptionsKeys,
} from "../viewmodels/useWebhookOwnerOptions";
import { useWebhookEditViewModel } from "../viewmodels/useWebhookEditViewModel";
import { useWebhooksViewModel } from "../viewmodels/useWebhooksViewModel";

function makeSubscription(
  overrides: Partial<ConstructorParameters<typeof WebhookSubscription>[0]> = {},
) {
  return new WebhookSubscription({
    id: "wh-1",
    scope: "tenant_only",
    tenantId: "tenant-a",
    tenantName: "Tenant A",
    url: "https://hooks.example.com/events",
    name: "Billing Hook",
    description: "Order notifications",
    environment: "Production",
    useCase: "system_integration",
    iconKey: "webhook",
    iconColor: "sky",
    ownerUserId: "enc-owner",
    ownerName: "Seif Moustafa",
    ownerEmail: "seif@example.com",
    ownerInitials: "SM",
    events: ["user.created"],
    isActive: true,
    secret: "••••••••",
    hasPreviousSecret: false,
    previousSecretExpiresAt: null,
    maxRetries: 3,
    consecutiveFailures: 0,
    maxConsecutiveFailures: 10,
    lastDeliveryAt: null,
    lastDeliveryStatus: null,
    totalDeliveries: 50,
    successfulDeliveries: 50,
    failedDeliveries: 0,
    successRate: 100,
    createdAt: "2026-12-01T00:00:00Z",
    modifiedAt: null,
    ...overrides,
  });
}

function createWrapper(
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

function collectTokenSignatures(
  obj: Record<string, unknown>,
  prefix = "",
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      expect(value.trim(), path).not.toBe("");
      expect(value, path).not.toContain("X-SCRIPE-Signature");
      out[path] = Array.from(value.matchAll(/\{\{?(\w+)\}\}?/g), (m) => m[1]!).sort();
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      Object.assign(out, collectTokenSignatures(value as Record<string, unknown>, path));
    }
  }
  return out;
}

describe("Webhook flagship dashboard, owner options, and edit viewmodels", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    permissionFlags.allowed = true;
    restrictSet.clear();
    Object.assign(scope, {
      tenantScope: "scope-a",
      tenantSegment: "tenant-a",
      epoch: 1,
      isScopeReady: true,
    });
    repo.getAll.mockResolvedValue({ items: [], totalCount: 0 });
    repo.getHealthSummary.mockResolvedValue({ activeEndpoints: 1 });
    repo.getDashboardSummary.mockResolvedValue({
      days: 30,
      totalEndpoints: 4,
      activeEndpoints: 3,
      disabledEndpoints: 1,
      autoDisabledEndpoints: 1,
      totalDeliveriesPeriod: 1200,
      previousPeriodDeliveries: 1000,
      deltaPct: 20,
      deliveredCount: 1180,
      failedCount: 20,
      deadLetteredCount: 2,
      retryingCount: 1,
      successRatePct: 98.3,
      avgLatencyMs: 120,
      dailyTrend: [],
      topEndpoints: [],
      perEndpointUsage: [
        {
          subscriptionId: "wh-1",
          deliveriesInPeriod: 600,
          successRatePct: 98.3,
          failedCount: 10,
          consecutiveFailures: 0,
          isAutoDisabled: false,
        },
      ],
      autoDisabledIds: ["wh-auto"],
    });
    repo.getOwnerOptions.mockResolvedValue([
      { userId: "enc-u1", displayName: "Seif Moustafa", initials: "SM" },
    ]);
    repo.getById.mockResolvedValue(makeSubscription());
    repo.getDeliveryLogs.mockResolvedValue({ items: [], totalCount: 0 });
    repo.getAnalytics.mockResolvedValue({ totalEvents: 0 });
    repo.getDeadLetters.mockResolvedValue({ items: [], totalCount: 0 });
    repo.create.mockResolvedValue(
      makeSubscription({ secret: "transient-create-secret-never-cached" }),
    );
    repo.update.mockResolvedValue(undefined);
    repo.toggle.mockResolvedValue(undefined);
    repo.remove.mockResolvedValue(undefined);
  });

  it("indexes webhook dashboard summary usage and purges only active scope when access is lost", async () => {
    const { client, wrapper } = createWrapper();
    const siblingKey = webhookDashboardKeys.scoped("scope-b", 30, "Production");
    client.setQueryData(siblingKey, { totalEndpoints: 99 });

    const { result, rerender } = renderHook(
      (canView: boolean) => useWebhookDashboardSummary(30, "Production", canView),
      { wrapper, initialProps: true },
    );
    await waitFor(() => expect(result.current.summary?.totalEndpoints).toBe(4));
    expect(result.current.usageByWebhookId.get("wh-1")?.deliveriesInPeriod).toBe(600);
    expect(result.current.autoDisabledIds.has("wh-auto")).toBe(true);

    rerender(false);
    expect(result.current.summary).toBeNull();
    expect(
      client.getQueryData(webhookDashboardKeys.scoped("scope-a", 30, "Production")),
    ).toBeUndefined();
    expect(client.getQueryData(siblingKey)).toEqual({ totalEndpoints: 99 });
  });

  it.each([404, 501])(
    "degrades webhook dashboard summary gracefully on HTTP %i",
    async (status) => {
      repo.getDashboardSummary.mockRejectedValueOnce({ status, message: "not ready" });
      const { wrapper } = createWrapper();
      const { result } = renderHook(() => useWebhookDashboardSummary(30, undefined, true), {
        wrapper,
      });
      await waitFor(() => expect(result.current.isUnavailable).toBe(true));
      expect(result.current.summary).toBeNull();
      expect(result.current.error).toBeNull();
    },
  );

  it("gates owner options on create/update permissions and falls back cleanly on 403/404/501", async () => {
    const { client, wrapper } = createWrapper();
    const siblingKey = webhookOwnerOptionsKeys.scoped("scope-b");
    client.setQueryData(siblingKey, [{ userId: "enc-keep", displayName: "Keep", initials: "KP" }]);

    const { result, rerender } = renderHook(() => useWebhookOwnerOptions(true), { wrapper });
    await waitFor(() => expect(result.current.options).toHaveLength(1));

    permissionFlags.allowed = false;
    rerender();
    expect(result.current.options).toEqual([]);
    expect(client.getQueryData(webhookOwnerOptionsKeys.scoped("scope-a"))).toBeUndefined();
    expect(client.getQueryData(siblingKey)).toHaveLength(1);

    permissionFlags.allowed = true;
    repo.getOwnerOptions.mockRejectedValueOnce({ status: 501, message: "not implemented" });
    const fresh = createWrapper();
    const fallback = renderHook(() => useWebhookOwnerOptions(true), { wrapper: fresh.wrapper });
    await waitFor(() => expect(fallback.result.current.isUnavailable).toBe(true));
    expect(fallback.result.current.options).toEqual([]);
  });

  it.each([403, 404, 501])("falls back owner options cleanly to [] on HTTP %i", async (status) => {
    repo.getOwnerOptions.mockRejectedValueOnce({ status, message: "unavailable" });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useWebhookOwnerOptions(true), { wrapper });
    await waitFor(() => expect(result.current.isUnavailable).toBe(true));
    expect(result.current.options).toEqual([]);
  });

  it("tracks dirty edit patches, keeps environment immutable, masks FLS email, and updates posture live", async () => {
    restrictSet.add("ownerEmail");
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useWebhookEditViewModel("wh-1"), { wrapper });
    await waitFor(() => expect(result.current.draft?.name).toBe("Billing Hook"));

    expect(result.current.environment).toBe("Production");
    expect(result.current.ownerEmail).toBeNull();
    expect(result.current.isDirty).toBe(false);
    expect(result.current.posturePreview?.score).toBe(100);

    act(() => {
      result.current.selectUseCase("analytics");
      result.current.updateField("url", "http://insecure.example.com/hook");
    });
    expect(result.current.validation.urlInvalid).toBe(true);
    expect(result.current.posturePreview?.score).toBe(75);
    expect(result.current.save()).toBe(false);
    expect(repo.update).not.toHaveBeenCalled();

    act(() => {
      result.current.updateField("url", "https://analytics.example.com/hook");
      result.current.updateField("name", "Analytics Hook");
    });
    expect(result.current.validation.hasValidationErrors).toBe(false);

    act(() => {
      expect(result.current.save()).toBe(true);
    });
    await waitFor(() => expect(repo.update).toHaveBeenCalledTimes(1));
    const [, sentPatch] = repo.update.mock.calls[0];
    expect(sentPatch).toEqual({
      name: "Analytics Hook",
      url: "https://analytics.example.com/hook",
      useCase: "analytics",
      iconKey: "bar-chart-3",
      iconColor: "amber",
    });
    expect(sentPatch).not.toHaveProperty("environment");

    // Direct detailVm.update() guard also refuses environment tampering.
    act(() => {
      result.current.detailVm.update({ name: "Bad", environment: "Development" } as never);
    });
    expect(repo.update).toHaveBeenCalledTimes(1);
  });

  it("emits empty string clear tokens for cleared optional fields and preserves custom icons on use case changes", async () => {
    repo.getById.mockResolvedValueOnce(
      makeSubscription({
        useCase: "system_integration",
        iconKey: "shield",
        iconColor: "rose",
        ownerUserId: "enc-owner",
      }),
    );
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useWebhookEditViewModel("wh-1"), { wrapper });
    await waitFor(() => expect(result.current.draft?.iconKey).toBe("shield"));

    // Custom icon/color are preserved when switching between non-custom use cases.
    act(() => {
      result.current.selectUseCase("analytics");
    });
    expect(result.current.draft?.useCase).toBe("analytics");
    expect(result.current.draft?.iconKey).toBe("shield");
    expect(result.current.draft?.iconColor).toBe("rose");

    // Switching to "custom" also preserves existing icon/color.
    act(() => {
      result.current.selectUseCase("custom");
    });
    expect(result.current.draft?.iconKey).toBe("shield");
    expect(result.current.draft?.iconColor).toBe("rose");

    // Clearing previously set optional fields emits "" rather than null (C# PATCH clear semantics).
    act(() => {
      result.current.updateField("ownerUserId", null);
      result.current.updateField("useCase", null);
      result.current.updateField("iconKey", null);
      result.current.updateField("iconColor", null);
    });
    act(() => {
      expect(result.current.save()).toBe(true);
    });
    await waitFor(() => expect(repo.update).toHaveBeenCalledTimes(1));
    expect(repo.update.mock.calls[0][1]).toEqual({
      ownerUserId: "",
      useCase: "",
      iconKey: "",
      iconColor: "",
    });
  });

  it("refuses environment mutations in useWebhooksViewModel and invalidates dashboard after test ping", async () => {
    repo.test.mockResolvedValueOnce({
      isSuccess: true,
      statusCode: 200,
      latencyMs: 42,
      responsePreview: "ok",
      errorMessage: null,
    });
    const { client, wrapper } = createWrapper();
    const ownDashboard = webhookDashboardKeys.scoped("scope-a", 30);
    const otherDashboard = webhookDashboardKeys.scoped("scope-b", 30);
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");

    const listHook = renderHook(() => useWebhooksViewModel(true), { wrapper });
    await waitFor(() => expect(repo.getAll).toHaveBeenCalledTimes(1));
    await expect(
      listHook.result.current.vm.updateItem("wh-1", {
        name: "Tampered",
        environment: "Development",
      } as never),
    ).rejects.toThrow("Webhook environment cannot be changed after creation.");
    expect(repo.update).not.toHaveBeenCalled();
    expect(success).not.toHaveBeenCalled();

    const editHook = renderHook(() => useWebhookEditViewModel("wh-1"), { wrapper });
    await waitFor(() => expect(editHook.result.current.webhook?.id).toBe("wh-1"));
    invalidateSpy.mockClear();

    act(() => {
      editHook.result.current.detailVm.testPing();
    });
    await waitFor(() => expect(repo.test).toHaveBeenCalledWith("wh-1"));
    await waitFor(() =>
      expect(
        invalidateSpy.mock.calls.some(([arg]) => {
          const filters = arg as {
            queryKey?: readonly unknown[];
            predicate?: (q: { queryKey: readonly unknown[] }) => boolean;
          };
          return (
            filters.queryKey === webhookDashboardKeys.all &&
            filters.predicate?.({ queryKey: ownDashboard }) === true &&
            filters.predicate?.({ queryKey: otherDashboard }) === false
          );
        }),
      ).toBe(true),
    );
  });

  it("invalidates scoped webhook dashboard summary on create while keeping signing secret out of MutationCache", async () => {
    const { client, wrapper } = createWrapper();
    const ownDashboard = webhookDashboardKeys.scoped("scope-a", 30);
    const otherDashboard = webhookDashboardKeys.scoped("scope-b", 30);
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useWebhooksViewModel(true), { wrapper });
    await waitFor(() => expect(repo.getAll).toHaveBeenCalledTimes(1));

    await act(async () => {
      await result.current.vm.createItem({
        url: "https://hooks.example.com/new",
        events: ["user.created"],
      });
    });

    expect(
      JSON.stringify(
        client
          .getMutationCache()
          .getAll()
          .map((m) => m.state.data),
      ),
    ).not.toContain("transient-create-secret-never-cached");
    expect(
      invalidateSpy.mock.calls.some(([arg]) => {
        const filters = arg as {
          queryKey?: readonly unknown[];
          predicate?: (q: { queryKey: readonly unknown[] }) => boolean;
        };
        return (
          filters.queryKey === webhookDashboardKeys.all &&
          filters.predicate?.({ queryKey: ownDashboard }) === true &&
          filters.predicate?.({ queryKey: otherDashboard }) === false
        );
      }),
    ).toBe(true);
  });

  it("handles FLS-redacted null url/events/retry fields without crashing or blocking metadata saves", async () => {
    restrictSet.add("url");
    restrictSet.add("events");
    restrictSet.add("maxRetries");
    restrictSet.add("maxConsecutiveFailures");
    repo.getById.mockResolvedValueOnce(
      makeSubscription({
        url: null as never,
        events: null as never,
        maxRetries: null as never,
        maxConsecutiveFailures: null as never,
      }),
    );
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useWebhookEditViewModel("wh-1"), { wrapper });
    await waitFor(() => expect(result.current.draft?.name).toBe("Billing Hook"));

    expect(result.current.draft?.url).toBe("");
    expect(result.current.draft?.events).toEqual([]);
    expect(result.current.validation.urlInvalid).toBe(false);
    expect(result.current.validation.eventsEmpty).toBe(false);
    expect(result.current.validation.maxRetriesInvalid).toBe(false);
    expect(result.current.validation.maxConsecutiveFailuresInvalid).toBe(false);
    expect(result.current.validation.hasValidationErrors).toBe(false);

    act(() => {
      result.current.updateField("name", "Renamed Hook");
    });
    act(() => {
      expect(result.current.save()).toBe(true);
    });
    await waitFor(() => expect(repo.update).toHaveBeenCalledTimes(1));
    expect(repo.update.mock.calls[0][1]).toEqual({ name: "Renamed Hook" });
  });

  it("evicts active-scope dashboard summary and owner-options caches on HTTP 403 refetch", async () => {
    const dashClient = createWrapper();
    const dashSibling = webhookDashboardKeys.scoped("scope-b", 30, "Production");
    dashClient.client.setQueryData(dashSibling, { totalEndpoints: 99 });

    const dashHook = renderHook(() => useWebhookDashboardSummary(30, "Production", true), {
      wrapper: dashClient.wrapper,
    });
    await waitFor(() => expect(dashHook.result.current.summary?.totalEndpoints).toBe(4));

    repo.getDashboardSummary.mockRejectedValueOnce({ status: 403, message: "forbidden" });
    act(() => {
      dashHook.result.current.refetch();
    });
    await waitFor(() => expect(dashHook.result.current.isDenied).toBe(true));
    expect(dashHook.result.current.summary).toBeNull();
    expect(
      dashClient.client.getQueryData(webhookDashboardKeys.scoped("scope-a", 30, "Production")),
    ).toBeUndefined();
    expect(dashClient.client.getQueryData(dashSibling)).toEqual({ totalEndpoints: 99 });

    const ownerClient = createWrapper();
    const ownerSibling = webhookOwnerOptionsKeys.scoped("scope-b");
    ownerClient.client.setQueryData(ownerSibling, [
      { userId: "enc-keep", displayName: "Keep", initials: "KP" },
    ]);
    const ownerHook = renderHook(() => useWebhookOwnerOptions(true), {
      wrapper: ownerClient.wrapper,
    });
    await waitFor(() => expect(ownerHook.result.current.options).toHaveLength(1));

    repo.getOwnerOptions.mockRejectedValueOnce({ status: 401, message: "unauthorized" });
    await act(async () => {
      await ownerClient.client.refetchQueries({
        queryKey: webhookOwnerOptionsKeys.scoped("scope-a"),
      });
    });
    await waitFor(() => expect(ownerHook.result.current.isUnavailable).toBe(true));
    expect(ownerHook.result.current.options).toEqual([]);
    expect(
      ownerClient.client.getQueryData(webhookOwnerOptionsKeys.scoped("scope-a")),
    ).toBeUndefined();
    expect(ownerClient.client.getQueryData(ownerSibling)).toHaveLength(1);
  });

  it("passes server-side environment filter to getAll and evicts analytics(7) cache on 403/disabled", async () => {
    const { client, wrapper } = createWrapper();
    const listHook = renderHook(() => useWebhooksViewModel(true), { wrapper });
    await waitFor(() => expect(repo.getAll).toHaveBeenCalledTimes(1));

    act(() => {
      listHook.result.current.setEnvironmentFilter("Staging");
    });
    await waitFor(() =>
      expect(repo.getAll).toHaveBeenLastCalledWith(
        expect.objectContaining({ environment: "Staging" }),
      ),
    );

    const siblingKey = ["webhooks", "detail", "wh-1", "analytics", 7, "scope-b"];
    client.setQueryData(siblingKey, { totalEvents: 99 });
    repo.getAnalytics.mockRejectedValueOnce({ status: 403, message: "forbidden" });
    const editHook = renderHook(() => useWebhookEditViewModel("wh-1"), { wrapper });
    await waitFor(() => expect(repo.getAnalytics).toHaveBeenCalledWith("wh-1", 7));
    await waitFor(() => expect(editHook.result.current.analytics7d).toBeNull());
    expect(
      client.getQueryData(["webhooks", "detail", "wh-1", "analytics", 7, "scope-a"]),
    ).toBeUndefined();
    expect(client.getQueryData(siblingKey)).toEqual({ totalEvents: 99 });
  });

  it("maintains exact 1:1 EN/AR key and interpolation parity with zero fake X-SCRIPE-Signature labels", () => {
    expect(collectTokenSignatures(ar)).toEqual(collectTokenSignatures(en));
  });
});
