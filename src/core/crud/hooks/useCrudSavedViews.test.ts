import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useCrudSavedViews } from "./useCrudSavedViews";
import type { CrudSavedView } from "../types";

const views: CrudSavedView[] = [
  { id: "first", label: "First" },
  { id: "default", label: "Default", isDefault: true, sortColumn: "date", density: "compact" },
  { id: "recent", label: "الأحدث", sortColumn: "date", sortDirection: "desc" },
];

describe("saved view state", () => {
  it("follows the controlled ID, default, first and empty fallback order without side effects", () => {
    const onSavedViewChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ savedViews, activeSavedViewId }) =>
        useCrudSavedViews({ savedViews, activeSavedViewId, onSavedViewChange }, {}),
      { initialProps: { savedViews: views, activeSavedViewId: "recent" } },
    );
    expect(result.current.activeSavedView).toBe(views[2]);
    rerender({ savedViews: views, activeSavedViewId: "unknown" });
    expect(result.current.activeSavedView).toBe(views[1]);
    rerender({ savedViews: [views[0]], activeSavedViewId: "unknown" });
    expect(result.current.activeSavedView).toBe(views[0]);
    rerender({ savedViews: [], activeSavedViewId: "unknown" });
    expect(result.current.activeSavedView).toBeUndefined();
    act(() => result.current.selectById("default"));
    expect(onSavedViewChange).not.toHaveBeenCalled();
  });

  it("applies server ordering before callbacks and keeps density when the next view omits it", () => {
    const onSavedViewChange = vi.fn();
    const handleSortChange = vi.fn();
    const { result } = renderHook(() =>
      useCrudSavedViews({ savedViews: views, onSavedViewChange }, { handleSortChange }),
    );
    act(() => result.current.selectById("default"));
    expect(handleSortChange).toHaveBeenCalledWith("date", "asc");
    expect(handleSortChange).toHaveBeenCalledBefore(onSavedViewChange);
    act(() => result.current.handleSelectSavedView(views[2]));
    expect(handleSortChange).toHaveBeenLastCalledWith("date", "desc");
    expect(onSavedViewChange).toHaveBeenLastCalledWith(views[2]);
    expect(result.current.tableDensityOverride).toBe("compact");
    expect(result.current.activeSavedView).toBe(views[1]);
  });

  it("leaves sorting to the table in client mode", () => {
    const handleSortChange = vi.fn();
    const onSavedViewChange = vi.fn();
    const { result } = renderHook(() =>
      useCrudSavedViews(
        { savedViews: views, clientSideSorting: true, onSavedViewChange },
        { handleSortChange },
      ),
    );
    act(() => result.current.selectById("recent"));
    expect(handleSortChange).not.toHaveBeenCalled();
    expect(onSavedViewChange).toHaveBeenCalledWith(views[2]);
  });
});
