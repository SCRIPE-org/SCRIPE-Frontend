import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { getActivePrincipalKey, setActivePrincipalKey } from "@core/common/active-principal";
import { useAppStore } from "@core/store/useAppStore";
import {
  type UseDataGridPreferencesOptions,
  buildDataGridPreferencesKey,
  reconcileDataGridPreferences,
  useDataGridPreferences,
} from "./useDataGridPreferences";
import type { DataGridColumn } from "./types";

interface SampleItem {
  id: string;
  name: string;
  stage: string;
  owner: string;
  notes?: string;
}

const BASE_COLUMNS: DataGridColumn<SampleItem>[] = [
  { key: "name", label: "Name", locked: true, priority: "core" },
  { key: "stage", label: "Stage", priority: "core" },
  { key: "owner", label: "Owner", priority: "secondary" },
  { key: "notes", label: "Notes", defaultHidden: true, priority: "detail" },
];

function installMemoryStorage(): Map<string, string> {
  const store = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: vi.fn((key: string) => (store.has(key) ? store.get(key)! : null)),
      setItem: vi.fn((key: string, value: string) => {
        store.set(key, String(value));
      }),
      removeItem: vi.fn((key: string) => {
        store.delete(key);
      }),
      clear: vi.fn(() => {
        store.clear();
      }),
    },
  });
  return store;
}

