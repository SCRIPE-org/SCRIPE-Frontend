import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyReducedMotionDom,
  hydrateErgonomicsFromPreferences,
  normalizeUiDensity,
} from "../utils/preferences-ergonomics.utils";
import { useWorkstationPreferencesViewModel } from "../viewmodels/useWorkstationPreferencesViewModel";
import type { SovereignPreferencesSlice } from "../../domain/entities/SovereignAccountWorkstationEntities";

const mockUpdatePreferences = vi.fn(async (patch: Partial<SovereignPreferencesSlice>) => ({
  themeMode: "dark" as const,
  clubAccentHue: "signal-lime" as const,
  density: "comfortable" as const,
  defaultLandingRoute: "/overview",
  sidebarCollapsedByDefault: false,
  broadcastPrivacyBlurDefault: false,
  reducedMotionEnabled: Boolean(patch.reducedMotionEnabled),
  languageCode: "en" as const,
  operatingTimezone: "UTC",
  numeralSystem: "latn" as const,
  firstDayOfWeek: "monday",
  customHotkeysJson: "{}",
  savedFilterPresetsJson: "[]",
  rowVersion: "rv-2",
  ...patch,
}));

vi.mock("@core/providers/theme-provider", () => ({
  useTheme: () => ({
    theme: "dark",
    setTheme: vi.fn(),
    resolvedTheme: "dark",
  }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: "en",
    setLanguage: vi.fn(),
    direction: "ltr",
    t: (key: string) => key,
  }),
}));

vi.mock("@core/store/useAppStore", () => {
  const state = {
    density: "comfortable" as const,
    setDensity: vi.fn(),
  };
  const useAppStore = (selector: (s: typeof state) => unknown) => selector(state);
  useAppStore.getState = () => state;
  return { useAppStore };
});

vi.mock("@core/ui/sileo-toast", () => ({
  toast: {
    warning: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("../viewmodels/useSovereignAccountSlicesViewModel", () => ({
  sovereignAccountKeys: {
    preferences: () => ["sovereign-account", "preferences"],
  },
  useAccountPreferencesSliceViewModel: () => ({
    preferences: undefined,
    isLoadingPreferences: false,
    isPreferencesError: false,
    preferencesError: null,
    refetchPreferences: vi.fn(),
    updatePreferences: mockUpdatePreferences,
    isUpdatingPreferences: false,
  }),
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

describe("data-reduced-motion DOM & ViewModel contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.documentElement.removeAttribute("data-reduced-motion");
  });

  afterEach(() => {
    document.documentElement.removeAttribute("data-reduced-motion");
  });

  it("writes explicit 'true' value and pre-paint storage mirror when enabled and clears both when disabled", () => {
    applyReducedMotionDom(true);
    expect(document.documentElement.getAttribute("data-reduced-motion")).toBe("true");
    expect(document.documentElement.matches('[data-reduced-motion="true"]')).toBe(true);
    expect(window.localStorage.setItem).toHaveBeenCalledWith("scr_pref_reduced_motion", "true");

    applyReducedMotionDom(false);
    expect(document.documentElement.hasAttribute("data-reduced-motion")).toBe(false);
    expect(document.documentElement.getAttribute("data-reduced-motion")).toBeNull();
    expect(window.localStorage.removeItem).toHaveBeenCalledWith("scr_pref_reduced_motion");
  });

  it("normalizes canonical 3-step densities and maps legacy spacious to comfortable", () => {
    expect(normalizeUiDensity("compact")).toBe("compact");
    expect(normalizeUiDensity("default")).toBe("default");
    expect(normalizeUiDensity("comfortable")).toBe("comfortable");
    expect(normalizeUiDensity("spacious")).toBe("comfortable");
    expect(normalizeUiDensity("invalid")).toBeNull();
  });

  it("hydrates reducedMotionEnabled round-trip cleanly via hydrateErgonomicsFromPreferences", () => {
    const setReducedMotionState = vi.fn();
    const baseSetters = {
      setAccentState: vi.fn(),
      setDensityState: vi.fn(),
      setAppStoreDensity: vi.fn(),
      setTimezoneState: vi.fn(),
      setToastPositionState: vi.fn(),
      setPrivacyBlurState: vi.fn(),
      setNumeralSystemState: vi.fn(),
      setReducedMotionState,
    };

    hydrateErgonomicsFromPreferences(
      { reducedMotionEnabled: true } as SovereignPreferencesSlice,
      baseSetters,
    );
    expect(setReducedMotionState).toHaveBeenLastCalledWith(true);
    expect(document.documentElement.getAttribute("data-reduced-motion")).toBe("true");

    hydrateErgonomicsFromPreferences(
      { reducedMotionEnabled: false } as SovereignPreferencesSlice,
      baseSetters,
    );
    expect(setReducedMotionState).toHaveBeenLastCalledWith(false);
    expect(document.documentElement.hasAttribute("data-reduced-motion")).toBe(false);
  });

  it("reads === 'true' in useWorkstationPreferencesViewModel without false positives from data-reduced-motion='false'", async () => {
    // dom-applicator writes "false" when disabled; hasAttribute() previously returned true!
    document.documentElement.setAttribute("data-reduced-motion", "false");
    const { result: disabledHook, unmount: unmountDisabled } = renderHook(
      () => useWorkstationPreferencesViewModel(),
      { wrapper: createWrapper() },
    );
    expect(disabledHook.current.reducedMotion).toBe(false);
    unmountDisabled();

    // Absent attribute also initializes false
    document.documentElement.removeAttribute("data-reduced-motion");
    const { result: absentHook, unmount: unmountAbsent } = renderHook(
      () => useWorkstationPreferencesViewModel(),
      { wrapper: createWrapper() },
    );
    expect(absentHook.current.reducedMotion).toBe(false);
    unmountAbsent();

    // Explicit "true" initializes true and toggles cleanly round-trip
    document.documentElement.setAttribute("data-reduced-motion", "true");
    const { result: enabledHook } = renderHook(() => useWorkstationPreferencesViewModel(), {
      wrapper: createWrapper(),
    });
    expect(enabledHook.current.reducedMotion).toBe(true);

    await act(async () => {
      enabledHook.current.setReducedMotion(false);
    });
    expect(enabledHook.current.reducedMotion).toBe(false);
    expect(document.documentElement.hasAttribute("data-reduced-motion")).toBe(false);

    await act(async () => {
      enabledHook.current.setReducedMotion(true);
    });
    expect(enabledHook.current.reducedMotion).toBe(true);
    expect(document.documentElement.getAttribute("data-reduced-motion")).toBe("true");
  });
});
