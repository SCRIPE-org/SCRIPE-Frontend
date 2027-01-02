import React from "react";
import { act, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { useFormErrorFocus } from "./useFormErrorFocus";

function LazyFormHarness({
  showLazyControl,
  onReady,
}: {
  showLazyControl: boolean;
  onReady?: (focusFirstErrorField: (fieldName: string) => void) => void;
}) {
  const { formRef, focusFirstErrorField } = useFormErrorFocus();
  React.useEffect(() => {
    onReady?.(focusFirstErrorField);
  }, [focusFirstErrorField, onReady]);

  return (
    <form ref={formRef}>
      <button type="submit">Save</button>
      <div data-field-name="phone">
        {showLazyControl ? (
          <input id="phone" name="phone" aria-label="Phone" />
        ) : (
          <div aria-hidden="true">Loading skeleton</div>
        )}
      </div>
      <div data-field-name="notes">
        <input id="notes" name="notes" aria-label="Notes" />
      </div>
    </form>
  );
}

describe("useFormErrorFocus", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it.each([
    ["OS", true, false, "instant"],
    ["in-app", false, true, "instant"],
    ["default", false, false, "smooth"],
  ] as const)("uses the %s motion preference when focus runs", (_, os, app, behavior) => {
    let triggerFocus: ((name: string) => void) | undefined;
    const root = document.documentElement;
    const previous = root.dataset.reducedMotion;
    const scroll = vi.fn();
    try {
      render(
        <LazyFormHarness
          showLazyControl={true}
          onReady={(fn) => {
            triggerFocus = fn;
          }}
        />,
      );
      const field = screen.getByRole("textbox", { name: "Phone" });
      const anchor = field.closest<HTMLElement>("[data-field-name]")!;
      anchor.scrollIntoView = scroll;
      act(() => {
        triggerFocus?.("phone");
        // Preferences can change during the delay before the field is focused.
        vi.stubGlobal("matchMedia", (query: string) => ({
          matches: os && query === "(prefers-reduced-motion: reduce)",
        }));
        root.dataset.reducedMotion = String(app);
        vi.advanceTimersByTime(50);
      });
      expect(scroll).toHaveBeenCalledExactlyOnceWith({ behavior, block: "center" });
      expect(field).toHaveFocus();
    } finally {
      if (previous === undefined) delete root.dataset.reducedMotion;
      else root.dataset.reducedMotion = previous;
      vi.unstubAllGlobals();
    }
  });

  it("focuses an eager control after the initial delay without starting an observer", () => {
    const observeSpy = vi.spyOn(MutationObserver.prototype, "observe");
    let triggerFocus: ((name: string) => void) | undefined;

    render(
      <LazyFormHarness
        showLazyControl={true}
        onReady={(fn) => {
          triggerFocus = fn;
        }}
      />,
    );

    act(() => {
      triggerFocus?.("phone");
      vi.advanceTimersByTime(50);
    });

    expect(screen.getByRole("textbox", { name: "Phone" })).toHaveFocus();
    expect(observeSpy).not.toHaveBeenCalled();
  });

  it("focuses a lazy-mounted control once its Suspense skeleton is replaced and disconnects the observer", async () => {
    const disconnectSpy = vi.spyOn(MutationObserver.prototype, "disconnect");
    let triggerFocus: ((name: string) => void) | undefined;

    const { rerender } = render(
      <LazyFormHarness
        showLazyControl={false}
        onReady={(fn) => {
          triggerFocus = fn;
        }}
      />,
    );

    const submitButton = screen.getByRole("button", { name: "Save" });
    submitButton.focus();

    act(() => {
      triggerFocus?.("phone");
      vi.advanceTimersByTime(50);
    });

    expect(submitButton).toHaveFocus();

    rerender(
      <LazyFormHarness
        showLazyControl={true}
        onReady={(fn) => {
          triggerFocus = fn;
        }}
      />,
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByRole("textbox", { name: "Phone" })).toHaveFocus();
    expect(disconnectSpy).toHaveBeenCalled();
  });

  it("respects user focus changes while waiting for a lazy control to mount", async () => {
    let triggerFocus: ((name: string) => void) | undefined;

    const { rerender } = render(
      <LazyFormHarness
        showLazyControl={false}
        onReady={(fn) => {
          triggerFocus = fn;
        }}
      />,
    );

    const submitButton = screen.getByRole("button", { name: "Save" });
    const notesInput = screen.getByRole("textbox", { name: "Notes" });
    submitButton.focus();

    act(() => {
      triggerFocus?.("phone");
      vi.advanceTimersByTime(50);
    });

    notesInput.focus();

    rerender(
      <LazyFormHarness
        showLazyControl={true}
        onReady={(fn) => {
          triggerFocus = fn;
        }}
      />,
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(notesInput).toHaveFocus();
  });

  it("disconnects pending observer on timeout and unmount", () => {
    const disconnectSpy = vi.spyOn(MutationObserver.prototype, "disconnect");
    const { result, unmount } = renderHook(() => useFormErrorFocus());
    const form = document.createElement("form");
    const field = document.createElement("div");
    field.setAttribute("data-field-name", "avatar");
    form.appendChild(field);
    document.body.appendChild(form);
    (result.current.formRef as React.MutableRefObject<HTMLFormElement | null>).current = form;

    act(() => {
      result.current.focusFirstErrorField("avatar");
      vi.advanceTimersByTime(50);
    });

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(disconnectSpy).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.focusFirstErrorField("avatar");
      vi.advanceTimersByTime(50);
    });

    unmount();
    expect(disconnectSpy).toHaveBeenCalledTimes(2);
    form.remove();
  });
});