describe("useDataGridPreferences", () => {
  let memoryStore: Map<string, string>;
  const prevUser = useAppStore.getState().user;

  beforeEach(() => {
    memoryStore = installMemoryStorage();
    useAppStore.setState({ user: null });
  });

  afterEach(() => {
    useAppStore.setState({ user: prevUser });
  });

  it("constructs tenant+user+table scoped keys and persists preferences across remount", () => {
    useAppStore.setState({
      user: { id: "user-42", tenantId: "tenant-ahly" } as never,
    });

    const expectedKey = "scripe:datagrid:v1:tenant-ahly:user-42:crm.opportunities";
    expect(
      buildDataGridPreferencesKey({
        tenantId: "tenant-ahly",
        userId: "user-42",
        tableId: "crm.opportunities",
      }),
    ).toBe(expectedKey);

    const { result, unmount } = renderHook(() =>
      useDataGridPreferences({
        tableId: "crm.opportunities",
        columns: BASE_COLUMNS,
      }),
    );

    expect(result.current.storageKey).toBe(expectedKey);
    expect(result.current.preferences.columnVisibility).toEqual({
      name: true,
      stage: true,
      owner: true,
      notes: false,
    });

    act(() => {
      result.current.setColumnVisibility((prev) => ({ ...prev, owner: false, notes: true }));
      result.current.setColumnOrder(["name", "owner", "stage", "notes"]);
      result.current.setColumnSizing({ name: 240 });
      result.current.setDensity("compact");
      result.current.setViewMode("Kanban");
      result.current.setSummaryExpanded(true);
    });

    expect(memoryStore.has(expectedKey)).toBe(true);
    unmount();

    const { result: remounted } = renderHook(() =>
      useDataGridPreferences({
        tableId: "crm.opportunities",
        columns: BASE_COLUMNS,
      }),
    );

    expect(remounted.current.preferences).toEqual({
      columnVisibility: {
        name: true,
        stage: true,
        owner: false,
        notes: true,
      },
      columnOrder: ["name", "owner", "stage", "notes"],
      columnSizing: { name: 240 },
      density: "compact",
      viewMode: "Kanban",
      summaryExpanded: true,
    });
  });

  it("isolates preferences across tenants and users and supports resetPreferences()", () => {
    const first = renderHook(
      ({ tenantId, userId }) =>
        useDataGridPreferences({
          tableId: "leads.grid",
          columns: BASE_COLUMNS,
          tenantId,
          userId,
        }),
      { initialProps: { tenantId: "tenant-1", userId: "user-1" } },
    );

    act(() => {
      first.result.current.setDensity("compact");
      first.result.current.setColumnVisibility({
        name: true,
        stage: false,
        owner: true,
        notes: false,
      });
    });

    // Switch tenant -> fresh defaults
    first.rerender({ tenantId: "tenant-2", userId: "user-1" });
    expect(first.result.current.preferences.density).toBe("comfortable");
    expect(first.result.current.preferences.columnVisibility.stage).toBe(true);

    // Switch back to tenant-1 -> saved preferences return
    first.rerender({ tenantId: "tenant-1", userId: "user-1" });
    expect(first.result.current.preferences.density).toBe("compact");
    expect(first.result.current.preferences.columnVisibility.stage).toBe(false);

    // resetPreferences() clears override and honors defaultHidden
    act(() => {
      first.result.current.resetPreferences();
    });
    expect(memoryStore.has("scripe:datagrid:v1:tenant-1:user-1:leads.grid")).toBe(false);
    expect(first.result.current.preferences.density).toBe("comfortable");
    expect(first.result.current.preferences.columnVisibility).toEqual({
      name: true,
      stage: true,
      owner: true,
      notes: false,
    });
  });

  it("validates loaded prefs: prunes stale keys, enforces locked visible, and merges new columns", () => {
    const reconciled = reconcileDataGridPreferences(
      {
        columnVisibility: {
          name: false, // locked -> must stay true
          stage: false,
          removedCol: false, // stale -> pruned
        },
        columnOrder: ["removedCol", "owner", "name"],
        columnSizing: { removedCol: 200, name: 300 },
        density: "compact",
      },
      [...BASE_COLUMNS, { key: "source", label: "Source", defaultHidden: true }],
    );

    expect(reconciled.columnVisibility).toEqual({
      name: true,
      stage: false,
      owner: true,
      notes: false,
      source: false,
    });
    expect(reconciled.columnOrder).toEqual(["owner", "name", "stage", "notes", "source"]);
    expect(reconciled.columnSizing).toEqual({ name: 300 });
    expect(reconciled.density).toBe("compact");
  });

  it("handles corrupt JSON, storage exceptions, and persistPreferences=false safely", () => {
    memoryStore.set("scripe:datagrid:v1:default:anon:broken", "{not-valid-json");
    const { result } = renderHook(() =>
      useDataGridPreferences({
        tableId: "broken",
        columns: BASE_COLUMNS,
      }),
    );
    expect(result.current.preferences.columnVisibility.name).toBe(true);

    // Storage throws on getItem/setItem
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: vi.fn(() => {
          throw new Error("SecurityError");
        }),
        setItem: vi.fn(() => {
          throw new Error("QuotaExceededError");
        }),
        removeItem: vi.fn(() => {
          throw new Error("SecurityError");
        }),
      },
    });

    const { result: throwingHook } = renderHook(() =>
      useDataGridPreferences({
        tableId: "restricted",
        columns: BASE_COLUMNS,
      }),
    );
    act(() => {
      throwingHook.current.setDensity("compact");
      throwingHook.current.resetPreferences();
    });
    expect(throwingHook.current.preferences.density).toBe("comfortable");

    // Disabled persistence skips storage completely
    const freshStore = installMemoryStorage();
    const { result: disabledHook } = renderHook(() =>
      useDataGridPreferences({
        tableId: "no-persist",
        columns: BASE_COLUMNS,
        persistPreferences: false,
      }),
    );
    expect(disabledHook.current.storageKey).toBeNull();
    act(() => {
      disabledHook.current.setDensity("compact");
    });
    expect(freshStore.size).toBe(0);
  });
  describe("API key activity layout ownership", () => {
    const tableId = "user.apikeys.activity";
    const owner = { tenantId: "tenant-a", id: "operator-a" };
    const scope = "scripe:datagrid:v1:tenant-a:operator-a:";
    const historicalKey = scope + "admin.apikeys.activity";
    const currentKey = scope + tableId;
    const historical = JSON.stringify({
      density: "compact",
      columnOrder: ["obsolete", "stage", "name"],
      columnVisibility: { name: false, stage: false, obsolete: true },
    });
    const initial = useAppStore.getState();
    const initialPrincipal = getActivePrincipalKey();

    function mount(options: Partial<UseDataGridPreferencesOptions<SampleItem>> = {}) {
      return renderHook(() =>
        useDataGridPreferences({ columns: BASE_COLUMNS, tableId, ...options }),
      );
    }

    beforeEach(() => {
      useAppStore.setState({
        user: owner as never,
        isAuthenticated: true,
        principalType: "user",
        isAuthTransitioning: false,
      });
      setActivePrincipalKey("v2:user:tenant-a:operator-a");
      memoryStore.set(historicalKey, historical);
    });

    afterEach(() => {
      setActivePrincipalKey(initialPrincipal);
      useAppStore.setState(initial);
    });

    it("recovers only authorized columns without writing until an explicit edit", () => {
      const mounted = mount();
      expect(mounted.result.current.storageKey).toBe(currentKey);
      expect(mounted.result.current.preferences).toMatchObject({
        density: "compact",
        columnOrder: ["stage", "name", "owner", "notes"],
        columnVisibility: { name: true, stage: false },
      });
      expect(mounted.result.current.preferences.columnVisibility).not.toHaveProperty("obsolete");
      expect(memoryStore.has(currentKey)).toBe(false);
      act(() => mounted.result.current.setDensity("default"));
      mounted.unmount();
      expect(mount().result.current.preferences.density).toBe("default");
      expect(memoryStore.get(historicalKey)).toBe(historical);
    });

    it.each(['{"density":"default"}', "{bad", "", "null"])(
      "prefers an existing current value %s even when unreadable",
      (raw) => {
        memoryStore.set(currentKey, raw);
        expect(mount().result.current.preferences.density).toBe(
          raw.includes("default") ? "default" : "comfortable",
        );
        expect(window.localStorage.getItem).not.toHaveBeenCalledWith(historicalKey);
        expect(memoryStore.get(currentKey)).toBe(raw);
      },
    );

    it("keeps reset effective on remount without erasing the historical layout", () => {
      const mounted = mount();
      act(() => mounted.result.current.resetPreferences());
      mounted.unmount();
      const reset = mount();
      expect(reset.result.current.preferences.density).toBe("comfortable");
      expect(memoryStore.get(historicalKey)).toBe(historical);
      act(() => reset.result.current.setDensity("default"));
      expect(mount().result.current.preferences.density).toBe("default");
    });

    it("protects the current layout from a customer account with the same tenant and ID", () => {
      const mounted = mount();
      act(() => mounted.result.current.setDensity("default"));
      const saved = memoryStore.get(currentKey);
      expect(saved).toBeDefined();
      vi.mocked(window.localStorage.getItem).mockClear();
      act(() => {
        setActivePrincipalKey("v2:customer_account:tenant-a:operator-a");
        useAppStore.setState({ principalType: "customer_account" });
      });
      expect(mounted.result.current.preferences.density).toBe("comfortable");
      expect(mounted.result.current.storageKey).toBeNull();
      act(() => mounted.result.current.setDensity("compact"));
      act(() => mounted.result.current.resetPreferences());
      expect(window.localStorage.getItem).not.toHaveBeenCalledWith(currentKey);
      expect(window.localStorage.getItem).not.toHaveBeenCalledWith(historicalKey);
      expect(memoryStore.get(currentKey)).toBe(saved);
      act(() => {
        setActivePrincipalKey("v2:user:tenant-a:operator-a");
        useAppStore.setState({ principalType: "user" });
      });
      expect(mounted.result.current.preferences.density).toBe("default");
      expect(memoryStore.get(historicalKey)).toBe(historical);
    });

    it("drops a recovered layout on family change and restores only for its original owner", () => {
      const mounted = mount();
      expect(mounted.result.current.preferences.density).toBe("compact");
      act(() => useAppStore.setState({ principalType: "customer_account" }));
      expect(mounted.result.current.preferences.density).toBe("comfortable");
      act(() => useAppStore.setState({ principalType: "user" }));
      expect(mounted.result.current.preferences.density).toBe("compact");
      act(() => useAppStore.setState({ isAuthenticated: false }));
      expect(mounted.result.current.preferences.density).toBe("comfortable");
    });

    it.each([
      { isAuthenticated: false },
      { isAuthTransitioning: true },
      { principalType: "customer_account" as const },
      { principalType: null },
      { user: null },
      { user: { ...owner, id: "operator-b" } as never },
      { user: { ...owner, tenantId: "tenant-b" } as never },
      { user: { tenantId: owner.tenantId, username: owner.id } as never },
    ])("rejects an unverified store owner %j even with explicit overrides", (state) => {
      useAppStore.setState(state);
      expect(
        mount({ tenantId: owner.tenantId, userId: owner.id }).result.current.preferences.density,
      ).toBe("comfortable");
      expect(window.localStorage.getItem).not.toHaveBeenCalledWith(historicalKey);
    });

    it.each([null, "v2:user:tenant-b:operator-a", "v2:user:tenant-a:operator-b"])(
      "rejects a missing or different active tab principal %s",
      (key) => {
        setActivePrincipalKey(key);
        expect(mount().result.current.preferences.density).toBe("comfortable");
        expect(window.localStorage.getItem).not.toHaveBeenCalledWith(historicalKey);
      },
    );

    it.each(["null", "{bad"])(
      "ignores an unreadable historical layout %s without repair writes",
      (raw) => {
        memoryStore.set(historicalKey, raw);
        expect(mount().result.current.preferences.density).toBe("comfortable");
        expect(memoryStore.has(currentKey)).toBe(false);
        expect(memoryStore.get(historicalKey)).toBe(raw);
      },
    );

    it.each([
      ["default", owner.id],
      ["platform", owner.id],
      [owner.tenantId, "anon"],
      ["tenant:a", owner.id],
      [owner.tenantId, "operator:a"],
    ])("rejects a placeholder or ambiguous scope %s/%s", (tenantId, id) => {
      setActivePrincipalKey(`v2:user:${tenantId}:${id}`);
      useAppStore.setState({ user: { tenantId, id } as never });
      const key = `scripe:datagrid:v1:${tenantId}:${id}:admin.apikeys.activity`;
      memoryStore.set(key, historical);
      expect(mount().result.current.preferences.density).toBe("comfortable");
      expect(window.localStorage.getItem).not.toHaveBeenCalledWith(key);
    });

    it("never carries a recovered layout or pending write to another authenticated actor", () => {
      const mounted = mount();
      expect(mounted.result.current.preferences.density).toBe("compact");
      act(() => {
        mounted.result.current.setDensity("default");
        setActivePrincipalKey("v2:user:tenant-a:operator-b");
        useAppStore.setState({ user: { ...owner, id: "operator-b" } as never });
      });
      expect(mounted.result.current.preferences.density).toBe("comfortable");
      expect(memoryStore.has(currentKey.replace("operator-a", "operator-b"))).toBe(false);
      expect(memoryStore.get(historicalKey)).toBe(historical);
    });

    it("cannot overwrite the retained key through a direct table request", () => {
      const retained = mount({ tableId: "admin.apikeys.activity" });
      act(() => retained.result.current.setDensity("default"));
      act(() => retained.result.current.resetPreferences());
      expect(memoryStore.get(historicalKey)).toBe(historical);
    });

    it("keeps the current platform layout while excluding the default tenant from recovery", () => {
      const platformKey = currentKey.replace("tenant-a", "default");
      const retained = historicalKey.replace("tenant-a", "default");
      memoryStore.set(platformKey, JSON.stringify({ density: "default" }));
      memoryStore.set(retained, historical);
      setActivePrincipalKey("v2:user:platform:operator-a");
      useAppStore.setState({ user: { ...owner, tenantId: null, isSuperUser: true } as never });
      const mounted = mount();
      expect(mounted.result.current.preferences.density).toBe("default");
      act(() => mounted.result.current.setDensity("compact"));
      expect(JSON.parse(memoryStore.get(platformKey)!)).toMatchObject({ density: "compact" });
      act(() => mounted.result.current.resetPreferences());
      mounted.unmount();
      expect(mount().result.current.preferences.density).toBe("comfortable");
      expect(window.localStorage.getItem).not.toHaveBeenCalledWith(retained);
    });

    it.each(["queued reset", "late reset", "late edit"])(
      "does not apply an old actor's %s to a new layout",
      (operation) => {
        const nextKey = currentKey.replace("operator-a", "operator-b");
        const nextLayout = JSON.stringify({ density: "default" });
        memoryStore.set(nextKey, nextLayout);
        const mounted = mount();
        const previous = mounted.result.current;
        act(() => {
          if (operation === "queued reset") previous.resetPreferences();
          setActivePrincipalKey("v2:user:tenant-a:operator-b");
          useAppStore.setState({ user: { ...owner, id: "operator-b" } as never });
        });
        if (operation === "late reset") act(() => previous.resetPreferences());
        if (operation === "late edit") act(() => previous.setDensity("compact"));
        expect(mounted.result.current.preferences.density).toBe("default");
        expect(memoryStore.get(nextKey)).toBe(nextLayout);
        expect(memoryStore.get(currentKey)).toBe(operation === "queued reset" ? "null" : undefined);
        expect(memoryStore.get(historicalKey)).toBe(historical);
      },
    );

    it("expires captured mutations after leaving and returning to the same layout", () => {
      const mounted = mount();
      const previous = mounted.result.current;
      act(() => {
        setActivePrincipalKey("v2:user:tenant-a:operator-b");
        useAppStore.setState({ user: { ...owner, id: "operator-b" } as never });
      });
      act(() => {
        setActivePrincipalKey("v2:user:tenant-a:operator-a");
        useAppStore.setState({ user: owner as never });
      });
      act(() => previous.resetPreferences());
      act(() => previous.setDensity("default"));
      expect(mounted.result.current.preferences.density).toBe("compact");
      expect(memoryStore.has(currentKey)).toBe(false);
      act(() => mounted.result.current.setDensity("default"));
      expect(mounted.result.current.preferences.density).toBe("default");
    });

    it("does not generalize the fallback or access layouts when persistence is disabled", () => {
      memoryStore.set(scope + "admin.apikeys.other", historical);
      expect(mount({ tableId: "user.apikeys.other" }).result.current.preferences.density).toBe(
        "comfortable",
      );
      const disabled = mount({ persistPreferences: false });
      expect(disabled.result.current.preferences.density).toBe("comfortable");
      act(() => disabled.result.current.setDensity("default"));
      act(() => disabled.result.current.resetPreferences());
      expect(window.localStorage.getItem).not.toHaveBeenCalledWith(historicalKey);
      expect(memoryStore.has(currentKey)).toBe(false);
      expect(memoryStore.get(historicalKey)).toBe(historical);
    });
  });
});
