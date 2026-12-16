import { beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { clearNavigationCaches } from "../navigation-storage-cleanup";
import { clearNavigationCaches as reexportedClearNavigationCaches } from "@modules/auth/core/data/utils/auth-storage-cleanup";

describe("clearNavigationCaches", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("removes STORAGE_KEYS.NAV_STORE from localStorage", () => {
    const removeSpy = vi.spyOn(window.localStorage, "removeItem");

    clearNavigationCaches();

    expect(removeSpy).toHaveBeenCalledTimes(1);
    expect(removeSpy).toHaveBeenCalledWith(STORAGE_KEYS.NAV_STORE);
  });

  it("preserves identical reference via auth-storage-cleanup compatibility re-export", () => {
    expect(reexportedClearNavigationCaches).toBe(clearNavigationCaches);
  });

  it("no-ops safely when window is undefined (SSR)", () => {
    const windowSpy = vi.spyOn(globalThis, "window", "get").mockReturnValue(undefined as never);
    try {
      expect(() => clearNavigationCaches()).not.toThrow();
    } finally {
      windowSpy.mockRestore();
    }
  });
});
