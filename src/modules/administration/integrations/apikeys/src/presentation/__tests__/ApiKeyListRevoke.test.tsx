import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, renderHook, within, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SudoCancelledError } from "@core/store/useSudoStore";

import { useCrudColumns } from "@core/crud/hooks/useCrudColumns";
import { resolveRowAccessibleName } from "@core/crud/table/dataGridUtils";
import type { CrudConfig } from "@core/crud/crud-config";
import { resolveI18nEntry } from "@core/providers/utils/i18n-plural";
import { en } from "../../../locales/apikeys.en";
import { ar } from "../../../locales/apikeys.ar";
import { ApiKeyMapper } from "../../data/mappers/ApiKeyMapper";
import { ApiKey } from "../../domain/entities/ApiKey";
import { ApiKeysView } from "../views/ApiKeysView";
import { useApiKeyExpiryRefresh } from "../viewmodels/useApiKeyExpiryRefresh";
import type { useApiKeysViewModel } from "../viewmodels/useApiKeysViewModel";

type Host = { config: CrudConfig<ApiKey>; viewModel: ReturnType<typeof useApiKeysViewModel>["vm"] };
const {
  host,
  getAll,
  revoke,
  getDashboardSummary,
  scope,
  success,
  error,
  copy,
  permissionCatalog,
} = vi.hoisted(() => ({
  copy: { language: "en" as "en" | "ar", restricted: "", field: "name", denied: "" },
  host: vi.fn(({ config, viewModel }: Host) => (
    <>{viewModel.items.map((item) => config.renderActions?.(item))}</>
  )),
  getAll: vi.fn(),
  revoke: vi.fn(),
  getDashboardSummary: vi.fn(),
  scope: { tenantScope: "one", tenantSegment: "t1", epoch: 1, isScopeReady: true, allowed: true },
  success: vi.fn(),
  error: vi.fn(),
  permissionCatalog: vi.fn(() => ({})),
}));
// Render actual row menu and dialog inside the CRUD slot without grid virtualization.
vi.mock("@core/crud", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@core/crud")>()),
  GenericCrudView: host,
}));
vi.mock("@core/hooks/use-module-locales", () => ({ useModuleLocales: vi.fn() }));
vi.mock("@core/routing/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@core/routing/link", () => ({ default: vi.fn() }));
vi.mock("@core/crud/customFieldsExtension", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@core/crud/customFieldsExtension")>()),
  useCustomFieldColumns: () => ({ columns: [] }),
}));
vi.mock("@core/hooks/use-restricted-fields", () => ({
  useRestrictedFields: (resource: string) =>
    resource === copy.restricted ? [copy.field === "name" ? "NaMe" : copy.field] : [],
  useIsFieldRestricted: (resource: string) => (field: string) =>
    resource === copy.restricted && field === copy.field,
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: translate(copy.language) }),
}));
vi.mock("@core/store/useAppStore", () => ({ useAppStore: () => true }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({ useEnhancedToast: () => ({ success, error }) }));
vi.mock("@core/hooks/use-permissions", () => ({
  usePermissions: () => ({
    hasPermission: (code: string) => scope.allowed && code !== copy.denied,
  }),
}));
vi.mock("@core/hooks/use-permission", () => ({ usePermission: () => scope.allowed }));
vi.mock("@core/hooks/use-permission-catalog", () => ({
  usePermissionCatalog: permissionCatalog,
}));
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
  integrationsContainer: {
    apiKeyRepository: {
      getAll,
      revoke,
      getDashboardSummary,
    },
  },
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
function translate(language: "en" | "ar") {
  return (key: string, params?: Record<string, unknown>) => {
    if (key.startsWith("apikeys.flagship.table.bulkRevoke")) {
      return params ? `${key}:${JSON.stringify(params)}` : key;
    }
    return key === "apikeys.revokeConfirmDesc" || (language === "ar" && key !== "apikeys.revoke")
      ? (resolveI18nEntry({ en, ar }[language], key, language) ?? key)
      : key;
  };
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
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  beforeEach(() => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(min-width: 48rem)",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.resetAllMocks();
    permissionCatalog.mockReturnValue({});
    Object.assign(copy, { language: "en", restricted: "", field: "name", denied: "" });
    Object.assign(scope, { tenantScope: "one", tenantSegment: "t1", epoch: 1, allowed: true });
    getAll.mockResolvedValue({ items: [row], totalCount: 1 });
    getDashboardSummary.mockRejectedValue({ status: 404 });
  });

  it("waits for view access before fetching and announces only the pending list", async () => {
    copy.denied = "apikeys.view";
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const content = () => (
      <QueryClientProvider client={client}>
        <ApiKeysView />
      </QueryClientProvider>
    );
    const view = render(content());
    expect(useNavigationStore.getState().breadcrumbOverride).toBe("apikeys.title");
    expect(getAll).not.toHaveBeenCalled();
    expect(view.queryByText("common.loading")).toBeNull();

    copy.denied = "";
    view.rerender(content());
    expect(useNavigationStore.getState().breadcrumbOverride).toBeNull();
    expect(view.getByRole("status")).toHaveTextContent("common.loading");
    await waitFor(() => expect(view.queryByText("common.loading")).toBeNull());
    expect(getAll).toHaveBeenCalledTimes(1);
  });

  it("shows the guided create action only with current create access", async () => {
    const { latest, rerender } = await mountList();
    const header = render(<>{latest().config.customHeaderContent}</>);
    expect(header.getByRole("button", { name: "apikeys.guide.title" })).toBeVisible();
    copy.denied = "apikeys.create";
    rerender();
    header.rerender(<>{latest().config.customHeaderContent}</>);
    expect(header.queryByRole("button", { name: "apikeys.guide.title" })).toBeNull();
  });

  it.each(["apikeys", "integrations"])(
    "filters exact page scopes and clears the selection on %s field loss",
    async (resource) => {
      const { client, latest, rerender } = await mountList();
      const next = row.copyWith({
        id: "second",
        scopes: "read.more, read.more",
        expiresAt: "2020-01-01T00:00:00Z",
      });
      getAll.mockResolvedValueOnce({ items: [row, next], totalCount: 31 });
      await act(async () => {
        await client.refetchQueries({ queryKey: ["apikeys"] });
      });
      await waitFor(() => expect(latest().viewModel.items).toHaveLength(2));
      const filters = render(<>{latest().config.toolbarFilters}</>);
      const trigger = filters.getByRole("combobox", { name: "apikeys.list.scope" });
      fireEvent.keyDown(trigger, { key: "Enter" });
      fireEvent.click(await filters.findByRole("option", { name: "read" }));
      expect(latest().viewModel.items).toEqual([row]);
      expect(latest().viewModel.pagination.itemsCount).toBe(31);
      expect(getAll).toHaveBeenCalledTimes(2);
      copy.restricted = resource;
      copy.field = "scopes";
      rerender();
      filters.rerender(<>{latest().config.toolbarFilters}</>);
      expect(filters.queryByRole("combobox", { name: "apikeys.list.scope" })).toBeNull();
      expect(latest().config.toolbarAppliedFilters).toBeFalsy();
      expect(latest().viewModel.items).toEqual([row, next]);
      copy.restricted = "";
      rerender();
      expect(latest().viewModel.items).toEqual([row, next]);
    },
  );

  it("matches scopes across spellings and excludes unknown grants from filter results", async () => {
    const { client, latest } = await mountList();
    const second = row.copyWith({ id: "second", scopes: "READ, Read" });
    const unknown = row.copyWith({ id: "unknown", scopes: undefined });
    const items = [row, second, unknown];
    getAll.mockResolvedValueOnce({ items, totalCount: items.length });
    await act(async () => {
      await client.refetchQueries({ queryKey: ["apikeys"] });
    });
    await waitFor(() => expect(latest().viewModel.items).toEqual(items));
    const filters = render(<>{latest().config.toolbarFilters}</>);
    fireEvent.keyDown(filters.getByRole("combobox", { name: "apikeys.list.scope" }), {
      key: "Enter",
    });
    const option = await filters.findByRole("option", { name: "read" });
    expect(filters.getAllByRole("option")).toHaveLength(2);
    fireEvent.click(option);
    expect(latest().viewModel.items).toEqual([row, second]);
    getAll.mockResolvedValueOnce({ items: [second, unknown], totalCount: 2 });
    await act(async () => {
      await client.refetchQueries({ queryKey: ["apikeys"] });
    });
    await waitFor(() => expect(latest().viewModel.items).toEqual([second]));
    expect(latest().config.toolbarAppliedFilters).toBeTruthy();
  });

  it("drops a stale scope when a refreshed page no longer contains it", async () => {
    const { client, latest } = await mountList();
    const filters = render(<>{latest().config.toolbarFilters}</>);
    fireEvent.keyDown(filters.getByRole("combobox", { name: "apikeys.list.scope" }), {
      key: "Enter",
    });
    fireEvent.click(await filters.findByRole("option", { name: "read" }));
    expect(latest().config.toolbarAppliedFilters).toBeTruthy();
    const replacement = row.copyWith({ id: "new", scopes: "read.more" });
    getAll.mockResolvedValueOnce({ items: [replacement], totalCount: 1 });
    await act(async () => {
      await client.refetchQueries({ queryKey: ["apikeys"] });
    });
    await waitFor(() => expect(latest().viewModel.items).toEqual([replacement]));
    expect(latest().config.toolbarAppliedFilters).toBeFalsy();
  });
  it("keeps one scope selector in the grid when the viewport crosses the mobile breakpoint", async () => {
    let wide = true;
    const change = new Set<() => void>();
    vi.stubGlobal("matchMedia", () => ({
      get matches() {
        return wide;
      },
      addEventListener: (_: string, update: () => void) => change.add(update),
      removeEventListener: (_: string, update: () => void) => change.delete(update),
    }));
    const { latest } = await mountList();
    const slots = () => {
      const { customHeaderContent, toolbarFilters, toolbarAppliedFilters } = latest().config;
      return (
        <>
          {customHeaderContent}
          {toolbarFilters}
          {toolbarAppliedFilters}
        </>
      );
    };
    expect(latest().config.enableDensityToggle).toBe(true);
    expect(latest().config.customTableProps?.density).toBeUndefined();
    expect(latest().config.customTableProps).toHaveProperty("onDensityChange", undefined);
    expect(latest().config.toolbarFilters).toBeTruthy();
    const controls = render(slots());
    const scopeBox = () => controls.getByRole("combobox", { name: "apikeys.list.scope" });
    fireEvent.keyDown(scopeBox(), { key: "Enter" });
    fireEvent.click(await controls.findByRole("option", { name: "read" }));
    scopeBox().focus();
    for (const desktop of [false, true]) {
      act(() => {
        wide = desktop;
        // The desktop slot can disappear before matchMedia dispatches its change.
        if (!desktop) scopeBox().blur();
        for (const update of change) update();
      });
      controls.rerender(slots());
      expect(Boolean(latest().config.toolbarFilters)).toBe(desktop);
      await waitFor(() => expect(scopeBox()).toHaveFocus());
      expect(scopeBox()).toHaveTextContent("read");
      expect(controls.getByRole("button", { name: /apikeys.list.clearScope/ })).toBeVisible();
    }
    fireEvent.keyDown(scopeBox(), { key: "Enter" });
    const option = await controls.findByRole("option", { name: "read" });
    option.focus();
    act(() => {
      wide = false;
      for (const update of change) update();
    });
    controls.rerender(slots());
    await waitFor(() => expect(scopeBox()).toHaveFocus());
    expect(controls.queryByRole("option")).toBeNull();
    const clear = controls.getByRole("button", { name: /apikeys.list.clearScope/ });
    clear.focus();
    act(() => {
      wide = true;
      for (const update of change) update();
    });
    controls.rerender(slots());
    expect(scopeBox()).not.toHaveFocus();
    expect(getAll).toHaveBeenCalledTimes(1);
  });
  it("clears a local search when the authorized field set changes", async () => {
    const { latest, rerender } = await mountList();
    act(() => latest().viewModel.handleSearchChange("secret name"));
    expect(latest().viewModel.items).toEqual([]);
    copy.restricted = "integrations";
    rerender();
    expect(latest().viewModel.searchValue).toBe("");
    expect(latest().config.searchConfig?.enabled).toBe(false);
    expect(latest().config.customTableProps?.searchValue).toBe("");
    expect(latest().viewModel.items).toEqual([row]);
  });
  it("refreshes unknown activity only when expiry is known and revocation is explicitly absent", () => {
    vi.useFakeTimers();
    try {
      const expiresAt = new Date(Date.now() + 1_000).toISOString();
      const unknown = row.copyWith({ isActive: false, expiresAt });
      const { result, rerender, unmount } = renderHook(
        (key: ApiKey) => {
          useApiKeyExpiryRefresh([key]);
          return key.status;
        },
        { initialProps: unknown.copyWith({ revokedAt: undefined }) },
      );
      expect(vi.getTimerCount()).toBe(0);
      rerender(unknown);
      expect(result.current).toBe("unknown");
      act(() => {
        vi.advanceTimersByTime(1_000);
      });
      expect(result.current).toBe("expired");
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("rearms a long expiry and releases the timer when the visible page changes", () => {
    vi.useFakeTimers();
    try {
      const month = 30 * 86_400_000;
      const key = row.copyWith({ expiresAt: new Date(Date.now() + month).toISOString() });
      const { result, rerender, unmount } = renderHook(
        (keys: ApiKey[]) => {
          useApiKeyExpiryRefresh(keys);
          return keys[0]?.status;
        },
        { initialProps: [key] },
      );
      expect(vi.getTimerCount()).toBe(1);
      act(() => {
        vi.advanceTimersByTime(month - 1);
      });
      expect(result.current).toBe("active");
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(result.current).toBe("expired");
      expect(vi.getTimerCount()).toBe(0);
      rerender([row.copyWith({ expiresAt: new Date(Date.now() + month).toISOString() })]);
      expect(vi.getTimerCount()).toBe(1);
      rerender([]);
      expect(vi.getTimerCount()).toBe(0);
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("adds successive expiries to an idle expired-only list without a network refresh", async () => {
    vi.useFakeTimers();
    try {
      const start = Date.now();
      const previous = row.copyWith({ expiresAt: new Date(start - 1).toISOString() });
      const first = row.copyWith({ id: "first", expiresAt: new Date(start + 1_000).toISOString() });
      const next = row.copyWith({ id: "next", expiresAt: new Date(start + 3_000).toISOString() });
      getAll.mockResolvedValue({ items: [previous, next, first], totalCount: 3 });
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      const view = render(
        <QueryClientProvider client={client}>
          <ApiKeysView />
        </QueryClientProvider>,
      );
      await act(() => vi.advanceTimersByTimeAsync(10));
      const latest = () => host.mock.calls.at(-1)![0];
      const summary = render(<>{latest().config.customHeaderContent}</>);
      fireEvent.click(summary.getByRole("tab", { name: /apikeys.flagship.statusPills.expired/ }));
      expect(latest().viewModel.items).toEqual([previous]);
      await act(() => vi.advanceTimersByTimeAsync(990));
      expect(latest().viewModel.items).toEqual([previous, first]);
      await act(() => vi.advanceTimersByTimeAsync(2_000));
      expect(latest().viewModel.items).toEqual([previous, next, first]);
      expect(getAll).toHaveBeenCalledTimes(1);
      view.unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("limits status counts and selections to the returned page and keeps the real total", async () => {
    const { client, latest } = await mountList();
    const expired = row.copyWith({
      id: "next",
      name: "Previous",
      expiresAt: "2024-01-01T00:00:00Z",
      isActive: false,
    });
    getAll.mockResolvedValueOnce({ items: [row, expired], totalCount: 23 });
    await act(async () => {
      await client.refetchQueries({ queryKey: ["apikeys"] });
    });
    await waitFor(() => expect(latest().viewModel.pagination.itemsCount).toBe(23));
    const summary = render(<>{latest().config.customHeaderContent}</>);
    expect(summary.getByText("apikeys.flagship.kpi.totalKeys")).toBeTruthy();
    const select = summary.getByRole("tab", { name: /apikeys.flagship.statusPills.expired/ });
    expect(select).toHaveTextContent("1");
    fireEvent.click(select);
    expect(latest().viewModel.items).toEqual([expired]);
    expect(latest().viewModel.pagination.itemsCount).toBe(23);
    const toolbar = render(<>{latest().config.toolbarAppliedFilters}</>);
    fireEvent.click(toolbar.getByRole("button", { name: /apikeys.list.clearStatus/ }));
    expect(latest().viewModel.items).toEqual([row, expired]);
  });
  it("filters the current page by visible name without sending it to the list API", async () => {
    const { latest } = await mountList();
    act(() => latest().viewModel.handleSearchChange("no match"));
    expect(latest().viewModel.items).toEqual([]);
    expect(latest().viewModel.pagination.itemsCount).toBe(1);
    act(() => latest().viewModel.handleSearchChange("rePORT"));
    expect(latest().viewModel.items).toEqual([row]);
    expect(getAll).toHaveBeenCalledTimes(1);
    expect(getAll.mock.calls[0][0]).not.toHaveProperty("search");
  });

  it.each(["apikeys", "integrations"])(
    "does not infer hidden %s lifecycle data from counts or revoke",
    async (resource) => {
      copy.restricted = resource;
      copy.field = "revokedAt";
      const { latest, menu } = await mountList();
      const { config, viewModel } = latest();
      const { result } = renderHook(() => useCrudColumns(config, undefined, viewModel.items));
      expect(result.current.columns.map((c) => c.key)).not.toContain("status");
      const header = render(<>{config.customHeaderContent}</>);
      expect(header.queryByRole("group", { name: "apikeys.list.filter" })).toBeNull();
      expect(header.queryByText("apikeys.list.unbounded")).toBeNull();
      expect((await menu()).queryByRole("menuitem", { name: "apikeys.revoke" })).toBeNull();
    },
  );

  it("expires a list row at the exact UTC cutoff without another fetch", () => {
    const expiresAt = "2030-01-02T00:00:00.000Z";
    const cutoff = Date.parse(expiresAt);
    using now = vi.spyOn(Date, "now").mockReturnValue(cutoff - 1);
    const item = row.copyWith({ expiresAt });
    expect(item.status).toBe("active");
    expect(item.isExpired).toBe(false);

    now.mockReturnValue(cutoff);
    expect(item.status).toBe("expired");
    expect(item.isExpired).toBe(true);
    expect(row.status).toBe("active");
    expect(row.isExpired).toBe(false);
  });

  it("keeps incomplete lifecycle metadata unknown and never invents a creation time", () => {
    const item = ApiKeyMapper.toEntity({ id: "opaque", name: "Partial" } as Parameters<
      typeof ApiKeyMapper.toEntity
    >[0]);
    expect(item.status).toBe("unknown");
    expect(item.createdAt).toBeUndefined();
    expect(item.expiresAt).toBeUndefined();
    expect(row.copyWith({ isActive: false }).status).toBe("unknown");
    expect(row.copyWith({ expiresAt: "invalid" }).status).toBe("unknown");
  });
  it("hides and purges cached rows and zeroes pagination when view access is lost", async () => {
    const { client, latest, rerender } = await mountList();
    const siblingPage = ["apikeys", "__tenant", "t1", "__scope", "two", { page: 1 }];
    const otherTenant = ["apikeys", "__tenant", "t2", "__scope", "one", { page: 1 }];
    client.setQueryData(siblingPage, [row]);
    client.setQueryData(otherTenant, [row]);
    expect(latest().viewModel.pagination.itemsCount).toBe(1);
    copy.denied = "apikeys.view";
    scope.allowed = false;
    rerender();
    expect(latest().viewModel.items).toEqual([]);
    expect(latest().viewModel.pagination.itemsCount).toBe(0);
    expect(latest().viewModel.pagination.pagesCount).toBe(0);
    const matching = client
      .getQueryCache()
      .findAll({ queryKey: ["apikeys", "__tenant", "t1"] })
      .filter(({ queryKey }) => {
        const idx = queryKey.indexOf("__scope");
        return idx === -1 || queryKey[idx + 1] === "one";
      });
    expect(matching.every((query) => query.state.data === undefined)).toBe(true);
    expect(client.getQueryData(siblingPage)).toEqual([row]);
    expect(client.getQueryData(otherTenant)).toEqual([row]);
    expect(permissionCatalog).toHaveBeenLastCalledWith({ enabled: false });
    expect(getAll).toHaveBeenCalledOnce();
  });

  it("enables the permission catalog when create access exists without view access", () => {
    copy.denied = "apikeys.view";
    scope.allowed = true;
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <ApiKeysView />
      </QueryClientProvider>,
    );
    expect(permissionCatalog).toHaveBeenLastCalledWith({ enabled: true });
    expect(getAll).not.toHaveBeenCalled();
  });

  it.each([["apikeys.delete", "apikeys.revoke", "recordExperience.actions.viewDetails"]] as const)(
    "honors the independent %s permission",
    async (denied, hidden, visible) => {
      copy.denied = denied;
      const { menu } = await mountList();
      const choices = await menu();
      expect(choices.queryByRole("menuitem", { name: hidden })).toBeNull();
      expect(choices.getByRole("menuitem", { name: visible })).toBeTruthy();
    },
  );

  it("discards a pending confirmation if lifecycle access disappears and returns", async () => {
    const { request, dialog, rerender } = await mountList();
    await request();
    copy.field = "expiresAt";
    copy.restricted = "apikeys";
    rerender();
    await waitFor(() => expect(dialog()).toBeNull());
    copy.restricted = "";
    rerender();
    expect(dialog()).toBeNull();
    expect(revoke).not.toHaveBeenCalled();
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

  it.each([false, true])(
    "localizes late revocation feedback after switching to Arabic (conflict %s)",
    async (conflict) => {
      const pending = Promise.withResolvers<void>();
      revoke.mockReturnValueOnce(pending.promise);
      const { request, confirm, rerender } = await mountList();
      await request();
      await act(confirm);
      copy.language = "ar";
      rerender();
      await act(async () => {
        if (conflict) pending.reject({ status: 409 });
        else pending.resolve();
      });
      const text = ar.apikeys;
      expect(conflict ? error : success).toHaveBeenCalledExactlyOnceWith({
        title: conflict ? text.error.conflict : text.revoked,
        description: conflict ? text.error.reviewCurrent : text.revokedDesc,
      });
      expect(revoke).toHaveBeenCalledOnce();
      expect(getAll).toHaveBeenCalledTimes(2);
    },
  );

  it("requests one revocation confirmation and one refresh", async () => {
    const { request, confirm, dialog } = await mountList();
    await request();
    expect(dialog()).toHaveAccessibleName("apikeys.revokeConfirmTitle");
    expect(dialog()).not.toHaveTextContent("common.confirmDelete");
    expect(revoke).not.toHaveBeenCalled();
    await act(confirm);
    expect(revoke).toHaveBeenCalledExactlyOnceWith(row.id, expect.stringMatching(/\S/));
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
    expect(getAll).toHaveBeenCalledOnce();
    scope.allowed = true;
    rerender();
    expect(dialog()).toBeNull();
    expect(revoke).not.toHaveBeenCalled();
    await waitFor(() => expect(getAll).toHaveBeenCalledTimes(2));
  });

  it("explains a revocation conflict and refreshes without repeating the action", async () => {
    const { request, confirm } = await mountList();
    revoke.mockRejectedValueOnce({ status: 409, message: "private body" });
    await request();
    await act(confirm);
    expect(revoke).toHaveBeenCalledOnce();
    expect(success).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledExactlyOnceWith({
      title: "apikeys.error.conflict",
      description: "apikeys.error.reviewCurrent",
    });
    expect(getAll).toHaveBeenCalledTimes(2);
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
    expect(revoke).toHaveBeenCalledExactlyOnceWith(row.id, expect.stringMatching(/\S/));
    late.resolve(row);
    await pending;
    expect(client.getQueryData(detailKey)).toBeUndefined();
    expect(client.getQueryData(other)).toBe(row);
    expect(client.getQueryState(page)?.isInvalidated).toBe(true);
    expect(client.getQueryState(siblingPage)?.isInvalidated).toBe(false);
  });

  it("bulk revokes active rows only, handles partial failure, and evicts detail caches", async () => {
    const second = row.copyWith({ id: "active-2", name: "Second" });
    const alreadyRevoked = row.copyWith({
      id: "revoked-3",
      name: "Already Revoked",
      isActive: false,
      revokedAt: "2026-01-01T00:00:00Z",
    });
    const items = [row, second, alreadyRevoked];
    getAll.mockResolvedValue({ items, totalCount: items.length });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const key1 = ["apikey-detail", row.id, "one"];
    const key2 = ["apikey-detail", second.id, "one"];
    const key3 = ["apikey-detail", alreadyRevoked.id, "one"];
    client.setQueryData(key1, row);
    client.setQueryData(key2, second);
    client.setQueryData(key3, alreadyRevoked);

    render(
      <QueryClientProvider client={client}>
        <ApiKeysView />
      </QueryClientProvider>,
    );
    const latest = () => host.mock.calls.at(-1)![0];
    await waitFor(() => expect(latest().viewModel.items).toEqual(items));

    act(() => {
      latest().config.customTableProps?.onSelectionChange?.([alreadyRevoked.id]);
    });
    await waitFor(() =>
      expect(latest().config.customTableProps?.bulkActions?.[0]?.confirmDescription).toBe(
        'apikeys.flagship.table.bulkRevokeDesc:{"count":0}',
      ),
    );
    await act(async () => {
      await latest().config.customTableProps?.bulkActions?.[0]?.onClick([alreadyRevoked.id]);
    });
    expect(revoke).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith({
      title: "apikeys.flagship.table.bulkRevokeNoneActive",
    });

    act(() => {
      latest().config.customTableProps?.onSelectionChange?.([row.id, second.id, alreadyRevoked.id]);
    });
    await waitFor(() =>
      expect(latest().config.customTableProps?.bulkActions?.[0]?.confirmDescription).toBe(
        'apikeys.flagship.table.bulkRevokeDesc:{"count":2}',
      ),
    );
    revoke.mockResolvedValueOnce(undefined).mockRejectedValueOnce({ status: 503 });
    await act(async () => {
      await latest().config.customTableProps?.bulkActions?.[0]?.onClick([
        row.id,
        second.id,
        alreadyRevoked.id,
      ]);
    });
    expect(revoke).toHaveBeenCalledTimes(2);
    expect(revoke).toHaveBeenNthCalledWith(1, row.id, expect.stringMatching(/\S/));
    expect(revoke).toHaveBeenNthCalledWith(2, second.id, expect.stringMatching(/\S/));
    expect(client.getQueryData(key1)).toBeUndefined();
    expect(client.getQueryData(key2)).toBeUndefined();
    expect(client.getQueryData(key3)).toBe(alreadyRevoked);
    expect(error).toHaveBeenLastCalledWith({
      title: 'apikeys.flagship.table.bulkRevokePartial:{"succeeded":1,"total":2,"failed":1}',
    });
    expect(latest().config.customTableProps?.selectedIds).toEqual([]);
  });
});
