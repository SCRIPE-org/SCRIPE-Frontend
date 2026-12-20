import React from "react";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom";

const mockAuthState = {
  isAuthenticated: true,
  tenantCode: "tenant-1",
};

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (selector: (s: typeof mockAuthState) => unknown) => selector(mockAuthState),
}));

vi.mock("@core/config/tenant-defaults", () => ({
  isTenantLocked: () => false,
}));

vi.mock("@core/providers/tenant-branding-provider", () => ({
  invalidateTenantBrandingCache: vi.fn(),
}));

import { STORAGE_KEYS } from "@core/config/storage-keys";
import { SettingsProvider } from "../settings-provider";

function flushRaf(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

describe("SettingsProvider html[data-shell] MutationObserver sync (SCRIPE-816)", () => {
  const storageBacking = new Map<string, string>();

  beforeEach(() => {
    vi.clearAllMocks();
    storageBacking.clear();
    document.documentElement.removeAttribute("data-shell");
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("data-light-bg-theme");
    document.documentElement.removeAttribute("data-bg-mode");
    document.documentElement.style.removeProperty("--bg-override");

    vi.spyOn(window.localStorage, "getItem").mockImplementation(
      (key: string) => storageBacking.get(key) ?? null,
    );
    vi.spyOn(window.localStorage, "setItem").mockImplementation((key: string, val: string) => {
      storageBacking.set(key, val);
    });
    vi.spyOn(window.localStorage, "removeItem").mockImplementation((key: string) => {
      storageBacking.delete(key);
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    document.documentElement.removeAttribute("data-shell");
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("data-light-bg-theme");
    document.documentElement.removeAttribute("data-bg-mode");
    document.documentElement.style.removeProperty("--bg-override");
  });

  it("strips legacy cosmetic attrs under adaptive and restores them on data-shell mutation to legacy-nexus", async () => {
    storageBacking.set(
      STORAGE_KEYS.DASHBOARD_SETTINGS,
      JSON.stringify({
        colorTheme: "rose",
        colorThemeCustomized: true,
        lightBackgroundTheme: "warm",
        backgroundMode: "gradient",
        gradientDirection: "to-r",
        gradientStartColor: "#111111",
        gradientEndColor: "#222222",
      }),
    );

    const root = document.documentElement;
    root.setAttribute("data-shell", "adaptive");
    root.setAttribute("data-theme", "rose");
    root.style.setProperty("--bg-override", "linear-gradient(90deg, #111111, #222222)");

    render(
      <SettingsProvider>
        <div>child</div>
      </SettingsProvider>,
    );

    await waitFor(async () => {
      await flushRaf();
      expect(root.hasAttribute("data-theme")).toBe(false);
      expect(root.hasAttribute("data-bg-mode")).toBe(false);
      expect(root.style.getPropertyValue("--bg-override")).toBe("");
    });

    // Simulate cross-tab storage, kill-switch, or route-unmount reset (no SHELL_CHANGE_EVENT)
    await act(async () => {
      root.setAttribute("data-shell", "legacy-nexus");
      await Promise.resolve();
      await flushRaf();
    });

    await waitFor(() => {
      expect(root.getAttribute("data-theme")).toBe("rose");
      expect(root.getAttribute("data-light-bg-theme")).toBe("warm");
      expect(root.getAttribute("data-bg-mode")).toBe("gradient");
      expect(root.style.getPropertyValue("--bg-override")).toBe(
        "linear-gradient(90deg, #111111, #222222)",
      );
    });
  });
});
