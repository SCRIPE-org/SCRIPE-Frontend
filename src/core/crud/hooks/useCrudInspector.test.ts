import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCrudInspector } from "./useCrudInspector";

afterEach(cleanup);

const rows = [
  { id: 0, name: "Pitch A" },
  { id: 2, name: "ملعب ب" },
];
const layoutPreset = "operational-split" as const;

describe("useCrudInspector", () => {
  it("auto-previews the first row without opening mobile details and removes stale results on paging", () => {
    const onRowSelect = vi.fn();
    const { result, rerender } = renderHook(
      (items: typeof rows) => useCrudInspector({ layoutPreset, onRowSelect }, items),
      { initialProps: rows },
    );
    expect(result.current.selectedRowId).toBe("0");
    expect(result.current.explicitSelectedSplitItem).toBeNull();
    expect(onRowSelect).not.toHaveBeenCalled();

    act(() => result.current.handleOperationalRowClick(rows[1]));
    expect(result.current.explicitSelectedSplitItem).toBe(rows[1]);
    expect(result.current.desktopInspectorItem).toBe(rows[1]);
    expect(onRowSelect).toHaveBeenCalledWith(rows[1]);

    rerender([rows[0]]);
    expect(result.current.explicitSelectedSplitItem).toBeNull();
    expect(result.current.desktopInspectorItem).toBe(rows[0]);
    rerender([]);
    expect(result.current.desktopInspectorItem).toBeNull();
    expect(result.current.selectedRowId).toBeNull();
    expect(onRowSelect).toHaveBeenCalledTimes(1);
  });

  it("respects controlled null and waits for the parent to confirm selection or dismissal", () => {
    const onRowSelect = vi.fn();
    const { result, rerender } = renderHook(
      (selectedRowId: string | null) =>
        useCrudInspector(
          { layoutPreset, selectedRowId, onRowSelect, autoSelectFirstInSplit: false },
          rows,
        ),
      { initialProps: null as string | null },
    );
    act(() => result.current.handleOperationalRowClick(rows[1]));
    expect(onRowSelect).toHaveBeenCalledWith(rows[1]);
    expect(result.current.desktopInspectorItem).toBeNull();
    rerender("2");
    expect(result.current.explicitSelectedSplitItem).toBe(rows[1]);
    act(() => result.current.handleClearOperationalSelection());
    expect(onRowSelect).toHaveBeenLastCalledWith(null);
    expect(result.current.explicitSelectedSplitItem).toBe(rows[1]);
    rerender(null);
    expect(result.current.explicitSelectedSplitItem).toBeNull();
    expect(result.current.desktopInspectorItem).toBeNull();
  });

  it("clears local selection and preserves a disabled auto-preview", () => {
    const { result } = renderHook(() =>
      useCrudInspector({ layoutPreset, autoSelectFirstInSplit: false }, rows),
    );
    act(() => result.current.handleOperationalRowClick(rows[0]));
    expect(result.current.explicitSelectedSplitItem).toBe(rows[0]);
    act(() => result.current.handleClearOperationalSelection());
    expect(result.current.selectedRowId).toBeNull();
    expect(result.current.explicitSelectedSplitItem).toBeNull();
  });
});
