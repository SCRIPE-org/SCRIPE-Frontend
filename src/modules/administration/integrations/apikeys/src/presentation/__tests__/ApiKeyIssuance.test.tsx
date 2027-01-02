import { resolveI18nEntry } from "@core/providers/utils/i18n-plural";
import { ar } from "../../../locales/apikeys.ar";
import { onlineManager, QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, fireEvent, render, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useApiKeyDetailViewModel } from "../viewmodels/useApiKeyDetailViewModel";
import { useApiKeysViewModel } from "../viewmodels/useApiKeysViewModel";
import { submitCrudCreate } from "@core/crud/submitCrudForm";
import { encodeCustomFieldName } from "@core/crud/customFieldsExtension";
import { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";
import { Button } from "@core/ui/button";
import { ApiKeyCreationHost, GeneratedKeyDialog } from "../components/GeneratedKeyDialog";
import { RotateKeyDialog } from "../components/RotateKeyDialog";

const {
  catalog,
  update,
  revoke,
  remove,
  success,
  scope,
  create,
  rotate,
  getById,
  getStats,
  error,
  saveValues,
  operationSuccess,
} = vi.hoisted(() => ({
  scope: { tenantScope: "one", epoch: 1, isScopeReady: true, allowed: true },
  catalog: vi.fn(),
  update: vi.fn(),
  revoke: vi.fn(),
  remove: vi.fn(),
  success: vi.fn(),
  create: vi.fn(),
  operationSuccess: vi.fn(),
  saveValues: vi.fn(),
  rotate: vi.fn(),
  getById: vi.fn(),
  getStats: vi.fn(),
  error: vi.fn(),
}));
vi.mock("@core/crud/customFieldsExtension", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@core/crud/customFieldsExtension")>()),
  getCustomFieldsExtension: () => ({ saveValues }),
}));
vi.mock("@core/cache", () => ({
  useModuleQueryScope: () => scope,
  useEffectiveQueryScope: () => ({ isReady: scope.isScopeReady, scopeKey: scope.tenantScope }),
  isContextEpochStale: (epoch: number) => epoch !== scope.epoch,
  UNRESOLVED_SCOPE_SEGMENT: "unresolved",
}));
vi.mock("@core/store/useAppStore", () => ({ useAppStore: () => true }));
vi.mock("@core/crud/hooks/useGenericQuery", () => ({ useGenericQuery: () => ({}) }));
const hidden = vi.hoisted(() => new Set<string>());
vi.mock("@core/hooks/use-restricted-fields", () => ({
  useIsFieldRestricted: (resource: string) => (field: string) => hidden.has(resource + "." + field),
  useRestrictedFields: () => [],
}));
vi.mock("@core/hooks/use-permission", () => ({ usePermission: () => scope.allowed }));
vi.mock("@core/hooks/use-permission-catalog", () => ({
  usePermissionCatalog: () =>
    useQuery({ queryKey: ["catalog"], queryFn: catalog, staleTime: Infinity }),
}));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ error, success, operationSuccess }),
}));
const feedback = vi.hoisted(() => ({ t: (key: string) => key }));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: feedback.t }) }));
vi.mock("@modules/integrations/di", () => ({
  integrationsContainer: {
    apiKeyRepository: { create, revoke },
    apiKeyDetailRepository: {
      update,
      deletePermanently: remove,
      rotate,
      getById,
      getStats,
      getChartData: async () => [],
      getActivity: async () => ({ items: [], totalCount: 0 }),
    },
  },
}));

const value = "synthetic-issuance-secret";
const issued = { id: "encoded-record", plainTextKey: value };
const request = { name: "sample", scopes: "read", expiryDays: "never" };
const active = new ApiKeyDetail({
  id: "record",
  name: "sample",
  description: "",
  prefix: "display",
  scopes: "read,export,print",
  isActive: true,
  expiresAt: null,
  revokedAt: null,
  createdAt: "2025-01-01T00:00:00Z",
  rateLimitPerMinute: null,
  burstAllowancePercent: null,
  monthlyQuota: null,
  quotaResetDay: 1,
  alertThresholdPercent: 80,
  totalHits: 0,
  totalSuccessHits: 0,
  totalFailureHits: 0,
  lastUsedAt: null,
  lastUsedFromIp: null,
  ipWhitelist: null,
  scopeChanges: [],
});

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { gcTime: Infinity, retry: 2 } },
  });
  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  function checkCaches() {
    const states = [...client.getMutationCache().getAll(), ...client.getQueryCache().getAll()].map(
      (entry) => entry.state,
    );
    expect(JSON.stringify([states, error.mock.calls])).not.toContain(value.slice(0, 16));
    expect(client.getMutationCache().getAll()).toHaveLength(0);
  }
  return { wrapper, checkCaches, client };
}

function mountCreate() {
  const { wrapper, checkCaches } = setup();
  const { result, rerender } = renderHook(() => useApiKeysViewModel(true), { wrapper });
  act(() => result.current.vm.setIsCreateModalOpen(true));
  const refetch = vi.fn();
  function submit(label: string, fields: Record<string, unknown> = {}) {
    const vm = result.current.vm;
    return submitCrudCreate(vm, {
      data: { ...request, ...fields, [encodeCustomFieldName("label")]: label },
      entityTypeKey: "integrations.api-key",
      discovery: { isReady: true, hasSettled: true, error: null, refetch },
      isRestricted: () => false,
    });
  }
  return { result, rerender, submit, checkCaches, refetch };
}

async function mountDetail() {
  const setupResult = setup();
  const hook = renderHook((id: string) => useApiKeyDetailViewModel(id), {
    wrapper: setupResult.wrapper,
    initialProps: "record",
  });
  await waitFor(() => expect(hook.result.current.detail).toBeDefined());
  return { ...hook, ...setupResult };
}

