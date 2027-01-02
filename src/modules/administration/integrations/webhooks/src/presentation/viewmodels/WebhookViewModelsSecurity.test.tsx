import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { registerCustomFieldsExtension } from "@core/crud/customFieldsExtension";
import { WebhookSubscription } from "../../domain/entities/Webhook";
import { en } from "../../../locales/webhooks.en";
import { ar } from "../../../locales/webhooks.ar";

const { repo, scope, success, toastError, operationSuccess, operationError, routerPush } =
  vi.hoisted(() => ({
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
vi.mock("@core/cache/context-epoch-fence", () => ({
  getContextCacheEpoch: () => scope.epoch,
  isContextEpochStale: (epoch: number) => epoch !== scope.epoch,
}));
vi.mock("@modules/integrations/di", () => ({
  integrationsContainer: { webhookRepository: repo },
}));

import { useWebhooksViewModel, webhookKeys } from "./useWebhooksViewModel";
import { useWebhookDetailViewModel } from "./useWebhookDetailViewModel";
import { useWebhookFormViewModel } from "./useWebhookFormViewModel";

function makeSubscription(
  overrides: Partial<ConstructorParameters<typeof WebhookSubscription>[0]> = {},
) {
  return new WebhookSubscription({
    id: "wh-1",
    scope: "tenant_only",
    tenantId: "tenant-a",
    tenantName: "Tenant A",
    url: "https://hooks.example.com/events",
    description: "Order Hook",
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
    totalDeliveries: 0,
    successfulDeliveries: 0,
    failedDeliveries: 0,
    successRate: 0,
    createdAt: "2026-01-01T00:00:00Z",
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

function collectLeafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const out: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      out.push(...collectLeafKeys(value as Record<string, unknown>, path));
    } else {
      out.push(path);
    }
  }
  return out.sort();
}

describe("Webhook ViewModels security and transient secret custody", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    Object.assign(scope, {
      tenantScope: "scope-a",
      tenantSegment: "tenant-a",
      epoch: 1,
      isScopeReady: true,
    });
    repo.getAll.mockResolvedValue({ items: [{ id: "wh-1", isActive: true }], totalCount: 1 });
    repo.getHealthSummary.mockResolvedValue({ activeEndpoints: 1 });
    repo.getById.mockResolvedValue(makeSubscription());
    repo.getDeliveryLogs.mockResolvedValue({ items: [], totalCount: 0 });
    repo.getAvailableEvents.mockResolvedValue([
      { key: "user.created", category: "users", description: "User created" },
    ]);
    repo.getAnalytics.mockResolvedValue({ totalEvents: 0 });
    repo.getDeadLetters.mockResolvedValue({ items: [], totalCount: 0 });
    registerCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([]),
      saveValues: vi.fn().mockResolvedValue(undefined),
      getBulkColumnValues: vi.fn().mockResolvedValue({ columns: [], valuesByOwnerId: {} }),
      InlineAddTrigger: () => null,
    });
  });

  it("wires statusFilter to getAll isActive parameter", async () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useWebhooksViewModel(true), { wrapper });
    await waitFor(() => expect(repo.getAll).toHaveBeenCalledTimes(1));
    expect(repo.getAll).toHaveBeenLastCalledWith(expect.objectContaining({ isActive: undefined }));

    act(() => result.current.setStatusFilter("active"));
    await waitFor(() =>
      expect(repo.getAll).toHaveBeenLastCalledWith(expect.objectContaining({ isActive: true })),
    );

    act(() => result.current.setStatusFilter("inactive"));
    await waitFor(() =>
      expect(repo.getAll).toHaveBeenLastCalledWith(expect.objectContaining({ isActive: false })),
    );
  });

  it("purges scoped webhook list and health caches when view access is lost", async () => {
    const { client, wrapper } = createWrapper();
    const siblingScope = ["webhooks", "list", "all", "__tenant", "tenant-a", "__scope", "scope-b"];
    const otherTenant = ["webhooks", "list", "all", "__tenant", "tenant-b", "__scope", "scope-a"];
    client.setQueryData(siblingScope, { items: [{ id: "keep-scope" }] });
    client.setQueryData(otherTenant, { items: [{ id: "keep-tenant" }] });

    const { result, rerender } = renderHook((canView: boolean) => useWebhooksViewModel(canView), {
      wrapper,
      initialProps: true,
    });
    await waitFor(() => expect(result.current.vm.items).toHaveLength(1));
    await waitFor(() => expect(result.current.healthSummary).not.toBeNull());

    rerender(false);
    expect(result.current.vm.items).toEqual([]);
    expect(result.current.vm.pagination.itemsCount).toBe(0);
    expect(result.current.healthSummary).toBeNull();
    const ownEntries = client
      .getQueryCache()
      .findAll({ queryKey: ["webhooks", "list"] })
      .filter(({ queryKey }) => {
        const tenantIdx = queryKey.indexOf("__tenant");
        const scopeIdx = queryKey.indexOf("__scope");
        return (
          (tenantIdx === -1 || queryKey[tenantIdx + 1] === "tenant-a") &&
          (scopeIdx === -1 || queryKey[scopeIdx + 1] === "scope-a")
        );
      });
    expect(ownEntries.every((entry) => entry.state.data === undefined)).toBe(true);
    expect(client.getQueryData([...webhookKeys.health, "scope-a"])).toBeUndefined();
    expect(client.getQueryData(siblingScope)).toEqual({ items: [{ id: "keep-scope" }] });
    expect(client.getQueryData(otherTenant)).toEqual({ items: [{ id: "keep-tenant" }] });
  });

  it("captures rotated secret transiently and clears it on close, tenant switch, id switch, epoch change, and unmount", async () => {
    const expiresAt = "2026-01-02T00:00:00Z";
    const transient = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    repo.rotateSecret.mockResolvedValue(
      makeSubscription({
        secret: transient,
        hasPreviousSecret: true,
        previousSecretExpiresAt: expiresAt,
      }),
    );
    const { client, wrapper } = createWrapper();
    const { result, rerender, unmount } = renderHook(
      (id: string) => useWebhookDetailViewModel(id),
      { wrapper, initialProps: "wh-1" },
    );
    await waitFor(() => expect(result.current.webhook).not.toBeNull());
    expect("isSecretVisible" in result.current).toBe(false);
    expect("toggleSecretVisibility" in result.current).toBe(false);

    await act(async () => result.current.rotateSecret());
    await waitFor(() => expect(result.current.rotatedSecret).toBe(transient));
    expect(result.current.rotatedPreviousSecretExpiresAt).toBe(expiresAt);
    expect("isSecretVisible" in result.current).toBe(false);
    expect("toggleSecretVisibility" in result.current).toBe(false);
    expect(
      JSON.stringify(
        client
          .getQueryCache()
          .getAll()
          .map((q) => q.state.data),
      ),
    ).not.toContain(transient);
    expect(client.getMutationCache().getAll()).toHaveLength(0);
    expect(
      JSON.stringify(
        client
          .getMutationCache()
          .getAll()
          .map((m) => m.state.data),
      ),
    ).not.toContain(transient);

    act(() => result.current.clearRotatedSecret());
    expect(result.current.rotatedSecret).toBeNull();
    expect(result.current.rotatedPreviousSecretExpiresAt).toBeNull();

    await act(async () => result.current.rotateSecret());
    await waitFor(() => expect(result.current.rotatedSecret).toBe(transient));
    scope.tenantScope = "scope-b";
    rerender("wh-1");
    expect(result.current.rotatedSecret).toBeNull();

    await act(async () => result.current.rotateSecret());
    await waitFor(() => expect(result.current.rotatedSecret).toBe(transient));
    rerender("wh-2");
    expect(result.current.rotatedSecret).toBeNull();

    await act(async () => result.current.rotateSecret());
    await waitFor(() => expect(result.current.rotatedSecret).toBe(transient));
    scope.epoch += 1;
    rerender("wh-2");
    expect(result.current.rotatedSecret).toBeNull();

    unmount();
  });

  it("drops late rotated secret responses arriving after epoch change and guards concurrent rotation", async () => {
    const deferred = Promise.withResolvers<WebhookSubscription>();
    repo.rotateSecret.mockReturnValueOnce(deferred.promise);
    const { client, wrapper } = createWrapper();
    const { result, rerender } = renderHook(() => useWebhookDetailViewModel("wh-1"), { wrapper });
    await waitFor(() => expect(result.current.webhook).not.toBeNull());

    act(() => {
      result.current.rotateSecret();
      result.current.rotateSecret();
    });
    expect(repo.rotateSecret).toHaveBeenCalledTimes(1);
    expect(result.current.isRotating).toBe(true);
    scope.epoch += 1;
    rerender();
    expect(result.current.isRotating).toBe(false);
    await act(async () => {
      deferred.resolve(makeSubscription({ secret: "late-secret-never-shown" }));
    });
    expect(result.current.rotatedSecret).toBeNull();
    expect(client.getMutationCache().getAll()).toHaveLength(0);
    expect(
      JSON.stringify(
        client
          .getQueryCache()
          .getAll()
          .map((q) => q.state.data),
      ),
    ).not.toContain("late-secret-never-shown");
  });

  it("delivers created secret directly to form onSuccess without retaining it in caches", async () => {
    const transient = "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";
    const created = makeSubscription({ id: "wh-new", secret: transient });
    repo.create.mockResolvedValueOnce(created);
    const onSuccess = vi.fn();
    const { client, wrapper } = createWrapper();
    const { result } = renderHook(() => useWebhookFormViewModel({ mode: "create", onSuccess }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.availableEvents).toHaveLength(1));
    act(() => {
      result.current.setUrl("https://hooks.example.com/new");
      result.current.toggleEvent("user.created");
    });

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(onSuccess).toHaveBeenCalledWith(created);
    expect(client.getMutationCache().getAll()).toHaveLength(0);
    expect(
      JSON.stringify(
        client
          .getQueryCache()
          .getAll()
          .map((q) => q.state.data),
      ),
    ).not.toContain(transient);
  });

  it("strips plaintext secret before useWebhooksViewModel create returns into MutationCache", async () => {
    const transient = "aaaaaaaaaaaaaaaabbbbbbbbbbbbbbbbccccccccccccccccdddddddddddddddd";
    repo.create.mockResolvedValueOnce(makeSubscription({ id: "wh-crud", secret: transient }));
    const { client, wrapper } = createWrapper();
    const { result } = renderHook(() => useWebhooksViewModel(true), { wrapper });
    await waitFor(() => expect(repo.getAll).toHaveBeenCalledTimes(1));

    await act(async () => {
      await result.current.vm.createItem({
        url: "https://hooks.example.com/crud",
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
    ).not.toContain(transient);
  });

  it.each([401, 403, 404])(
    "fails closed, preserves sibling scopes, and blocks mutators on HTTP %i",
    async (status) => {
      const { client, wrapper } = createWrapper();
      const ownDeliveries = [...webhookKeys.deliveries("wh-1"), 1, "all", "scope-a"];
      const otherScopeDeliveries = [...webhookKeys.deliveries("wh-1"), 1, "all", "scope-b"];
      const ownDlq = [...webhookKeys.detail("wh-1"), "dead-letters", 1, "scope-a"];
      const otherScopeDlq = [...webhookKeys.detail("wh-1"), "dead-letters", 1, "scope-b"];
      client.setQueryData(otherScopeDeliveries, { items: [{ id: "keep-dlv" }], totalCount: 1 });
      client.setQueryData(otherScopeDlq, { items: [{ id: "keep-dlq" }], totalCount: 1 });

      const { result } = renderHook(() => useWebhookDetailViewModel("wh-1"), { wrapper });
      await waitFor(() => expect(result.current.webhook).not.toBeNull());

      repo.getById.mockRejectedValueOnce({ status, message: "denied" });
      await act(async () => {
        await client.refetchQueries({ queryKey: [...webhookKeys.detail("wh-1"), "scope-a"] });
      });

      await waitFor(() => expect(result.current.detailDenied).toBe(true));
      expect(result.current.webhook).toBeNull();
      expect(result.current.deliveryLogs).toEqual([]);
      expect(result.current.analytics).toBeNull();
      expect(result.current.deadLetters).toEqual([]);
      expect(client.getQueryData([...webhookKeys.detail("wh-1"), "scope-a"])).toBeUndefined();
      expect(client.getQueryData(ownDeliveries)).toBeUndefined();
      expect(client.getQueryData(ownDlq)).toBeUndefined();
      expect(client.getQueryData(otherScopeDeliveries)).toEqual({
        items: [{ id: "keep-dlv" }],
        totalCount: 1,
      });
      expect(client.getQueryData(otherScopeDlq)).toEqual({
        items: [{ id: "keep-dlq" }],
        totalCount: 1,
      });

      act(() => {
        result.current.rotateSecret();
        result.current.testPing();
        result.current.replayDeadLetter("dl-1");
        result.current.replayAllDeadLetters();
        result.current.toggle();
        result.current.update({ description: "blocked" });
        result.current.remove();
      });
      expect(repo.rotateSecret).not.toHaveBeenCalled();
      expect(repo.test).not.toHaveBeenCalled();
      expect(repo.replayDeadLetter).not.toHaveBeenCalled();
      expect(repo.replayAllDeadLetters).not.toHaveBeenCalled();
      expect(repo.toggle).not.toHaveBeenCalled();
      expect(repo.update).not.toHaveBeenCalled();
      expect(repo.remove).not.toHaveBeenCalled();
    },
  );

  it.each([
    { label: "details.statusCode", err: { details: { statusCode: 403 }, message: "forbidden" } },
    { label: "response.status", err: { response: { status: 404 }, message: "missing" } },
  ])("recognizes nested $label for fail-closed access denial", async ({ err }) => {
    const { client, wrapper } = createWrapper();
    const { result } = renderHook(() => useWebhookDetailViewModel("wh-1"), { wrapper });
    await waitFor(() => expect(result.current.webhook).not.toBeNull());

    repo.getById.mockRejectedValueOnce(err);
    await act(async () => {
      await client.refetchQueries({ queryKey: [...webhookKeys.detail("wh-1"), "scope-a"] });
    });

    await waitFor(() => expect(result.current.detailDenied).toBe(true));
    expect(result.current.webhook).toBeNull();
  });

  it("uses localized translation keys for test ping toasts", async () => {
    repo.test
      .mockResolvedValueOnce({
        isSuccess: true,
        statusCode: 200,
        latencyMs: 42.4,
        responsePreview: "ok",
        errorMessage: null,
      })
      .mockResolvedValueOnce({
        isSuccess: false,
        statusCode: 502,
        latencyMs: 120,
        responsePreview: null,
        errorMessage: null,
      });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useWebhookDetailViewModel("wh-1"), { wrapper });
    await waitFor(() => expect(result.current.webhook).not.toBeNull());

    await act(async () => result.current.testPing());
    await waitFor(() => expect(success).toHaveBeenCalledTimes(1));
    expect(success).toHaveBeenCalledWith({
      title: "webhooks.testSuccess",
      description: "webhooks.testResultMeta",
    });

    await act(async () => result.current.testPing());
    await waitFor(() => expect(toastError).toHaveBeenCalledTimes(1));
    expect(toastError).toHaveBeenCalledWith({
      title: "webhooks.testFailed",
      description: "webhooks.testHttpStatus",
    });
  });

  it.each([
    ["URL blocked: private/internal addresses are not allowed.", "webhooks.testBlocked"],
    ["Request timed out (15s)", "webhooks.testTimeout"],
    ["Signing secret unavailable or failed custody verification.", "webhooks.testSigning"],
    ["Webhook environment does not match this host environment.", "webhooks.testEnvironment"],
    ["internal failure at https://example.invalid/private", "webhooks.testUnreachable"],
  ])(
    "uses a localized failure for a ping without HTTP response (%s)",
    async (errorMessage, description) => {
      repo.test.mockResolvedValueOnce({
        isSuccess: false,
        statusCode: 0,
        latencyMs: 0,
        responsePreview: null,
        errorMessage,
      });
      const { wrapper } = createWrapper();
      const { result } = renderHook(() => useWebhookDetailViewModel("wh-1"), { wrapper });
      await waitFor(() => expect(result.current.webhook).not.toBeNull());
      await act(async () => result.current.testPing());
      await waitFor(() =>
        expect(toastError).toHaveBeenCalledWith({ title: "webhooks.testFailed", description }),
      );
    },
  );

  it("maintains exact 1:1 EN/AR key parity across webhooks locales", () => {
    expect(collectLeafKeys(ar)).toEqual(collectLeafKeys(en));
  });
});
