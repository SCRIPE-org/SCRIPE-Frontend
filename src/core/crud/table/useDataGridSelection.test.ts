import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useDataGridSelection } from "./useDataGridSelection";

const page = {
  rowIdsInOrder: ["b", "a"],
  excludedIds: ["b"],
  authorizedFilterChips: [],
  appliedSearch: "team",
};
describe("data grid selection", () => {
  it("uses sorted page order, keeps off-page IDs and respects the legacy selection prop", () => {
    const onSelectionChange = vi.fn();
    const { result } = renderHook(() =>
      useDataGridSelection({ ...page, selectedItems: ["other", "a"], onSelectionChange }),
    );
    expect(result.current.someSelected).toBe(true);
    expect(result.current.allSelected).toBe(false);
    act(() => result.current.handleToggleOne("a", true));
    expect(onSelectionChange).toHaveBeenLastCalledWith(["other", "a"]);
    act(() => result.current.handleToggleOne("b", true));
    expect(onSelectionChange).toHaveBeenLastCalledWith(["other", "a", "b"]);
    act(() => result.current.handleToggleAll(true));
    expect(onSelectionChange).toHaveBeenLastCalledWith(["b", "a"]);
  });
  it("never exposes stale all-matching state to a new search or restores it on return", () => {
    const onSelectAllMatchingChange = vi.fn(),
      onClearSelection = vi.fn();
    const observed: boolean[] = [];
    const { result, rerender } = renderHook(
      (appliedSearch: string) => {
        const selection = useDataGridSelection({
          ...page,
          appliedSearch,
          onSelectAllMatchingChange,
          onClearSelection,
          selectedIds: ["a"],
          invalidateSelectionOnQueryChange: true,
        });
        if (appliedSearch === "فريق") observed.push(selection.effectiveSelectAllMatching);
        return selection;
      },
      { initialProps: "team" },
    );
    act(() => result.current.handleSelectAllMatchingChange(true));
    expect(result.current.isRowChecked("b")).toBe(false);
    expect(result.current.isRowChecked("other")).toBe(true);
    rerender("فريق");
    expect(observed.length).toBeGreaterThan(0);
    expect(observed).not.toContain(true);
    expect(onSelectAllMatchingChange.mock.calls).toEqual([[true], [false]]);
    expect(onClearSelection).toHaveBeenCalledTimes(1);
    rerender("team");
    expect(result.current.effectiveSelectAllMatching).toBe(false);
    expect(onSelectAllMatchingChange).toHaveBeenCalledTimes(2);
  });
  it("preserves controlled state and only notifies once for a changed explicit scope", () => {
    const onSelectAllMatchingChange = vi.fn(),
      onClearSelection = vi.fn();
    const { result, rerender } = renderHook(
      (scope: string) =>
        useDataGridSelection({
          ...page,
          selectAllMatching: true,
          selectedIds: ["a"],
          selectionScopeKey: scope,
          onSelectAllMatchingChange,
          onClearSelection,
        }),
      { initialProps: "first" },
    );
    rerender("second");
    rerender("second");
    expect(onSelectAllMatchingChange.mock.calls).toEqual([[false]]);
    expect(result.current.effectiveSelectAllMatching).toBe(true);
    expect(onClearSelection).not.toHaveBeenCalled();
  });
  it("clears all matching when the owner changes even for identical public keys", () => {
    const notify = vi.fn();
    const { result, rerender } = renderHook(
      (queryScope: string) =>
        useDataGridSelection({
          ...page,
          queryScope,
          selectionScopeKey: "people",
          onSelectAllMatchingChange: notify,
        }),
      { initialProps: "one" },
    );
    act(() => result.current.handleSelectAllMatchingChange(true));
    rerender("two");
    expect(result.current.effectiveSelectAllMatching).toBe(false);
    expect(result.current.derivedSelectionScopeSignature).toBe("people");
    expect(notify.mock.calls).toEqual([[true], [false]]);
  });
});
