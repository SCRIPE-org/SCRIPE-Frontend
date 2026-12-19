import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useCrudViewMode } from "./useCrudViewMode";
import { useCrudToolbarSearch } from "../components/crud-workspace-toolbar";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("CRUD workspace", () => {
  it("uses a supported default, exits table focus and keeps a valid manual choice", () => {
    const { result, rerender } = renderHook(
      (tableOnly: boolean) =>
        useCrudViewMode({
          defaultView: "Kanban",
          viewModes: tableOnly ? ["Table"] : ["Table", "CardGrid", "Calendar"],
        }),
      { initialProps: false },
    );
    expect(result.current.activeViewMode).toBe("Table");
    act(() => result.current.setIsTableFocusMode(true));
    act(() => result.current.setActiveViewMode("Calendar"));
    expect(result.current.isTableFocusMode).toBe(false);
    expect(result.current.activeViewMode).toBe("Calendar");
    rerender(true);
    expect(result.current.activeViewMode).toBe("Table");
    rerender(false);
    expect(result.current.activeViewMode).toBe("Calendar");
    expect(result.current.showToolbarViewSwitcher).toBe(false);
  });

  it("emits the latest query once and clears without replaying a pending search", () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      (value: string) => useCrudToolbarSearch({ value, onChange }, true, 300),
      { initialProps: "" },
    );
    act(() => result.current?.change("م"));
    act(() => result.current?.change("ملعب"));
    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(onChange).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onChange).toHaveBeenCalledWith("ملعب");
    rerender("ملعب");
    act(() => result.current?.change("pending"));
    act(() => result.current?.clear());
    act(() => {
      vi.runAllTimers();
    });
    expect(onChange.mock.calls).toEqual([["ملعب"], [""]]);
    rerender("external");
    expect(result.current?.value).toBe("external");
    act(() => {
      vi.runAllTimers();
    });
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("drops pending input on access loss, even after access returns", () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      (enabled: boolean) => useCrudToolbarSearch({ value: "", onChange }, enabled),
      { initialProps: true },
    );
    act(() => result.current?.change("pending"));
    rerender(false);
    act(() => {
      vi.advanceTimersByTime(350);
    });
    rerender(true);
    act(() => {
      vi.advanceTimersByTime(350);
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(result.current?.value).toBe("");
  });
});