describe("API key issuance", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    feedback.t = (key) => key;
    hidden.clear();
    Object.assign(scope, { tenantScope: "one", epoch: 1, isScopeReady: true, allowed: true });
    create.mockResolvedValue(issued);
    rotate.mockResolvedValue(issued);
    getById.mockResolvedValue(active);
    getStats.mockResolvedValue(null);
    catalog.mockResolvedValue(
      ["read", "reports.read", "export", "print"].map((code) => ({ id: code, code })),
    );
  });

  it.each(["apikeys", "integrations"])(
    "fences stale writes after %s lifecycle field access changes",
    async (resource) => {
      const { result, rerender, checkCaches } = await mountDetail();
      const before = result.current;
      hidden.add(resource + ".revokedAt");
      rerender("record");
      expect(result.current.recordKey).not.toBe(before.recordKey);
      expect(result.current.canUpdate).toBe(false);
      expect(result.current.canDelete).toBe(true);
      const restricted = result.current;
      hidden.clear();
      rerender("record");
      await act(async () => {
        for (const model of [before, restricted]) {
          await model.rotate();
          expect(await model.revokeKey()).toBe(false);
          expect(await model.update({ name: "stale" })).toBe(false);
        }
      });
      expect(rotate).not.toHaveBeenCalled();
      expect(revoke).not.toHaveBeenCalled();
      expect(update).not.toHaveBeenCalled();
      checkCaches();
    },
  );

  it.each(["status", "expiresAt", "isActive", "revokedAt"])(
    "drops a late rotation across %s withdrawal and restoration",
    async (field) => {
      const { result, rerender, checkCaches } = await mountDetail();
      const delayed = Promise.withResolvers<typeof issued>();
      rotate.mockReturnValueOnce(delayed.promise);
      let pending!: ReturnType<typeof result.current.rotate>;
      act(() => {
        pending = result.current.rotate();
      });
      hidden.add("apikeys." + field);
      rerender("record");
      hidden.clear();
      rerender("record");
      expect(result.current.isRotating).toBe(true);
      await act(async () => {
        await result.current.rotate();
        expect(await result.current.revokeKey()).toBe(false);
        delayed.resolve(issued);
        await pending;
      });
      expect(result.current.rotatedKey).toBeNull();
      expect(result.current.rotationUnconfirmed).toBe(true);
      await waitFor(() => expect(getById).toHaveBeenCalledTimes(2));
      await act(async () => {
        await result.current.rotate();
      });
      expect(rotate).toHaveBeenCalledTimes(1);
      expect(revoke).not.toHaveBeenCalled();
      checkCaches();
    },
  );

  it.each([
    ["settings", ar.apikeys.updateToast.successSettings],
    ["revoke", ar.apikeys.revokeToast.successMsg],
    ["delete", ar.apikeys.deleteToast.successMsg],
    ["conflict", ar.apikeys.error.conflict],
  ])("uses the current language when %s settles after a language change", async (action, title) => {
    const { result, rerender, checkCaches } = await mountDetail();
    const deferred = Promise.withResolvers<void>();
    const send = action === "delete" ? remove : action === "revoke" ? revoke : update;
    send.mockReturnValueOnce(deferred.promise);
    let pending!: Promise<boolean>;
    act(() => {
      pending =
        action === "delete"
          ? result.current.deleteKey()
          : action === "revoke"
            ? result.current.revokeKey()
            : result.current.update({ name: "new" });
    });
    feedback.t = (key) => resolveI18nEntry(ar, key, "ar") ?? key;
    rerender("record");
    const failed = action === "conflict";
    await act(async () => {
      if (failed) deferred.reject({ status: 409, message: value });
      else deferred.resolve();
      expect(await pending).toBe(!failed);
    });
    expect(failed ? error : success).toHaveBeenCalledExactlyOnceWith({ title });
    expect(send).toHaveBeenCalledOnce();
    checkCaches();
  });

  it.each(["settings", "delete", "revoke"])(
    "retains the %s write lock while field access changes",
    async (action) => {
      const { result, rerender } = await mountDetail();
      const deferred = Promise.withResolvers<void>();
      const send = action === "settings" ? update : action === "delete" ? remove : revoke;
      send.mockReturnValueOnce(deferred.promise);
      let pending!: Promise<boolean>;
      act(() => {
        pending =
          action === "settings"
            ? result.current.update({ name: "new" })
            : action === "delete"
              ? result.current.deleteKey()
              : result.current.revokeKey();
      });
      hidden.add("integrations.expiresAt");
      rerender("record");
      hidden.clear();
      rerender("record");
      expect(result.current.isBusy).toBe(true);
      await act(async () => {
        await result.current.rotate();
        expect(await result.current.deleteKey()).toBe(false);
        expect(await result.current.update({ name: "duplicate" })).toBe(false);
        expect(await result.current.revokeKey()).toBe(false);
        deferred.resolve();
        expect(await pending).toBe(false);
      });
      expect(rotate).not.toHaveBeenCalled();
      expect(send).toHaveBeenCalledTimes(1);
      expect(success).not.toHaveBeenCalled();
      await waitFor(() => expect(result.current.isBusy).toBe(false));
    },
  );

  it("rereads a removal when the original action can no longer navigate", async () => {
    const { result, rerender } = await mountDetail();
    const deferred = Promise.withResolvers<void>();
    remove.mockReturnValueOnce(deferred.promise);
    let pending!: Promise<boolean>;
    act(() => {
      pending = result.current.deleteKey();
    });
    hidden.add("integrations.expiresAt");
    rerender("record");
    getById.mockRejectedValueOnce(Object.assign(new Error("Missing"), { status: 404 }));
    await act(async () => {
      deferred.resolve();
      expect(await pending).toBe(false);
    });
    expect(getById).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(result.current.detailError).toMatchObject({ status: 404 }));
    expect(remove).toHaveBeenCalledOnce();
    expect(success).not.toHaveBeenCalled();
  });

  it("holds a lost scope response for same-record readback after access returns", async () => {
    const { result, rerender, checkCaches } = await mountDetail();
    await waitFor(() => expect(result.current.permissions).toHaveLength(4));
    const request = Promise.withResolvers<void>();
    const refresh = Promise.withResolvers<ApiKeyDetail>();
    update.mockReturnValueOnce(request.promise);
    let pending!: Promise<boolean>;
    act(() => {
      pending = result.current.update({ scopes: "read,export" });
    });
    hidden.add("apikeys.isActive");
    rerender("record");
    hidden.clear();
    rerender("record");
    getById.mockReturnValueOnce(refresh.promise);
    await act(async () => {
      request.reject({ status: 503, message: value });
    });
    expect(getById).toHaveBeenCalledTimes(2);
    expect(result.current.isBusy).toBe(true);
    await act(async () => {
      expect(await result.current.update({ scopes: "read,print" })).toBe(false);
      refresh.resolve(active.copyWith({ scopes: "read,export" }));
      expect(await pending).toBe(false);
    });
    await waitFor(() => expect(result.current.detail?.scopes).toBe("read,export"));
    expect(update).toHaveBeenCalledOnce();
    expect(success).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    checkCaches();
  });

  it.each([
    ["", "read"],
    ["read", "read,export"],
    ["read", "export"],
    ["read,print,export", " READ , Reports.Read "],
    ["read", "read,unknown"],
  ])("rejects direct scope growth from %j to %j before writing", async (stored, scopes) => {
    getById.mockResolvedValue(active.copyWith({ scopes: stored }));
    const { result, checkCaches } = await mountDetail();
    await waitFor(() => expect(result.current.permissions).toHaveLength(4));
    await act(async () => {
      expect(await result.current.update({ scopes })).toBe(false);
    });
    expect(update).not.toHaveBeenCalled();
    expect(getById).toHaveBeenCalledOnce();
    expect(success).not.toHaveBeenCalled();
    expect(result.current.isBusy).toBe(false);
    checkCaches();
  });

  it("rejects direct edits to omitted or restricted fields before calling the repository", async () => {
    getById.mockResolvedValue(active.copyWith({ scopes: undefined, quotaResetDay: undefined }));
    hidden.add("apikeys.ipWhitelist");
    const { result } = await mountDetail();
    await waitFor(() => expect(result.current.permissions).toHaveLength(4));
    await act(async () => {
      expect(await result.current.update({ scopes: "" })).toBe(false);
      expect(await result.current.update({ name: "changed", quotaResetDay: 1 })).toBe(false);
      expect(await result.current.update({ ipWhitelist: "192.0.2.42" })).toBe(false);
    });
    expect(update).not.toHaveBeenCalled();
  });

  it("allows clearing every listed scope explicitly", async () => {
    const { result } = await mountDetail();
    await waitFor(() => expect(result.current.permissions).toHaveLength(4));
    await act(async () => {
      expect(await result.current.update({ scopes: "" })).toBe(true);
    });
    expect(update).toHaveBeenCalledExactlyOnceWith(
      "record",
      { scopes: "" },
      expect.stringMatching(/\S/),
    );
  });

  it("blocks stale scope callbacks during a catalog refresh and after withdrawal", async () => {
    const { result } = await mountDetail();
    await waitFor(() => expect(result.current.permissions).toHaveLength(4));
    const old = result.current;
    const delayed = Promise.withResolvers<{ id: string; code: string }[]>();
    catalog.mockReturnValueOnce(delayed.promise);
    act(() => {
      void old.retryPermissions();
    });
    await waitFor(() => expect(result.current.isPermissionsLoading).toBe(true));
    expect(result.current.isBusy).toBe(false);
    await act(async () => {
      expect(await old.update({ scopes: "read,export" })).toBe(false);
      expect(await result.current.update({ scopes: "read,export" })).toBe(false);
      delayed.resolve([{ id: "read", code: "read" }]);
    });
    await waitFor(() => expect(result.current.permissions).toHaveLength(1));
    await act(async () => {
      expect(await old.update({ scopes: "read,export" })).toBe(false);
      expect(await result.current.update({ scopes: "read,export" })).toBe(false);
      expect(update).not.toHaveBeenCalled();
      expect(await result.current.update({ scopes: "export,print" })).toBe(true);
    });
    expect(update).toHaveBeenCalledExactlyOnceWith(
      "record",
      { scopes: "export,print" },
      expect.stringMatching(/\S/),
    );
  });

  it("keeps unavailable stored scopes and blocks cached callbacks after a failed refresh", async () => {
    getById.mockResolvedValue(active.copyWith({ scopes: "read,Legacy.Export" }));
    const { result } = await mountDetail();
    await waitFor(() => expect(result.current.permissions).toHaveLength(4));
    const previous = result.current;
    expect(await previous.update({ scopes: "read" })).toBe(false);
    catalog.mockRejectedValueOnce(new Error("offline"));
    await act(async () => {
      await previous.retryPermissions();
    });
    await waitFor(() => expect(result.current.permissionsFailed).toBe(true));
    expect(await result.current.update({ scopes: "Legacy.Export" })).toBe(false);
    expect(await previous.update({ scopes: "Legacy.Export" })).toBe(false);
    expect(update).not.toHaveBeenCalled();
    await act(async () => {
      await result.current.retryPermissions();
    });
    await waitFor(() => expect(result.current.permissionsFailed).toBe(false));
    await act(async () => {
      expect(await result.current.update({ scopes: "Legacy.Export" })).toBe(true);
    });
    expect(update).toHaveBeenCalledExactlyOnceWith(
      "record",
      { scopes: "Legacy.Export" },
      expect.stringMatching(/\S/),
    );
  });

  it("allows a settings save while only the permission catalog refreshes", async () => {
    const { result } = await mountDetail();
    await waitFor(() => expect(result.current.permissions).toHaveLength(4));
    const delayed = Promise.withResolvers<never[]>();
    catalog.mockReturnValueOnce(delayed.promise);
    act(() => {
      void result.current.retryPermissions();
    });
    await waitFor(() => expect(result.current.isPermissionsLoading).toBe(true));
    await act(async () => {
      expect(await result.current.update({ name: "updated" })).toBe(true);
      delayed.resolve([]);
    });
    expect(update).toHaveBeenCalledExactlyOnceWith(
      "record",
      { name: "updated" },
      expect.stringMatching(/\S/),
    );
  });

  it.each([
    [{ name: "reporting" }, "apikeys.updateToast.successSettings"],
    [{ scopes: "read" }, "apikeys.updateToast.successScopes"],
  ] as const)("confirms a detail edit only after the server responds %s", async (change, title) => {
    const deferred = Promise.withResolvers<void>();
    update.mockReturnValueOnce(deferred.promise);
    const { result, checkCaches } = await mountDetail();
    let pending!: Promise<boolean>;
    await act(async () => {
      pending = result.current.update(change);
      expect(await result.current.update(change)).toBe(false);
      expect(await result.current.revokeKey()).toBe(false);
    });
    expect(update).toHaveBeenCalledExactlyOnceWith("record", change, expect.stringMatching(/\S/));
    expect(revoke).not.toHaveBeenCalled();
    expect(success).not.toHaveBeenCalled();
    expect(result.current.isUpdating).toBe(true);
    expect(result.current.savingEditor).toBe("scopes" in change ? "scopes" : "settings");
    await act(async () => {
      deferred.resolve();
      expect(await pending).toBe(true);
    });
    expect(success).toHaveBeenCalledExactlyOnceWith({ title });
    expect(result.current.isUpdating).toBe(false);
    checkCaches();
  });

  it.each(["settings", "scopes", "revoke", "delete"])(
    "rereads a conflicting %s write without replaying it or reporting success",
    async (kind) => {
      const { result, checkCaches } = await mountDetail();
      const before = result.current;
      const send = kind === "delete" ? remove : kind === "revoke" ? revoke : update;
      send.mockRejectedValueOnce({ status: 409, message: value });
      const refresh = Promise.withResolvers<ApiKeyDetail>();
      getById.mockReturnValueOnce(refresh.promise);
      let pending!: Promise<boolean>;
      await act(async () => {
        if (kind === "delete") pending = before.deleteKey();
        else if (kind === "revoke") pending = before.revokeKey();
        else if (kind === "settings") pending = before.update({ name: "new" });
        else pending = before.update({ scopes: "read,export" });
      });
      expect(getById).toHaveBeenCalledTimes(2);
      expect(result.current.isBusy).toBe(true);
      await act(async () => {
        expect(await result.current.revokeKey()).toBe(false);
        refresh.resolve(active.copyWith({ prefix: "rotated" }));
        expect(await pending).toBe(false);
      });
      await waitFor(() => expect(result.current.detail?.prefix).toBe("rotated"));
      expect(await before.revokeKey()).toBe(false);
      expect(send).toHaveBeenCalledOnce();
      expect(success).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledExactlyOnceWith({ title: "apikeys.error.conflict" });
      expect(result.current.writeNotice).toEqual({ kind, recovery: "apikeys.error.reviewCurrent" });
      checkCaches();
    },
  );

  it("drops a late conflict before readback when the workspace epoch changes", async () => {
    const { result, checkCaches } = await mountDetail();
    const deferred = Promise.withResolvers<void>();
    revoke.mockReturnValueOnce(deferred.promise);
    let pending!: Promise<boolean>;
    act(() => {
      pending = result.current.revokeKey();
    });
    scope.epoch++;
    await act(async () => {
      deferred.reject({ status: 409, message: value });
      expect(await pending).toBe(false);
    });
    expect(revoke).toHaveBeenCalledOnce();
    expect(getById).toHaveBeenCalledOnce();
    expect(success).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    checkCaches();
  });

  it.each([403, 422, 503])(
    "shows a safe error without retrying a failed write (%i)",
    async (status) => {
      update.mockRejectedValue({ status, message: value });
      const { result, checkCaches } = await mountDetail();
      await act(async () => {
        expect(await result.current.update({ scopes: "read" })).toBe(false);
      });
      expect(success).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledExactlyOnceWith({
        title: status === 503 ? "apikeys.error.unconfirmed" : "apikeys.error.rejected",
      });
      expect(update).toHaveBeenCalledOnce();
      expect(result.current.writeNotice).toEqual({
        kind: "scopes",
        recovery: status === 503 ? "apikeys.error.checkResult" : "apikeys.error.checkAccess",
      });
      checkCaches();
    },
  );

  it("prevents a same-turn edit or revoke during rotation and one-time reveal", async () => {
    const { result } = await mountDetail();
    await act(async () => {
      const pending = result.current.rotate();
      expect(await result.current.revokeKey()).toBe(false);
      await pending;
    });
    expect(result.current.rotatedKey).toBe(value);
    await act(async () => {
      expect(await result.current.update({ name: "blocked" })).toBe(false);
    });
    expect(update).not.toHaveBeenCalled();
    expect(revoke).not.toHaveBeenCalled();
  });

  it("locks edits through the detail readback and rejects callbacks from a previous scope list", async () => {
    const { result } = await mountDetail();
    const before = result.current;
    const delayed = Promise.withResolvers<ApiKeyDetail>();
    getById.mockReturnValueOnce(delayed.promise);
    let pending!: Promise<boolean>;
    await act(async () => {
      pending = result.current.update({ scopes: "read,export" });
    });
    expect(getById).toHaveBeenCalledTimes(2);
    expect(result.current.isBusy).toBe(true);
    expect(result.current.savingEditor).toBeNull();
    await act(async () => {
      expect(await result.current.update({ scopes: "read,print" })).toBe(false);
      expect(await result.current.revokeKey()).toBe(false);
      delayed.resolve(active.copyWith({ scopes: "read,export" }));
      expect(await pending).toBe(true);
    });
    await waitFor(() => expect(result.current.detail?.scopes).toBe("read,export"));
    expect(result.current.isBusy).toBe(false);
    await act(async () => {
      expect(await before.update({ scopes: "read,print" })).toBe(false);
    });
    expect(update).toHaveBeenCalledExactlyOnceWith(
      "record",
      { scopes: "read,export" },
      expect.stringMatching(/\S/),
    );
    expect(revoke).not.toHaveBeenCalled();
  });

  it("keeps previous activity filters out of the next workspace's query keys", async () => {
    const { result, rerender, client } = await mountDetail();
    const first = result.current;
    act(() => {
      first.handleActivityFilterChange({ endpoint: "/first-only", statusCode: 429 });
      first.handleActivitySortChange("requestedAt", false);
      first.handleActivityPageChange(3);
    });
    expect(result.current.activityParams).toMatchObject({ endpoint: "/first-only", page: 3 });

    const next = Promise.withResolvers<ApiKeyDetail>();
    getById.mockReturnValueOnce(next.promise);
    scope.tenantScope = "two";
    scope.epoch++;
    rerender("record");
    const queries = () =>
      client
        .getQueryCache()
        .findAll({ queryKey: ["apikey-activity", "record"] })
        .filter(({ queryKey }) => queryKey.at(-1) === "two")
        .map(({ queryKey }) => queryKey[2]);
    const defaults = { page: 1, pageSize: 50 };
    expect(queries()).toEqual([defaults]);
    await act(async () => {
      next.resolve(active);
    });
    await waitFor(() => expect(result.current.detail).toBeDefined());
    act(() => {
      first.handleActivityFilterChange({ endpoint: "/late" });
      first.handleActivitySortChange("statusCode", true);
      first.handleActivityPageChange(7);
    });
    expect(result.current.activityParams).toEqual(defaults);
    expect(queries()).toEqual([defaults]);
  });

  it("waits for this visit's stats before inferring first use from cached zeros", async () => {
    const { wrapper, client } = setup();
    const queryKey = ["apikey-stats", "record", "one"];
    const zero = { totalHits: 0 };
    client.setQueryData(queryKey, zero);
    const { result, unmount } = renderHook(() => useApiKeyDetailViewModel("record"), { wrapper });
    const online = onlineManager.isOnline();
    try {
      await waitFor(() => expect(result.current.detail).toBeDefined());
      expect(result.current.stats).toEqual(zero);
      expect(result.current.statsSettled).toBe(false);
      getStats.mockResolvedValue(zero);
      await act(async () => {
        await client.invalidateQueries({ queryKey });
      });
      await waitFor(() => expect(result.current.statsSettled).toBe(true));

      const pending = Promise.withResolvers<{ totalHits: number }>();
      getStats.mockReturnValueOnce(pending.promise);
      act(() => {
        void client.invalidateQueries({ queryKey });
      });
      await waitFor(() => expect(result.current.statsSettled).toBe(false));
      expect(result.current.isStatsLoading).toBe(false);
      await act(async () => pending.resolve(zero));
      await waitFor(() => expect(result.current.statsSettled).toBe(true));

      act(() => {
        onlineManager.setOnline(false);
        void client.invalidateQueries({ queryKey });
      });
      await waitFor(() => expect(client.getQueryState(queryKey)?.fetchStatus).toBe("paused"));
      await waitFor(() => expect(result.current.statsSettled).toBe(false));
      expect(result.current.stats).toEqual(zero);
      expect(result.current.isStatsLoading).toBe(false);
    } finally {
      unmount();
      client.clear();
      onlineManager.setOnline(online);
    }
  });

  it("refreshes usage limits only for the edited key and tenant", async () => {
    const { result, client } = await mountDetail();
    const stats = ["apikey-stats", "record", "one"];
    const unrelated = ["apikey-stats", "record", "two"];
    client.setQueryData(unrelated, { monthlyQuota: 800 });
    const before = client.getQueryState(stats)!.dataUpdateCount;
    await act(async () => {
      expect(await result.current.update({ monthlyQuota: 500 })).toBe(true);
    });
    await waitFor(() =>
      expect(client.getQueryState(stats)!.dataUpdateCount).toBeGreaterThan(before),
    );
    expect(client.getQueryState(unrelated)?.isInvalidated).toBe(false);
  });

  it("does not report a confirmed change from a previous workspace while rereading", async () => {
    const { result, rerender } = await mountDetail();
    const delayed = Promise.withResolvers<ApiKeyDetail>();
    getById.mockReturnValueOnce(delayed.promise);
    let pending!: Promise<boolean>;
    await act(async () => {
      pending = result.current.update({ name: "updated" });
    });
    expect(getById).toHaveBeenCalledTimes(2);
    scope.tenantScope = "two";
    scope.epoch++;
    rerender("record");
    await act(async () => {
      delayed.resolve(active.copyWith({ name: "updated" }));
      expect(await pending).toBe(false);
    });
    expect(success).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    expect(result.current.isBusy).toBe(false);
  });

  it("retries only the read after an accepted write and failed detail refresh", async () => {
    const { result } = await mountDetail();
    const before = result.current;
    getById.mockRejectedValueOnce(Object.assign(new Error("Unavailable"), { status: 503 }));
    await act(async () => {
      expect(await before.update({ name: "renamed" })).toBe(true);
    });
    await waitFor(() => expect(result.current.detailError).toBeTruthy());
    expect(success).toHaveBeenCalledOnce();
    expect(error).not.toHaveBeenCalled();
    expect(await before.update({ name: "stale" })).toBe(false);
    getById.mockResolvedValueOnce(active.copyWith({ name: "renamed" }));
    await act(async () => {
      await result.current.retryDetail();
    });
    await waitFor(() => expect(result.current.detail?.name).toBe("renamed"));
    expect(getById).toHaveBeenCalledTimes(3);
    expect(update).toHaveBeenCalledExactlyOnceWith(
      "record",
      { name: "renamed" },
      expect.stringMatching(/\S/),
    );
  });

  it("drops a late removal result when navigating away and back", async () => {
    const deferred = Promise.withResolvers<void>();
    remove.mockReturnValueOnce(deferred.promise);
    const { result, rerender } = await mountDetail();
    let pending!: Promise<boolean>;
    act(() => {
      pending = result.current.deleteKey();
    });
    expect(remove).toHaveBeenCalledExactlyOnceWith("record", expect.stringMatching(/\S/));
    rerender("other");
    rerender("record");
    await act(async () => {
      deferred.resolve();
      expect(await pending).toBe(false);
    });
    expect(success).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it("prevents writes without the current permission or after a workspace change", async () => {
    const { result, rerender } = await mountDetail();
    const previous = result.current;
    scope.allowed = false;
    rerender("record");
    await act(async () => {
      await previous.update({ name: "another" });
      await result.current.revokeKey();
      await result.current.deleteKey();
    });
    scope.allowed = true;
    rerender("record");
    scope.epoch++;
    await act(async () => {
      await result.current.revokeKey();
    });
    expect(update).not.toHaveBeenCalled();
    expect(revoke).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("retries failed custom values against the issued ID without a second POST or reveal", async () => {
    const { submit, result, refetch, checkCaches } = mountCreate();
    saveValues.mockRejectedValueOnce(new Error("invalid custom value"));
    await act(async () => {
      await expect(submit("wrong")).rejects.toThrow("invalid custom value");
    });
    expect(result.current.vm.isCreateModalOpen).toBe(true);
    expect(result.current.generatedKey).toBe(value);
    expect(operationSuccess).not.toHaveBeenCalled();
    act(() => result.current.clearGeneratedKey());
    await act(async () => {
      await submit("fixed");
    });
    expect(create).toHaveBeenCalledOnce();
    expect(saveValues).toHaveBeenCalledTimes(2);
    expect(saveValues).toHaveBeenLastCalledWith("integrations.api-key", issued.id, {
      label: "fixed",
    });
    expect(refetch).toHaveBeenCalledOnce();
    expect(operationSuccess).toHaveBeenCalledOnce();
    expect(result.current.vm.isCreateModalOpen).toBe(false);
    expect(result.current.generatedKey).toBeNull();
    checkCaches();
  });

  it.each([undefined, null, "", "  ", 0, -1, "3.5", "1e2", 2147483647])(
    "rejects an implicit or invalid lifetime (%s) before issuance",
    async (expiryDays) => {
      const { submit } = mountCreate();
      await act(async () => {
        await expect(submit("unissued", { expiryDays })).rejects.toThrow();
      });
      expect(create).not.toHaveBeenCalled();
      expect(saveValues).not.toHaveBeenCalled();
    },
  );

  it("preserves zero limits, normalizes expiry, and blocks changed key settings on retry", async () => {
    const { submit, result } = mountCreate();
    saveValues.mockRejectedValueOnce(new Error("invalid custom value"));
    const fields = { scopes: ["read"], expiryDays: "30", rateLimitPerMinute: 0, monthlyQuota: "" };
    await act(async () => {
      await expect(submit("wrong", fields)).rejects.toThrow("invalid custom value");
    });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        scopes: "read",
        expiryDays: 30,
        rateLimitPerMinute: 0,
        monthlyQuota: null,
      }),
      expect.stringMatching(/\S/),
    );
    act(() => result.current.clearGeneratedKey());
    await act(async () => {
      for (const changed of [
        { name: "changed" },
        { scopes: ["write"] },
        { expiryDays: "" },
        { rateLimitPerMinute: null },
        { monthlyQuota: 0 },
        { description: "changed" },
        { ipWhitelist: "192.0.2.1" },
      ]) {
        await expect(submit("fixed", { ...fields, ...changed })).rejects.toThrow(
          "apikeys.keyAlreadyIssued",
        );
      }
    });
    expect(saveValues).toHaveBeenCalledOnce();
    await act(async () => {
      const first = submit("fixed", { expiryDays: 30, rateLimitPerMinute: "0" });
      await expect(submit("duplicate", fields)).rejects.toMatchObject({ name: "AbortError" });
      await first;
    });
    expect(create).toHaveBeenCalledOnce();
    expect(saveValues).toHaveBeenCalledTimes(2);
    expect(saveValues).toHaveBeenLastCalledWith("integrations.api-key", issued.id, {
      label: "fixed",
    });
  });

  it("drops the retry ID on dismissal and on successful submission", async () => {
    const { submit, result } = mountCreate();
    saveValues.mockRejectedValueOnce(new Error("invalid custom value"));
    await act(async () => {
      await expect(submit("wrong")).rejects.toThrow("invalid custom value");
    });
    act(() => result.current.clearGeneratedKey());
    act(() => result.current.vm.setIsCreateModalOpen(false));
    for (const id of ["next", "after-success"]) {
      act(() => result.current.vm.setIsCreateModalOpen(true));
      create.mockResolvedValueOnce({ ...issued, id });
      await act(async () => {
        await submit("new", { expiryDays: "never", monthlyQuota: 0 });
      });
      expect(result.current.generatedKey).toBe(value);
      expect(saveValues).toHaveBeenLastCalledWith("integrations.api-key", id, { label: "new" });
      expect(result.current.vm.isCreateModalOpen).toBe(false);
      act(() => result.current.clearGeneratedKey());
    }
    expect(create).toHaveBeenCalledTimes(3);
    expect(create).toHaveBeenLastCalledWith(
      expect.objectContaining({ expiryDays: null, monthlyQuota: 0 }),
      expect.stringMatching(/\S/),
    );
  });

  it("ignores dismissal while issuing, including before the loading render, and still saves metadata", async () => {
    const { submit, result, checkCaches } = mountCreate();
    const deferred = Promise.withResolvers<typeof issued>();
    create.mockReturnValueOnce(deferred.promise);
    let pending!: Promise<void>;
    act(() => {
      pending = submit("retained");
      result.current.vm.setIsCreateModalOpen(false);
    });
    expect(result.current.vm.isCreateModalOpen).toBe(true);
    expect(result.current.vm.isCreating).toBe(true);
    act(() => result.current.vm.setIsCreateModalOpen(false));
    expect(result.current.vm.isCreateModalOpen).toBe(true);
    await act(async () => {
      deferred.resolve(issued);
      await pending;
    });
    expect(saveValues).toHaveBeenCalledExactlyOnceWith("integrations.api-key", issued.id, {
      label: "retained",
    });
    expect(operationSuccess).toHaveBeenCalledOnce();
    expect(result.current.vm.isCreateModalOpen).toBe(false);
    expect(result.current.generatedKey).toBe(value);
    checkCaches();
  });

  it.each(["epoch", "grant", "tenant"])(
    "requires a fresh form after a failed PUT and a change of %s",
    async (change) => {
      const { submit, result, rerender } = mountCreate();
      saveValues.mockRejectedValueOnce(new Error("invalid custom value"));
      await act(async () => {
        await expect(submit("wrong")).rejects.toThrow("invalid custom value");
      });
      act(() => result.current.clearGeneratedKey());
      const stale = result.current.vm;
      if (change === "epoch") scope.epoch++;
      if (change === "grant") scope.allowed = false;
      if (change === "tenant") scope.tenantScope = "two";
      rerender();
      expect(result.current.vm.isCreateModalOpen).toBe(false);
      if (change === "grant") {
        scope.allowed = true;
        rerender();
      }
      expect(result.current.vm.isCreateModalOpen).toBe(false);
      await expect(stale.createItem(request)).rejects.toMatchObject({ name: "AbortError" });
      await expect(submit("old")).rejects.toMatchObject({ name: "AbortError" });
      expect(create).toHaveBeenCalledOnce();
      expect(saveValues).toHaveBeenCalledOnce();
      act(() => result.current.vm.setIsCreateModalOpen(true));
      expect(result.current.vm.isCreateModalOpen).toBe(true);
      create.mockResolvedValueOnce({ ...issued, id: "after-switch" });
      await act(async () => {
        await submit("new");
      });
      expect(create).toHaveBeenCalledTimes(2);
      expect(saveValues).toHaveBeenLastCalledWith("integrations.api-key", "after-switch", {
        label: "new",
      });
    },
  );

  it("returns only the owner ID to CRUD for custom fields, then discards the reveal", async () => {
    const { result, checkCaches } = mountCreate();
    await act(async () => {
      expect(await result.current.vm.createItem(request)).toEqual({ id: issued.id });
    });
    expect(result.current.generatedKey).toBe(value);
    act(() => result.current.clearGeneratedKey());
    expect(result.current.generatedKey).toBeNull();
    checkCaches();
  });

  it.each(["unavailable", "malformed"])(
    "blocks another Save after an unconfirmed create (%s) until the form is dismissed",
    async (reason) => {
      if (reason === "unavailable") create.mockRejectedValueOnce({ status: 503, message: value });
      else create.mockResolvedValueOnce({ id: "", plainTextKey: value });
      const { result, submit, checkCaches } = mountCreate();

      await act(async () => {
        await expect(submit("first")).rejects.toThrow("apikeys.issuanceUnconfirmed");
        await expect(submit("again")).rejects.toThrow("apikeys.issuanceUnconfirmed");
      });
      expect(create).toHaveBeenCalledOnce();
      expect(saveValues).not.toHaveBeenCalled();
      expect(result.current.generatedKey).toBeNull();
      expect(result.current.vm.isCreating).toBe(false);
      act(() => result.current.vm.setIsCreateModalOpen(false));
      expect(result.current.vm.isCreateModalOpen).toBe(false);
      act(() => result.current.vm.setIsCreateModalOpen(true));
      await act(async () => {
        await submit("new");
      });
      expect(create).toHaveBeenCalledTimes(2);
      expect(saveValues).toHaveBeenCalledOnce();
      checkCaches();
    },
  );

  it("lets a corrected form through after an explicit validation rejection", async () => {
    create.mockRejectedValueOnce({ status: 422 });
    const { submit } = mountCreate();
    await act(async () => {
      await expect(submit("first")).rejects.toThrow("apikeys.createRejected");
      await submit("corrected", { name: "corrected" });
    });
    expect(create).toHaveBeenCalledTimes(2);
    expect(saveValues).toHaveBeenCalledOnce();
  });

  it.each(["unavailable", "malformed"])(
    "does not rotate again after an unknown outcome (%s) without a separate acknowledgement",
    async (reason) => {
      if (reason === "unavailable") rotate.mockRejectedValueOnce({ status: 503, message: value });
      else rotate.mockResolvedValueOnce({ id: "record", plainTextKey: " " });
      const { result, checkCaches } = await mountDetail();
      await act(async () => {
        await result.current.rotate();
        await result.current.rotate();
      });
      expect(rotate).toHaveBeenCalledOnce();
      expect(result.current.rotatedKey).toBeNull();
      expect(result.current.isRotating).toBe(false);
      expect(result.current.rotationUnconfirmed).toBe(true);
      act(() => result.current.acknowledgeRotation());
      expect(rotate).toHaveBeenCalledOnce();
      expect(result.current.rotationUnconfirmed).toBe(false);
      await act(async () => {
        await result.current.rotate();
      });
      expect(rotate).toHaveBeenCalledTimes(2);
      expect(result.current.rotatedKey).toBe(value);
      checkCaches();
    },
  );

  it("discards uncertainty when create permission loss closes the form", async () => {
    create.mockRejectedValueOnce({ status: 503 });
    const { result, submit, rerender } = mountCreate();
    await act(async () => {
      await expect(submit("first")).rejects.toThrow("apikeys.issuanceUnconfirmed");
    });
    scope.allowed = false;
    rerender();
    expect(result.current.vm.isCreateModalOpen).toBe(false);
    scope.allowed = true;
    rerender();
    act(() => result.current.vm.setIsCreateModalOpen(true));
    await act(async () => {
      await submit("fresh form");
    });
    expect(create).toHaveBeenCalledTimes(2);
    expect(saveValues).toHaveBeenCalledOnce();
  });

  it("does not let a stale acknowledgement clear a later uncertainty", async () => {
    rotate.mockRejectedValue({ status: 503 });
    const { result, rerender } = await mountDetail();
    await act(async () => {
      await result.current.rotate();
    });
    const first = result.current.acknowledgeRotation;
    act(first);
    await act(async () => {
      await result.current.rotate();
    });
    act(first);
    await act(async () => {
      await result.current.rotate();
    });
    expect(result.current.rotationUnconfirmed).toBe(true);
    expect(rotate).toHaveBeenCalledTimes(2);
    scope.epoch++;
    rerender("record");
    expect(result.current.rotationUnconfirmed).toBe(false);
  });
  it("rejects an unconfirmed create without exposing raw errors or replaying it", async () => {
    create.mockRejectedValue({ message: value, details: issued });
    const { result, checkCaches } = mountCreate();
    await act(async () => {
      await expect(result.current.vm.createItem(request)).rejects.toThrow(
        "apikeys.issuanceUnconfirmed",
      );
    });
    expect(create).toHaveBeenCalledTimes(1);
    expect(result.current.generatedKey).toBeNull();
    checkCaches();
  });

  it.each([
    [422, "apikeys.createRejected"],
    [503, "apikeys.issuanceUnconfirmed"],
  ])(
    "gives the form and toast the same safe message after create HTTP %i",
    async (status, description) => {
      create.mockRejectedValue({ status, message: value, details: issued });
      const { result, checkCaches } = mountCreate();
      await act(async () => {
        await expect(result.current.vm.createItem(request)).rejects.toEqual(new Error(description));
      });
      expect(error).toHaveBeenCalledExactlyOnceWith({ title: "common.error", description });
      expect(create).toHaveBeenCalledOnce();
      expect(result.current.generatedKey).toBeNull();
      checkCaches();
    },
  );

  it("keeps malformed create success unconfirmed", async () => {
    create.mockResolvedValue({ id: "", plainTextKey: value });
    const { result, checkCaches } = mountCreate();
    await act(async () => {
      await expect(result.current.vm.createItem(request)).rejects.toThrow(
        "apikeys.issuanceUnconfirmed",
      );
    });
    expect(error).toHaveBeenCalledExactlyOnceWith({
      title: "common.error",
      description: "apikeys.issuanceUnconfirmed",
    });
    expect(result.current.generatedKey).toBeNull();
    checkCaches();
  });

  it("discards a late validation rejection after scope loss without a form message or toast", async () => {
    create.mockRejectedValue({ status: 422, message: value, details: issued });
    const { result, checkCaches } = mountCreate();
    await act(async () => {
      const pending = result.current.vm.createItem(request);
      scope.epoch++;
      await expect(pending).rejects.toMatchObject({ name: "AbortError", message: "" });
    });
    expect(error).not.toHaveBeenCalled();
    checkCaches();
  });

  it("ignores a late creation even before the new epoch renders", async () => {
    const { result, checkCaches } = mountCreate();
    await act(async () => {
      const pending = result.current.vm.createItem(request);
      scope.epoch++;
      await expect(pending).rejects.toMatchObject({ name: "AbortError", message: "" });
    });
    expect(result.current.generatedKey).toBeNull();
    expect(error).not.toHaveBeenCalled();
    checkCaches();
  });

  it("rotates the route ID once, clears on scope change and ignores stale callbacks", async () => {
    const { result, rerender, checkCaches } = await mountDetail();
    const previous = result.current.rotate;
    await act(async () => {
      await Promise.all([previous(), previous()]);
    });
    expect(rotate).toHaveBeenCalledExactlyOnceWith("record", expect.stringMatching(/\S/));
    expect(result.current.rotatedKey).toBe(value);
    scope.tenantScope = "two";
    rerender("record");
    expect(result.current.rotatedKey).toBeNull();
    expect(result.current.rotationReceiptLost).toBe(false);
    await act(async () => {
      await previous();
    });
    expect(rotate).toHaveBeenCalledTimes(1);
    checkCaches();
  });

  it("discards a late rotation after changing detail and returning", async () => {
    const { result, rerender, checkCaches } = await mountDetail();
    const deferred = Promise.withResolvers<typeof issued>();
    rotate.mockReturnValue(deferred.promise);
    act(() => {
      void result.current.rotate();
    });
    rerender("other");
    rerender("record");
    await act(async () => {
      deferred.resolve(issued);
    });
    expect(result.current.rotatedKey).toBeNull();
    expect(result.current.isRotating).toBe(false);
    checkCaches();
  });

  it.each([
    { isActive: false },
    { revokedAt: "2025-01-02T00:00:00Z" },
    { expiresAt: "2025-01-02T00:00:00Z" },
    { expiresAt: "invalid" },
  ])("blocks invalid lifecycle metadata %o", async (updates) => {
    getById.mockResolvedValue(active.copyWith(updates));
    const { result } = await mountDetail();
    await act(async () => {
      await result.current.rotate();
    });
    expect(rotate).not.toHaveBeenCalled();
  });

  it("treats expiry in flight as an unconfirmed rotation without retrying or revealing", async () => {
    const expiry = Date.now() + 60000;
    getById.mockResolvedValue(active.copyWith({ expiresAt: new Date(expiry).toISOString() }));
    const { result, checkCaches } = await mountDetail();
    const deferred = Promise.withResolvers<typeof issued>();
    rotate.mockReturnValueOnce(deferred.promise);
    let pending!: ReturnType<typeof result.current.rotate>;
    act(() => {
      pending = result.current.rotate();
    });
    using _now = vi.spyOn(Date, "now").mockReturnValue(expiry);
    await act(async () => {
      deferred.resolve(issued);
      await pending;
    });
    expect(error).toHaveBeenCalledExactlyOnceWith({
      title: "common.error",
      description: "apikeys.rotate.unconfirmed",
    });
    expect(rotate).toHaveBeenCalledOnce();
    expect(result.current.rotatedKey).toBeNull();
    checkCaches();
  });

  it("catches up on return from a suspended tab without waiting for the stats poll", async () => {
    vi.useFakeTimers();
    try {
      const cutoff = Date.now() + 60_000;
      getById.mockResolvedValue(active.copyWith({ expiresAt: new Date(cutoff).toISOString() }));
      const { wrapper } = setup();
      const { result, unmount } = renderHook(() => useApiKeyDetailViewModel("record"), { wrapper });
      await act(() => vi.advanceTimersByTimeAsync(10));
      expect(result.current.lifecycleStatus).toBe("active");
      vi.setSystemTime(cutoff);
      act(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      expect(result.current.lifecycleStatus).toBe("expired");
      expect(getById).toHaveBeenCalledTimes(1);
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("retires an idle detail and its one-time rotation receipt without refetching", async () => {
    vi.useFakeTimers();
    try {
      const cutoff = Date.now() + 10_000;
      getById.mockResolvedValue(active.copyWith({ expiresAt: new Date(cutoff).toISOString() }));
      const { wrapper, checkCaches } = setup();
      const { result, unmount } = renderHook(() => useApiKeyDetailViewModel("record"), { wrapper });
      await act(() => vi.advanceTimersByTimeAsync(10));
      expect(result.current.lifecycleStatus).toBe("active");
      await act(async () => {
        await result.current.rotate();
        await vi.advanceTimersByTimeAsync(10);
      });
      expect(result.current.rotatedKey).toBe(value);
      const reads = getById.mock.calls.length;
      await act(() => vi.advanceTimersByTimeAsync(cutoff - Date.now()));
      expect(result.current.lifecycleStatus).toBe("expired");
      expect(result.current.rotatedKey).toBeNull();
      expect(getById).toHaveBeenCalledTimes(reads);
      expect(rotate).toHaveBeenCalledTimes(1);
      checkCaches();
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("expires a detail record at the same instant as its rotation eligibility", () => {
    const expiresAt = "2030-01-02T00:00:00.000Z";
    const cutoff = Date.parse(expiresAt);
    using now = vi.spyOn(Date, "now").mockReturnValue(cutoff - 1);
    const detail = active.copyWith({ expiresAt });
    expect(detail.status).toBe("active");
    expect(detail.isExpired).toBe(false);

    now.mockReturnValue(cutoff);
    expect(detail.status).toBe("expired");
    expect(detail.isExpired).toBe(true);
    expect(active.copyWith({ expiresAt: undefined }).status).toBe("unknown");
    expect(active.copyWith({ expiresAt: "invalid" }).isExpired).toBe(false);
  });

  it.each([{ name: "New name" }, { scopes: "read" }])(
    "blocks a saved editor callback at the expiry instant without sending %o",
    async (patch) => {
      const cutoff = Date.now() + 60_000;
      getById.mockResolvedValue(
        active.copyWith({ expiresAt: new Date(cutoff).toISOString(), scopes: "read,export" }),
      );
      const { result, checkCaches } = await mountDetail();
      await waitFor(() => expect(result.current.permissions).toHaveLength(4));
      expect(result.current.lifecycleStatus).toBe("active");
      const save = result.current.update;

      using _now = vi.spyOn(Date, "now").mockReturnValue(cutoff);
      await act(async () => {
        expect(await save(patch)).toBe(false);
      });
      expect(update).not.toHaveBeenCalled();
      expect(success).not.toHaveBeenCalled();
      checkCaches();
    },
  );

  it("checks expiry again at dispatch", async () => {
    const expiry = Date.now() + 60000;
    getById.mockResolvedValue(active.copyWith({ expiresAt: new Date(expiry).toISOString() }));
    const { result } = await mountDetail();
    using _now = vi.spyOn(Date, "now").mockReturnValue(expiry);
    await act(async () => {
      await result.current.rotate();
    });
    expect(rotate).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith(
      expect.objectContaining({ description: "apikeys.rotate.rejected" }),
    );
  });

  it("does not issue or rotate without grants", async () => {
    scope.allowed = false;
    const { result, wrapper } = await mountDetail();
    const list = renderHook(() => useApiKeysViewModel(false), { wrapper });
    await act(async () => {
      await result.current.rotate();
      await expect(list.result.current.vm.createItem(request)).rejects.toThrow();
    });
    expect(rotate).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it.each([
    null,
    { id: " ", plainTextKey: value },
    { id: "record", plainTextKey: " " },
    { id: 1, plainTextKey: value },
  ])("discards malformed rotation result %o", async (response) => {
    rotate.mockResolvedValue(response);
    const { result, checkCaches } = await mountDetail();
    await act(async () => {
      await result.current.rotate();
    });
    expect(result.current.rotatedKey).toBeNull();
    expect(error).toHaveBeenCalledWith(
      expect.objectContaining({ description: "apikeys.rotate.unconfirmed" }),
    );
    checkCaches();
  });

  it("keeps the one-time reveal until dismissal during a paused read and never restores it", async () => {
    const { result, checkCaches, unmount } = await mountDetail();
    const online = onlineManager.isOnline();
    rotate.mockImplementationOnce(async () => {
      onlineManager.setOnline(false);
      return issued;
    });
    try {
      await act(async () => {
        await result.current.rotate();
      });
      await waitFor(() => expect(result.current.detailPaused).toBe(true));
      expect(result.current.rotatedKey === issued.plainTextKey).toBe(true);
      checkCaches();
      act(result.current.clearRotatedKey);
      expect(result.current.rotatedKey).toBeNull();
      act(() => onlineManager.setOnline(true));
      await waitFor(() => expect(result.current.isBusy).toBe(false));
      expect(getById).toHaveBeenCalledTimes(2);
      expect(result.current.rotatedKey).toBeNull();
      expect(rotate).toHaveBeenCalledOnce();
      checkCaches();
    } finally {
      unmount();
      onlineManager.setOnline(online);
    }
  });

  it("resumes only the metadata read after a conflict, disconnect and failed refresh", async () => {
    const { result, checkCaches, unmount } = await mountDetail();
    const previous = result.current;
    const online = onlineManager.isOnline();
    const refresh = Promise.withResolvers<ApiKeyDetail>();
    rotate.mockImplementationOnce(async () => {
      onlineManager.setOnline(false);
      throw { status: 409, details: { statusCode: 409, errorCode: "ENTITY_CONCURRENCY_CONFLICT" } };
    });
    getById.mockReturnValueOnce(refresh.promise);
    try {
      await act(async () => {
        await previous.rotate();
      });
      await waitFor(() => expect(result.current.detailPaused).toBe(true));
      expect(result.current.verifyingDetail).toBe(true);
      expect(result.current.isBusy).toBe(true);
      expect(getById).toHaveBeenCalledOnce();
      await act(async () => {
        await previous.rotate();
        expect(await previous.revokeKey()).toBe(false);
        onlineManager.setOnline(true);
      });
      await waitFor(() => expect(getById).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(result.current.detailPaused).toBe(false));
      expect(result.current.verifyingDetail).toBe(true);
      refresh.reject({ status: 503 });
      await waitFor(() => expect(result.current.detailError).toMatchObject({ status: 503 }));
      getById.mockResolvedValueOnce(
        active.copyWith({ revokedAt: "2026-01-01T00:00:00Z", isActive: false }),
      );
      await act(async () => {
        await result.current.retryDetail();
      });
      await waitFor(() => expect(result.current.lifecycleStatus).toBe("revoked"));
      expect(result.current.verifyingDetail).toBe(false);
      expect(result.current.rotatedKey).toBeNull();
      expect(rotate).toHaveBeenCalledOnce();
      expect(revoke).not.toHaveBeenCalled();
      expect(getById).toHaveBeenCalledTimes(3);
      checkCaches();
    } finally {
      unmount();
      onlineManager.setOnline(online);
    }
  });

  it.each([
    [409, { statusCode: 409, errorCode: "ENTITY_CONCURRENCY_CONFLICT" }, true],
    [409, { code: "idempotency.non_replayable_secret" }, false],
    [409, { statusCode: 409, errorCode: "OPERATION_CONFLICT" }, false],
    [409, { statusCode: 503, errorCode: "ENTITY_CONCURRENCY_CONFLICT" }, false],
    [503, { statusCode: 409, errorCode: "ENTITY_CONCURRENCY_CONFLICT" }, false],
    [503, { statusCode: 503, errorCode: "ApiKey.QuotaUnavailable" }, false],
  ] as const)(
    "distinguishes a rotation conflict from an uncertain result (%i, %o)",
    async (status, details, conflict) => {
      rotate.mockRejectedValueOnce({
        status,
        details: { ...details, message: value },
        message: value,
      });
      const { result, checkCaches } = await mountDetail();
      await act(async () => {
        await result.current.rotate();
      });
      expect(result.current.rotatedKey).toBeNull();
      expect(result.current.rotationUnconfirmed).toBe(!conflict);
      expect(error).toHaveBeenCalledExactlyOnceWith({
        title: "common.error",
        description: conflict ? "apikeys.rotate.changed" : "apikeys.rotate.unconfirmed",
      });
      expect(rotate).toHaveBeenCalledOnce();
      expect(getById).toHaveBeenCalledTimes(2);
      checkCaches();
    },
  );

  it.each([
    [422, "apikeys.rotate.rejected"],
    [503, "apikeys.rotate.unconfirmed"],
  ])("refreshes metadata after HTTP %i without a retry", async (status, description) => {
    rotate.mockRejectedValue({ status, message: value, details: issued });
    const { result, checkCaches } = await mountDetail();
    await act(async () => {
      await result.current.rotate();
    });
    expect(result.current.rotatedKey).toBeNull();
    expect(error).toHaveBeenCalledWith(expect.objectContaining({ description }));
    expect(rotate).toHaveBeenCalledTimes(1);
    expect(getById).toHaveBeenCalledTimes(2);
    checkCaches();
  });
  it.each([true, false])("restores focus only for an open retry form (open=%s)", async (open) => {
    function host(formOpen: boolean, key: string | null) {
      return (
        <ApiKeyCreationHost formOpen={formOpen} generatedKey={key} onClose={() => {}}>
          <form onSubmit={(event) => event.preventDefault()}>
            <Button type="submit">Save</Button>
          </form>
        </ApiKeyCreationHost>
      );
    }
    const screen = render(host(true, null));
    const save = screen.getByRole("button", { name: "Save" });
    fireEvent.click(save);
    screen.rerender(host(open, value));
    const panel = screen.getByRole("dialog");
    expect(panel.contains(document.activeElement)).toBe(true);
    const focus = vi.spyOn(save, "focus");
    screen.rerender(host(open, null));
    // Radix schedules close-autofocus during FocusScope cleanup.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(focus).toHaveBeenCalledTimes(open ? 1 : 0);
    screen.unmount();
  });

  it.each(["done", "escape"])("restores keyboard focus after rotation via %s", async (method) => {
    const { wrapper, checkCaches } = setup();
    const focus = vi.fn();
    function Receipt() {
      const vm = useApiKeyDetailViewModel("record");
      return (
        <>
          <Button disabled={!vm.detail} onClick={() => void vm.rotate()}>
            Rotate
          </Button>
          <RotateKeyDialog
            rotatedKey={vm.rotatedKey}
            onClose={vm.clearRotatedKey}
            restoreFocus={focus}
          />
        </>
      );
    }
    const screen = render(<Receipt />, { wrapper });
    const rotateButton = screen.getByRole("button", { name: "Rotate" });
    await waitFor(() => expect(rotateButton.hasAttribute("disabled")).toBe(false));
    rotateButton.focus();
    fireEvent.click(rotateButton);
    const done = await screen.findByText("common.done");
    if (method === "escape") fireEvent.keyDown(done, { key: "Escape" });
    else fireEvent.click(done);

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(focus).toHaveBeenCalledOnce());
    expect(screen.queryByText(value)).toBeNull();
    expect(rotate).toHaveBeenCalledOnce();
    checkCaches();
    screen.unmount();
  });

  it.each(["create", "rotate"])(
    "masks the %s value by default, toggles reveal, copies with fallback, and resets on change",
    async (operation) => {
      const close = vi.fn();
      const writeText = vi
        .fn()
        .mockRejectedValueOnce(new Error("blocked"))
        .mockResolvedValue(undefined);
      const prevClipboard = navigator.clipboard;
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText },
        configurable: true,
      });
      try {
        const renderDialog = (keyVal: string) =>
          operation === "create" ? (
            <GeneratedKeyDialog generatedKey={keyVal} onClose={close} />
          ) : (
            <RotateKeyDialog rotatedKey={keyVal} onClose={close} restoreFocus={vi.fn()} />
          );
        const screen = render(renderDialog(value));
        const secret = screen.getByLabelText("apikeys.plainKeyLabel");
        expect(secret.getAttribute("dir")).toBe("ltr");
        expect(secret.getAttribute("data-revealed")).toBe("false");
        expect(secret.textContent).not.toContain(value);

        const toggle = screen.getByRole("button", { name: "apikeys.vault.show" });
        expect(toggle.getAttribute("aria-pressed")).toBe("false");
        fireEvent.click(toggle);
        expect(secret.getAttribute("data-revealed")).toBe("true");
        expect(secret.textContent).toBe(value);

        fireEvent.click(screen.getByRole("button", { name: "apikeys.vault.hide" }));
        expect(secret.getAttribute("data-revealed")).toBe("false");
        expect(secret.textContent).not.toContain(value);

        const copyButton = screen.getByRole("button", { name: "apikeys.vault.copy" });
        fireEvent.click(copyButton);
        await waitFor(() => expect(screen.getByText("apikeys.vault.failed")).toBeTruthy());
        fireEvent.click(copyButton);
        await waitFor(() =>
          expect(screen.getByRole("button", { name: "apikeys.vault.copied" })).toBeTruthy(),
        );
        expect(writeText).toHaveBeenCalledWith(value);

        // Changing/re-issuing the secret resets reveal and copy state.
        fireEvent.click(screen.getByRole("button", { name: "apikeys.vault.show" }));
        screen.rerender(renderDialog(`${value}-next`));
        expect(screen.getByLabelText("apikeys.plainKeyLabel").getAttribute("data-revealed")).toBe(
          "false",
        );
        expect(screen.getByRole("button", { name: "apikeys.vault.copy" })).toBeTruthy();

        fireEvent.click(screen.getByText(operation === "create" ? "apikeys.close" : "common.done"));
        expect(close).toHaveBeenCalledOnce();
        screen.unmount();
      } finally {
        Object.defineProperty(navigator, "clipboard", {
          value: prevClipboard,
          configurable: true,
        });
      }
    },
  );
  it("keeps a successful rotation distinct from an unknown outcome after a failed detail read", async () => {
    const { result, checkCaches } = await mountDetail();
    getById.mockRejectedValueOnce(Object.assign(new Error("Unavailable"), { status: 503 }));
    await act(async () => {
      await result.current.rotate();
    });
    await waitFor(() => expect(result.current.detailError).toBeTruthy());
    expect(result.current.rotatedKey).toBeNull();
    await act(async () => {
      await result.current.retryDetail();
    });
    await waitFor(() => expect(result.current.detailError).toBeFalsy());
    expect(result.current.rotatedKey).toBeNull();
    await act(async () => {
      await result.current.rotate();
    });
    expect(rotate).toHaveBeenCalledTimes(1);
    expect(result.current.rotationReceiptLost).toBe(true);
    expect(result.current.rotationUnconfirmed).toBe(false);
    act(result.current.acknowledgeRotation);
    expect(result.current.rotationReceiptLost).toBe(false);
    expect(result.current.rotatedKey).toBeNull();
    expect(rotate).toHaveBeenCalledTimes(1);
    checkCaches();
  });

  it("clears the reveal if update access is removed, even if the same grant later returns", async () => {
    const { result, rerender, checkCaches } = await mountDetail();
    await act(async () => {
      await result.current.rotate();
    });
    expect(result.current.rotatedKey).toBe(value);
    scope.allowed = false;
    rerender("record");
    expect(result.current.rotatedKey).toBeNull();
    scope.allowed = true;
    rerender("record");
    expect(result.current.rotatedKey).toBeNull();
    expect(result.current.rotationReceiptLost).toBe(true);
    scope.tenantScope = "two";
    rerender("record");
    expect(result.current.rotationReceiptLost).toBe(false);
    checkCaches();
  });

  it("keeps a newer reveal when a previous dialog closes late", async () => {
    const { result, checkCaches } = await mountDetail();
    await act(async () => {
      await result.current.rotate();
    });
    const staleClose = result.current.clearRotatedKey;
    act(staleClose);
    expect(result.current.rotatedKey).toBeNull();
    expect(result.current.rotationReceiptLost).toBe(false);
    await act(async () => {
      await result.current.rotate();
    });
    act(staleClose);
    expect(result.current.rotatedKey).toBe(value);
    checkCaches();
  });
});
