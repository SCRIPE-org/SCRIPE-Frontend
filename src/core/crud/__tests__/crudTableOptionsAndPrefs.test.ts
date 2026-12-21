import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { crudTableRows } from "../crudTableOptions";
import { useDataGridPreferences } from "../table/useDataGridPreferences";

describe("crudTableRows operational-split & useDataGridPreferences viewMode", () => {
  it("invokes only selectRow on row click in operational-split mode without opening drawer/record host", () => {
    const selectRow = vi.fn();
    const openRecord = vi.fn();
    const openDrawer = vi.fn();

    const { activate } = crudTableRows<{ id: string; name: string }>({
      props: {
        config: {
          titleKey: "t",
          subtitleKey: "s",
          columns: [{ key: "name", label: "Name" }],
          layoutPreset: "operational-split",
          recordExperience: { registryKey: "test.split" },
        },
        renderDetailDrawer: () => null,
      },
      selectedRowId: null,
      drawerItem: null,
    });

    activate?.({ id: "row-1", name: "Pitch A" }, { selectRow, openRecord, openDrawer });
    expect(selectRow).toHaveBeenCalledTimes(1);
    expect(openRecord).not.toHaveBeenCalled();
    expect(openDrawer).not.toHaveBeenCalled();
  });

  it("does not write a stored override when setViewMode(undefined) is called before any override exists", () => {
    const setItemSpy = vi.spyOn(window.localStorage, "setItem");
    try {
      const { result } = renderHook(() =>
        useDataGridPreferences({
          tableId: "unit-test-grid",
          columns: [{ key: "name", label: "Name" }],
          persistPreferences: true,
        }),
      );

      act(() => {
        result.current.setViewMode(undefined);
      });
      expect(setItemSpy).not.toHaveBeenCalled();

      act(() => {
        result.current.setViewMode("CardGrid");
      });
      expect(result.current.preferences.viewMode).toBe("CardGrid");
      expect(setItemSpy).toHaveBeenCalled();
    } finally {
      setItemSpy.mockRestore();
    }
  });
});
