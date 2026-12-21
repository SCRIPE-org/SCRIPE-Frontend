import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useEffectiveReducedMotion } from "./use-effective-reduced-motion";

function installMatchMedia(initialMatches: boolean) {
  let matches = initialMatches;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();

  const mql = {
    get matches() {
      return matches;
    },
    media: "(prefers-reduced-motion: reduce)",
    onchange: null,
    addEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
      listeners.add(cb);
    },
    removeEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
      listeners.delete(cb);
    },
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => true,
  } as unknown as MediaQueryList;

  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => mql),
  );

  return {
    setMatches(next: boolean) {
      matches = next;
      const event = { matches: next } as MediaQueryListEvent;
      for (const listener of listeners) {
        listener(event);
      }
    },
  };
}

describe("useEffectiveReducedMotion", () => {
  afterEach(() => {
    delete document.documentElement.dataset.reducedMotion;
    vi.unstubAllGlobals();
  });

  it("reacts to both in-app data-reduced-motion attribute and OS media query changes", async () => {
    const media = installMatchMedia(false);
    const { result } = renderHook(() => useEffectiveReducedMotion());
    expect(result.current).toBe(false);

    await act(async () => {
      document.documentElement.dataset.reducedMotion = "true";
      await Promise.resolve();
    });
    expect(result.current).toBe(true);

    await act(async () => {
      delete document.documentElement.dataset.reducedMotion;
      await Promise.resolve();
    });
    expect(result.current).toBe(false);

    act(() => {
      media.setMatches(true);
    });
    expect(result.current).toBe(true);
  });
});
