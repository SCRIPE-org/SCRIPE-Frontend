import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAppStore } from "@core/store/useAppStore";
import {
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
});
