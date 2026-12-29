import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SudoCancelledError } from "@core/store/useSudoStore";
import { useCrudActions } from "@core/crud/hooks/useCrudActions";
import type { CrudConfig } from "@core/crud/crud-config";
import { ApiKey } from "../../domain/entities/ApiKey";
import { ApiKeysView } from "../views/ApiKeysView";
import type { useApiKeysViewModel } from "../viewmodels/useApiKeysViewModel";

type Host = { config: CrudConfig<ApiKey>; viewModel: ReturnType<typeof useApiKeysViewModel>["vm"] };
const { host, getAll, revoke, scope, success, error } = vi.hoisted(() => ({
  host: vi.fn((_props: Host) => null),
  getAll: vi.fn(),
  revoke: vi.fn(),
  scope: { tenantScope: "one", tenantSegment: "t1", epoch: 1, isScopeReady: true, allowed: true },
  success: vi.fn(),
  error: vi.fn(),
}));
// Exercise the real row-action confirmation hook independently of grid rendering.
vi.mock("@core/crud", () => ({ GenericCrudView: host }));
vi.mock("@core/hooks/use-module-locales", () => ({ useModuleLocales: vi.fn() }));
vi.mock("@core/routing/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@core/routing/link", () => ({ default: vi.fn() }));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("@core/store/useAppStore", () => ({ useAppStore: () => true }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({ useEnhancedToast: () => ({ success, error }) }));
vi.mock("@core/hooks/use-permission", () => ({ usePermission: () => scope.allowed }));
vi.mock("@core/hooks/use-permission-catalog", () => ({ usePermissionCatalog: () => ({}) }));
vi.mock("@core/cache", () => ({
  useModuleQueryScope: () => scope,
  useEffectiveQueryScope: () => ({
    ...scope,
    isReady: scope.isScopeReady,
    scopeKey: scope.tenantScope,
    scope: { actorId: "viewer" },
  }),
  keepPreviousDataWithinScope: () => undefined,
  isContextEpochStale: (epoch: number) => epoch !== scope.epoch,
  runWithContextEpochFence: (_epoch: number, fetcher: () => unknown) => fetcher(),
  UNRESOLVED_SCOPE_SEGMENT: "unresolved",
}));
vi.mock("@modules/integrations/di", () => ({
  integrationsContainer: { apiKeyRepository: { getAll, revoke } },
}));

const row = new ApiKey({
  id: "encoded",
  name: "Report",
  prefix: "demo",
  scopes: "read",
  expiresAt: null,
  revokedAt: null,
  isActive: true,
  createdAt: "2025-01-01T00:00:00Z",
});
const detailKey = ["apikey-detail", row.id, "one"];
const translate = (key: string) => key;
const feedback = { operationSuccess: vi.fn(), operationError: vi.fn(), info: vi.fn() };

async function mountList() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const content = () => (
    <QueryClientProvider client={client}>
      <ApiKeysView />
    </QueryClientProvider>
  );
  const view = render(content());
  const latest = () => host.mock.calls.at(-1)![0];
  await waitFor(() => expect(latest().viewModel.items).toContain(row));
  const { result } = renderHook(() =>
    useCrudActions<ApiKey>({ ...latest(), feedback, t: translate }),
  );
  function action() {
    const { config, viewModel } = latest();
    return config.getActions!(viewModel, translate, result.current.handleDelete).find(
      (entry) => entry.label === "apikeys.revoke",
    )!;
  }
  async function request() {
    await act(() => result.current.handleIndividualAction(action(), row));
  }
  return {
    client,
    latest,
    request,
    action,
    rerender: () => view.rerender(content()),
    dialog: () => result.current.actionConfirmation,
    confirm: () => result.current.actionConfirmation.execute(),
  };
}

