import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, renderHook, within, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SudoCancelledError } from "@core/store/useSudoStore";

import { useCrudColumns } from "@core/crud/hooks/useCrudColumns";
import { resolveRowAccessibleName } from "@core/crud/table/dataGridUtils";
import type { CrudConfig } from "@core/crud/crud-config";
import { en } from "../../../locales/apikeys.en";
import { ar } from "../../../locales/apikeys.ar";
import { ApiKey } from "../../domain/entities/ApiKey";
import { ApiKeysView } from "../views/ApiKeysView";
import type { useApiKeysViewModel } from "../viewmodels/useApiKeysViewModel";

type Host = { config: CrudConfig<ApiKey>; viewModel: ReturnType<typeof useApiKeysViewModel>["vm"] };
const { host, getAll, revoke, scope, success, error, copy } = vi.hoisted(() => ({
  copy: { language: "en" as "en" | "ar", restricted: "", denied: "" },
  host: vi.fn(({ config, viewModel }: Host) => (
    <>{viewModel.items.map((item) => config.renderActions?.(item))}</>
  )),
  getAll: vi.fn(),
  revoke: vi.fn(),
  scope: { tenantScope: "one", tenantSegment: "t1", epoch: 1, isScopeReady: true, allowed: true },
  success: vi.fn(),
  error: vi.fn(),
}));
// Render actual row menu and dialog inside the CRUD slot without grid virtualization.
vi.mock("@core/crud", () => ({ GenericCrudView: host }));
vi.mock("@core/hooks/use-module-locales", () => ({ useModuleLocales: vi.fn() }));
vi.mock("@core/routing/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@core/routing/link", () => ({ default: vi.fn() }));
vi.mock("@core/crud/customFieldsExtension", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@core/crud/customFieldsExtension")>()),
  useCustomFieldColumns: () => ({ columns: [] }),
}));
vi.mock("@core/hooks/use-restricted-fields", () => ({
  useRestrictedFields: (resource: string) => (resource === copy.restricted ? ["NaMe"] : []),
  useIsFieldRestricted: (resource: string) => (field: string) =>
    resource === copy.restricted && field === "name",
}));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: translate }) }));
vi.mock("@core/store/useAppStore", () => ({ useAppStore: () => true }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({ useEnhancedToast: () => ({ success, error }) }));
vi.mock("@core/hooks/use-permissions", () => ({
  usePermissions: () => ({
    hasPermission: (code: string) => scope.allowed && code !== copy.denied,
  }),
}));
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
function translate(key: string) {
  return key === "apikeys.revokeConfirmDesc"
    ? { en, ar }[copy.language].apikeys.revokeConfirmDesc
    : key;
}
async function mountList(item = row) {
  getAll.mockResolvedValue({ items: [item], totalCount: 1 });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const content = () => (
    <QueryClientProvider client={client}>
      <ApiKeysView />
    </QueryClientProvider>
  );
  const view = render(content());
  const latest = () => host.mock.calls.at(-1)![0];
  await waitFor(() => expect(latest().viewModel.items).toContain(item));
  const trigger = () => view.getByRole("button", { name: "recordExperience.actions.openMenu" });
  const dialog = () => view.queryByRole("alertdialog");
  async function menu() {
    const button = trigger();
    button.focus();
    fireEvent.keyDown(button, { key: "Enter" });
    return within(await view.findByRole("menu"));
  }
  async function request() {
    const choices = await menu();
    fireEvent.click(choices.getByRole("menuitem", { name: "apikeys.revoke" }));
    await view.findByRole("alertdialog");
  }
  async function confirm() {
    fireEvent.click(within(dialog()!).getByRole("button", { name: "apikeys.revoke" }));
  }
  return {
    client,
    latest,
    request,
    menu,
    dialog,
    trigger,
    confirm,
    rerender: () => view.rerender(content()),
  };
}

describe("API key list revocation", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    Object.assign(copy, { language: "en", restricted: "", denied: "" });
    Object.assign(scope, { tenantScope: "one", tenantSegment: "t1", epoch: 1, allowed: true });
    getAll.mockResolvedValue({ items: [row], totalCount: 1 });
  });

  it.each([
    ["apikeys.view", "recordExperience.actions.viewDetails", "apikeys.revoke"],
    ["apikeys.delete", "apikeys.revoke", "recordExperience.actions.viewDetails"],
  ] as const)("honors the independent %s permission", async (denied, hidden, visible) => {
    copy.denied = denied;
    const { menu } = await mountList();
    const choices = await menu();
    expect(choices.queryByRole("menuitem", { name: hidden })).toBeNull();
    expect(choices.getByRole("menuitem", { name: visible })).toBeTruthy();
  });

  it("closes the old confirmation when a new row snapshot arrives", async () => {
    const { request, dialog, client } = await mountList();
    await request();
    getAll.mockResolvedValueOnce({ items: [row.copyWith({ name: "Renamed" })], totalCount: 1 });
    await act(async () => {
      await client.refetchQueries({ queryKey: ["apikeys"] });
    });
    await waitFor(() => expect(dialog()).toBeNull());
    expect(revoke).not.toHaveBeenCalled();
  });

  it.each(["integrations", "apikeys", ""])(
    "filters the grid and mobile row label for the %s restriction",
    async (resource) => {
      copy.restricted = resource;
      const { latest } = await mountList();
      const { config, viewModel } = latest();
      const { result } = renderHook(() => useCrudColumns(config, undefined, viewModel.items));
      const fields = result.current.columns.map((column) => column.key);
      expect(fields.includes("name")).toBe(!resource);
      expect(fields).toContain("prefix");
      const label = resolveRowAccessibleName(
        row,
        0,
        config.customTableProps?.getItemDisplayName ?? config.getItemDisplayName,
      );
      expect(label).toBe(resource ? "apikeys.detailTitle" : row.name);
    },
  );

  it("returns focus to the menu trigger after Escape without sending a revoke", async () => {
    const { request, dialog, trigger } = await mountList();
    const button = trigger();
    await request();
    fireEvent.keyDown(dialog()!, { key: "Escape" });
    await waitFor(() => expect(button).toHaveFocus());
    expect(dialog()).toBeNull();
    expect(revoke).not.toHaveBeenCalled();
  });

  it.each(["en", "ar"] as const)(
    "wraps a long literal name and shows the consequence in %s",
    async (language) => {
      copy.language = language;
      const name = "تقارير $& $1 {{name}} " + "X".repeat(96);
      const { request, dialog } = await mountList(row.copyWith({ name }));
      await request();
      const identifier = within(dialog()!).getByText(name);
      expect(identifier.tagName).toBe("BDI");
      expect(identifier).toHaveClass("[overflow-wrap:anywhere]");
      expect(dialog()).toHaveTextContent(language === "en" ? "lose access" : "صلاحية الوصول");
      expect(dialog()).not.toHaveTextContent(row.prefix);
      expect(dialog()).not.toHaveTextContent(row.id);
      expect(revoke).not.toHaveBeenCalled();
    },
  );

  it.each(["apikeys", "integrations", ""])(
    "keeps restricted or blank names private (%s)",
    async (resource) => {
      copy.restricted = resource;
      const { request, dialog } = await mountList(resource ? row : row.copyWith({ name: "   " }));
      await request();
      expect(dialog()).toHaveTextContent(en.apikeys.revokeConfirmDesc);
      expect(dialog()).not.toHaveTextContent(row.name);
      expect(dialog()).not.toHaveTextContent(row.prefix);
      expect(dialog()).not.toHaveTextContent(row.id);
    },
  );

  it("requests one revocation confirmation and one refresh", async () => {
    const { request, confirm, dialog } = await mountList();
    await request();
    expect(dialog()).toHaveAccessibleName("apikeys.revokeConfirmTitle");
    expect(dialog()).not.toHaveTextContent("common.confirmDelete");
    expect(revoke).not.toHaveBeenCalled();
    await act(confirm);
    expect(revoke).toHaveBeenCalledExactlyOnceWith(row.id);
    expect(dialog()).toBeNull();
    expect(success).toHaveBeenCalledExactlyOnceWith({
      title: "apikeys.revoked",
      description: "apikeys.revokedDesc",
    });
    expect(getAll).toHaveBeenCalledTimes(2);
  });

  it.each([
    row.copyWith({ revokedAt: "2026-01-01T00:00:00Z" }),
    row.copyWith({ expiresAt: "2020-01-01T00:00:00Z" }),
  ])("omits revoke for inactive rows", async (item) => {
    const { menu } = await mountList(item);
    const choices = await menu();
    expect(
      choices.getByRole("menuitem", { name: "recordExperience.actions.viewDetails" }),
    ).toBeTruthy();
    expect(choices.queryByRole("menuitem", { name: "apikeys.revoke" })).toBeNull();
  });

  it("closes a confirmation on permission loss without reusing it when access returns", async () => {
    const { request, dialog, rerender } = await mountList();
    await request();
    scope.allowed = false;
    rerender();
    expect(dialog()).toBeNull();
    scope.allowed = true;
    rerender();
    expect(dialog()).toBeNull();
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
    expect(dialog()).toBeTruthy();
    expect(revoke).toHaveBeenCalledOnce();
    expect(getAll).toHaveBeenCalledOnce();
    expect(success).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    fireEvent.click(within(dialog()!).getByRole("button", { name: "common.cancel" }));
    expect(revoke).toHaveBeenCalledOnce();
  });

  it("blocks another revoke when the saved change cannot be read back", async () => {
    const { request, confirm, menu } = await mountList();
    getAll.mockRejectedValueOnce(new Error("unavailable"));
    await request();
    await act(confirm);
    const choices = await menu();
    expect(choices.getByRole("menuitem", { name: "apikeys.revoke" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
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
