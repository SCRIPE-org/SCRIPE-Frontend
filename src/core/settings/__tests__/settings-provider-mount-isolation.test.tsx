import React from "react";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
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

import { SettingsProvider } from "../settings-provider";
import { useSettings } from "../context";
import { STORAGE_KEYS } from "@core/config/storage-keys";

function SettingsHarness() {
  const { colorTheme, updateSetting, resetSettings, importSettings, _hasHydrated } =
    useSettings() as ReturnType<typeof useSettings> & { _hasHydrated?: boolean };
  return (
    <div>
      <span data-testid="hydrated">{String(_hasHydrated ?? true)}</span>
      <span data-testid="theme">{colorTheme}</span>
      <button type="button" onClick={() => updateSetting("colorTheme", "rose")}>
        set-dark
      </button>
      <button type="button" onClick={() => resetSettings()}>
        reset
      </button>
      <button type="button" onClick={() => importSettings(JSON.stringify({ colorTheme: "lime" }))}>
        import-light
      </button>
    </div>
  );
}

describe("SettingsProvider mount, hydration, and reload PUT isolation", () => {
  const storageBacking = new Map<string, string>();

  beforeEach(() => {
    vi.clearAllMocks();
    storageBacking.clear();
    mockAuthState.isAuthenticated = true;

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
  });

  it("emits ZERO settings-changed or localStorage override writes on mount, F5 hydration, server reload events, or logout", async () => {
    storageBacking.set(
      STORAGE_KEYS.DASHBOARD_SETTINGS,
      JSON.stringify({ colorTheme: "rose", autoSave: true }),
    );
    const settingsChangedSpy = vi.fn();
    window.addEventListener("settings-changed", settingsChangedSpy);
    const setItemSpy = vi.spyOn(window.localStorage, "setItem");

    const { getByTestId, rerender } = render(
      <SettingsProvider>
        <SettingsHarness />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(getByTestId("hydrated")).toHaveTextContent("true");
    });

    // Wait a macrotask turn to ensure any delayed queueMicrotask effects would have settled
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 25));
    });

    expect(settingsChangedSpy).not.toHaveBeenCalled();
    expect(setItemSpy).not.toHaveBeenCalled();

    // Simulate backend hydration reload events
    await act(async () => {
      window.dispatchEvent(new CustomEvent("admin-settings-loaded"));
      window.dispatchEvent(new CustomEvent("tenant-branding-loaded"));
      await new Promise((resolve) => setTimeout(resolve, 25));
    });

    expect(settingsChangedSpy).not.toHaveBeenCalled();
    expect(setItemSpy).not.toHaveBeenCalled();

    // Simulate logout transition
    mockAuthState.isAuthenticated = false;
    rerender(
      <SettingsProvider>
        <SettingsHarness />
      </SettingsProvider>,
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 25));
    });

    expect(settingsChangedSpy).not.toHaveBeenCalled();
    expect(setItemSpy).not.toHaveBeenCalled();

    window.removeEventListener("settings-changed", settingsChangedSpy);
  });

  it("persists and emits settings-changed strictly on explicit user mutations when unlocked", async () => {
    const events: Array<{ changedField?: string; source?: string }> = [];
    const listener = (e: Event) => {
      events.push((e as CustomEvent).detail);
    };
    window.addEventListener("settings-changed", listener);

    const { getByTestId, getByText } = render(
      <SettingsProvider>
        <SettingsHarness />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(getByTestId("hydrated")).toHaveTextContent("true");
    });
    expect(events).toHaveLength(0);

    await act(async () => {
      getByText("set-dark").click();
    });
    expect(getByTestId("theme")).toHaveTextContent("rose");
    expect(events).toEqual([{ changedField: "colorTheme", source: "user" }]);

    await act(async () => {
      getByText("import-light").click();
    });
    expect(events).toEqual([
      { changedField: "colorTheme", source: "user" },
      { changedField: "import", source: "user" },
    ]);

    await act(async () => {
      getByText("reset").click();
    });
    expect(events).toEqual([
      { changedField: "colorTheme", source: "user" },
      { changedField: "import", source: "user" },
      { changedField: "reset", source: "user" },
    ]);

    window.removeEventListener("settings-changed", listener);
  });

  it("blocks updateSetting, resetSettings, and importSettings when tenant locks admin overrides", async () => {
    storageBacking.set(
      STORAGE_KEYS.PREF_DASHBOARD_SETTINGS,
      JSON.stringify({ _allowAdminOverride: false, colorTheme: "lime" }),
    );
    const settingsChangedSpy = vi.fn();
    window.addEventListener("settings-changed", settingsChangedSpy);

    const { getByTestId, getByText } = render(
      <SettingsProvider>
        <SettingsHarness />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(getByTestId("hydrated")).toHaveTextContent("true");
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    await act(async () => {
      getByText("set-dark").click();
      getByText("import-light").click();
      getByText("reset").click();
    });

    expect(getByTestId("theme")).toHaveTextContent("lime");
    expect(settingsChangedSpy).not.toHaveBeenCalled();

    window.removeEventListener("settings-changed", settingsChangedSpy);
  });
});