describe("API key list revocation", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    Object.assign(scope, { tenantScope: "one", tenantSegment: "t1", epoch: 1, allowed: true });
    getAll.mockResolvedValue({ items: [row], totalCount: 1 });
  });

  it("uses one revoke confirmation, retains the row and refreshes the scoped list", async () => {
    const { request, confirm, dialog, action } = await mountList();
    expect(action().requiredPermission).toBe("apikeys.delete");
    await request();
    expect(revoke).not.toHaveBeenCalled();
    expect(dialog().options.title).toBe("apikeys.revokeConfirmTitle");
    await act(confirm);
    expect(revoke).toHaveBeenCalledExactlyOnceWith(row.id);
    expect(dialog().options.title).not.toBe("common.confirmDelete");
    expect(dialog().isOpen).toBe(false);
    expect(action().confirmButtonText).toBe("apikeys.revoke");
    expect(feedback.operationSuccess).not.toHaveBeenCalled();
    expect(success).toHaveBeenCalledExactlyOnceWith({
      title: "apikeys.revoked",
      description: "apikeys.revokedDesc",
    });
    expect(getAll).toHaveBeenCalledTimes(2);
  });

  it("keeps inactive rows out of the action and rejects confirmations retained across permission changes", async () => {
    const { action, request, confirm, rerender } = await mountList();
    expect(action().show?.(row.copyWith({ revokedAt: "2026-01-01T00:00:00Z" }))).toBe(false);
    expect(action().show?.(row.copyWith({ expiresAt: "2020-01-01T00:00:00Z" }))).toBe(false);
    await request();
    scope.allowed = false;
    rerender();
    scope.allowed = true;
    rerender();
    await act(confirm);
    expect(revoke).not.toHaveBeenCalled();
    expect(getAll).toHaveBeenCalledOnce();
  });

  it.each([403, 503])(
    "reports HTTP %i safely and refreshes without repeating the write",
    async (status) => {
      const { request, confirm } = await mountList();
      revoke.mockRejectedValue({ status, message: "private body" });
      await request();
      await act(confirm);
      expect(revoke).toHaveBeenCalledOnce();
      expect(success).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledExactlyOnceWith({
        title: status === 403 ? "apikeys.error.rejected" : "apikeys.error.unconfirmed",
        description: status === 403 ? "apikeys.error.checkAccess" : "apikeys.error.checkResult",
      });
      expect(getAll).toHaveBeenCalledTimes(2);
    },
  );

  it("preserves the confirmation after a cancelled verification, with no automatic replay", async () => {
    const { request, confirm, dialog } = await mountList();
    revoke.mockRejectedValueOnce(new SudoCancelledError());
    await request();
    await act(confirm);
    expect(dialog().isOpen).toBe(true);
    expect(revoke).toHaveBeenCalledOnce();
    expect(getAll).toHaveBeenCalledOnce();
    expect(success).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    await act(() => dialog().cancel());
    expect(revoke).toHaveBeenCalledOnce();
  });

  it("blocks another revoke when the saved change cannot be read back", async () => {
    const { request, confirm, action } = await mountList();
    getAll.mockRejectedValueOnce(new Error("unavailable"));
    await request();
    await act(confirm);
    await waitFor(() => expect(action().disabled?.(row)).toBe(true));
    await request();
    await act(confirm);
    expect(revoke).toHaveBeenCalledOnce();
    expect(getAll).toHaveBeenCalledTimes(2);
  });

  it("keeps the revoked row when a pre-revocation list response arrives last", async () => {
    const { client, request, confirm, latest } = await mountList();
    const write = Promise.withResolvers<void>();
    const late = Promise.withResolvers<{ items: ApiKey[]; totalCount: number }>();
    revoke.mockReturnValueOnce(write.promise);
    const revoked = row.copyWith({ revokedAt: "2026-01-01T00:00:00Z", isActive: false });
    getAll.mockReturnValueOnce(late.promise).mockResolvedValue({ items: [revoked], totalCount: 1 });
    await request();
    let submission!: Promise<void>;
    await act(async () => {
      submission = confirm();
    });
    let background!: Promise<void>;
    await act(async () => {
      background = client.refetchQueries({ queryKey: ["apikeys"] });
    });
    expect(getAll).toHaveBeenCalledTimes(2);
    await act(async () => {
      write.resolve();
      await submission;
      late.resolve({ items: [row], totalCount: 1 });
      await background;
    });
    await waitFor(() => expect(latest().viewModel.items).toEqual([revoked]));
    expect(getAll).toHaveBeenCalledTimes(3);
    expect(revoke).toHaveBeenCalledOnce();
  });

  it("fences a duplicate submit and a late completion after a tenant change", async () => {
    const pending = Promise.withResolvers<void>();
    revoke.mockReturnValueOnce(pending.promise);
    const { client, request, confirm, rerender } = await mountList();
    const other = ["apikey-detail", row.id, "two"];
    client.setQueryData(other, row);
    client.setQueryData(detailKey, row);
    await request();
    let first!: Promise<void>;
    await act(async () => {
      first = confirm();
      await confirm();
    });
    expect(revoke).toHaveBeenCalledOnce();
    Object.assign(scope, { tenantScope: "two", tenantSegment: "t2", epoch: 2 });
    rerender();
    await waitFor(() => expect(getAll).toHaveBeenCalledTimes(2));
    await act(async () => {
      pending.resolve();
      await first;
    });
    expect(success).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    expect(client.getQueryData(other)).toBe(row);
    expect(client.getQueryData(detailKey)).toBeUndefined();
    expect(getAll).toHaveBeenCalledTimes(2);
  });

  it("discards a pre-revocation detail GET and expires only matching pages and detail", async () => {
    const { request, confirm, client } = await mountList();
    const other = ["apikey-detail", row.id, "two"];
    const page = ["apikeys", "__tenant", "t1", "__scope", "one", { page: 2 }];
    const siblingPage = ["apikeys", "__tenant", "t1", "__scope", "another", { page: 2 }];
    client.setQueryData(other, row);
    client.setQueryData(detailKey, row);
    client.setQueryData(page, [row]);
    client.setQueryData(siblingPage, [row]);
    const late = Promise.withResolvers<ApiKey>();
    const pending = client
      .fetchQuery({ queryKey: detailKey, queryFn: () => late.promise })
      .catch(() => undefined);
    await request();
    await act(confirm);
    expect(revoke).toHaveBeenCalledExactlyOnceWith(row.id);
    late.resolve(row);
    await pending;
    expect(client.getQueryData(detailKey)).toBeUndefined();
    expect(client.getQueryData(other)).toBe(row);
    expect(client.getQueryState(page)?.isInvalidated).toBe(true);
    expect(client.getQueryState(siblingPage)?.isInvalidated).toBe(false);
  });
});
