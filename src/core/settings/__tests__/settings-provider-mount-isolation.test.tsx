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

  it("persists and emits real changed settings keys on explicit update, import, and reset when unlocked", async () => {
    const events: Array<{ changedField?: string; changedFields?: string[]; source?: string }> = [];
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
    expect(events).toEqual([
      { changedField: "colorTheme", changedFields: ["colorTheme"], source: "user" },
    ]);

    await act(async () => {
      getByText("import-light").click();
    });
    expect(events[1]?.changedField).toBe("colorTheme");
    expect(events[1]?.changedFields).toContain("colorTheme");
    expect(events[1]?.changedFields).not.toContain("import");
    expect(events[1]?.source).toBe("user");

    await act(async () => {
      getByText("reset").click();
    });
    expect(events[2]?.changedFields).toContain("colorTheme");
    expect(events[2]?.changedFields).not.toContain("reset");
    expect(events[2]?.source).toBe("user");

    window.removeEventListener("settings-changed", listener);
  });

  it("allows satellite colorThemeCustomized when only colorTheme is in _allowedAdminPaths", async () => {
    storageBacking.set(
      STORAGE_KEYS.PREF_DASHBOARD_SETTINGS,
      JSON.stringify({
        _allowAdminOverride: true,
        _allowedAdminPaths: ["colorTheme"],
        colorTheme: "lime",
        colorThemeCustomized: false,
      }),
    );
    const events: Array<{ changedField?: string; changedFields?: string[]; source?: string }> = [];
    const listener = (e: Event) => {
      events.push((e as CustomEvent).detail);
    };
    window.addEventListener("settings-changed", listener);

    function SatelliteHarness() {
      const { colorThemeCustomized, setColorThemeCustomized, _hasHydrated } =
        useSettings() as ReturnType<typeof useSettings> & { _hasHydrated?: boolean };
      return (
        <div>
          <span data-testid="hydrated">{String(_hasHydrated ?? true)}</span>
          <span data-testid="customized">{String(colorThemeCustomized)}</span>
          <button type="button" onClick={() => setColorThemeCustomized(true)}>
            mark-customized
          </button>
        </div>
      );
    }

    const { getByTestId, getByText } = render(
      <SettingsProvider>
        <SatelliteHarness />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(getByTestId("hydrated")).toHaveTextContent("true");
    });

    await act(async () => {
      getByText("mark-customized").click();
    });
    expect(getByTestId("customized")).toHaveTextContent("true");
    expect(events).toEqual([
      {
        changedField: "colorThemeCustomized",
        changedFields: ["colorThemeCustomized"],
        source: "user",
      },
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

  it("accumulates all batched changedFields from a single swatch action until flushed", async () => {
    storageBacking.set(
      STORAGE_KEYS.PREF_DASHBOARD_SETTINGS,
      JSON.stringify({
        _allowAdminOverride: true,
        _allowedAdminPaths: ["colorTheme"],
        colorTheme: "lime",
        colorThemeCustomized: false,
      }),
    );
    const events: Array<{ changedField?: string; changedFields?: string[]; source?: string }> = [];
    const listener = (e: Event) => {
      events.push((e as CustomEvent).detail);
    };
    window.addEventListener("settings-changed", listener);

    function BatchedSwatchHarness() {
      const { colorTheme, colorThemeCustomized, setColorTheme, setColorThemeCustomized } =
        useSettings();
      return (
        <div>
          <span data-testid="swatch-theme">{colorTheme}</span>
          <span data-testid="swatch-customized">{String(colorThemeCustomized)}</span>
          <button
            type="button"
            onClick={() => {
              setColorTheme("rose");
              setColorThemeCustomized(true);
            }}
          >
            pick-swatch
          </button>
          <button type="button" onClick={() => setColorTheme("amber")}>
            pick-theme-only
          </button>
        </div>
      );
    }

    const { getByTestId, getByText } = render(
      <SettingsProvider>
        <BatchedSwatchHarness />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(getByTestId("swatch-theme")).toHaveTextContent("lime");
    });

    await act(async () => {
      getByText("pick-swatch").click();
    });

    expect(getByTestId("swatch-theme")).toHaveTextContent("rose");
    expect(getByTestId("swatch-customized")).toHaveTextContent("true");
    expect(events).toHaveLength(1);
    expect(events[0]?.changedFields).toEqual(
      expect.arrayContaining(["colorTheme", "colorThemeCustomized"]),
    );
    expect(events[0]?.changedFields).toHaveLength(2);

    // Subsequent single update emits only the new field, confirming pending keys were cleared
    await act(async () => {
      getByText("pick-theme-only").click();
    });
    expect(events).toHaveLength(2);
    expect(events[1]?.changedFields).toEqual(["colorTheme"]);

    window.removeEventListener("settings-changed", listener);
  });

  it("promotes _awaitingInitialTenantVersion when tenant branding arrives later while still invalidating genuinely stale caches", async () => {
    storageBacking.set(
      STORAGE_KEYS.DASHBOARD_SETTINGS,
      JSON.stringify({
        fontSize: "large",
        _basedOnVersion: 0,
        _awaitingInitialTenantVersion: true,
      }),
    );

    function FontSizeProbe() {
      const { fontSize } = useSettings();
      return <span data-testid="font-size">{fontSize}</span>;
    }

    render(
      <SettingsProvider>
        <FontSizeProbe />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(document.querySelector('[data-testid="font-size"]')).toHaveTextContent("large");
    });

    // Tenant branding arrives with _settingsVersion: 5 -> fresh hydration survives & is promoted
    storageBacking.set(
      STORAGE_KEYS.PREF_DASHBOARD_SETTINGS,
      JSON.stringify({ _settingsVersion: 5, _allowAdminOverride: true }),
    );
    await act(async () => {
      window.dispatchEvent(new Event("tenant-branding-loaded"));
    });

    await waitFor(() => {
      expect(document.querySelector('[data-testid="font-size"]')).toHaveTextContent("large");
      const promoted = JSON.parse(storageBacking.get(STORAGE_KEYS.DASHBOARD_SETTINGS) || "{}");
      expect(promoted._basedOnVersion).toBe(5);
      expect(promoted._awaitingInitialTenantVersion).toBeUndefined();
    });

    // Subsequent tenant bump (5 -> 6) MUST still invalidate the now-stamped cache
    storageBacking.set(
      STORAGE_KEYS.PREF_DASHBOARD_SETTINGS,
      JSON.stringify({ _settingsVersion: 6, _allowAdminOverride: true }),
    );
    await act(async () => {
      window.dispatchEvent(new Event("tenant-branding-loaded"));
    });

    await waitFor(() => {
      expect(storageBacking.get(STORAGE_KEYS.DASHBOARD_SETTINGS)).toBeUndefined();
    });
  });
});
