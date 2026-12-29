import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import vm from "node:vm";
import { STORAGE_KEYS } from "../../src/core/config/storage-keys";
import { PRE_PAINT_INIT_SCRIPT } from "../pre-paint";

function runPrePaint(initialStorage: Record<string, string>, ssrShell?: string) {
  const store = new Map<string, string>(Object.entries(initialStorage));
  const attrs = new Map<string, string>();
  if (ssrShell) attrs.set("data-shell", ssrShell);
  const styles = new Map<string, string>();
  const classSet = new Set<string>();
  const setItem = vi.fn((k: string, v: string) => store.set(k, v));

  const doc = {
    documentElement: {
      classList: {
        add: (...names: string[]) => names.forEach((n) => classSet.add(n)),
        remove: (...names: string[]) => names.forEach((n) => classSet.delete(n)),
      },
      style: {
        colorScheme: "",
        setProperty: (k: string, v: string) => styles.set(k, v),
        removeProperty: (k: string) => styles.delete(k),
      },
      getAttribute: (k: string) => attrs.get(k) ?? null,
      setAttribute: (k: string, v: string) => attrs.set(k, v),
      removeAttribute: (k: string) => attrs.delete(k),
    },
  };

  const sandbox = {
    document: doc,
    window: {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem,
        removeItem: (k: string) => store.delete(k),
      },
      matchMedia: () => ({ matches: false }),
    },
    Object,
    JSON,
    Array,
  };

  vm.runInNewContext(PRE_PAINT_INIT_SCRIPT, sandbox);
  return { store, attrs, styles, classSet, setItem };
}

describe("PRE_PAINT_INIT_SCRIPT (SCRIPE-816 B1/B5)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses scr_pref_theme without promoting it into scr_theme", () => {
    const { store, classSet, setItem } = runPrePaint({
      [STORAGE_KEYS.PREF_THEME]: "dark",
    });
    expect(classSet.has("dark")).toBe(true);
    expect(store.has(STORAGE_KEYS.THEME)).toBe(false);
    expect(store.has("theme")).toBe(false);
    expect(setItem).not.toHaveBeenCalledWith(STORAGE_KEYS.THEME, expect.anything());
  });

  it("prefers scr_theme over scr_pref_theme and auto-migrates legacy theme key into scr_theme", () => {
    const canonical = runPrePaint({
      [STORAGE_KEYS.THEME]: "light",
      [STORAGE_KEYS.PREF_THEME]: "dark",
    });
    expect(canonical.classSet.has("light")).toBe(true);
    expect(canonical.store.get(STORAGE_KEYS.THEME)).toBe("light");

    const migrated = runPrePaint({
      theme: "dark",
      [STORAGE_KEYS.PREF_THEME]: "light",
    });
    expect(migrated.classSet.has("dark")).toBe(true);
    expect(migrated.store.get(STORAGE_KEYS.THEME)).toBe("dark");
    expect(migrated.store.has("theme")).toBe(false);
  });

  it("unconditionally stamps data-shell=adaptive, purges stale scr_shell_mode, and strips legacy cosmetic attrs", () => {
    const { attrs, store } = runPrePaint(
      {
        scr_shell_mode: "legacy-nexus",
        [STORAGE_KEYS.DASHBOARD_SETTINGS]: JSON.stringify({
          colorTheme: "blue",
          colorThemeCustomized: true,
          lightBackgroundTheme: "warm",
          darkBackgroundTheme: "midnight",
          secondaryColorTheme: "purple",
        }),
      },
      "legacy-nexus",
    );
    expect(attrs.get("data-shell")).toBe("adaptive");
    expect(store.has("scr_shell_mode")).toBe(false);
    expect(attrs.has("data-theme")).toBe(false);
    expect(attrs.has("data-light-bg-theme")).toBe(false);
    expect(attrs.has("data-dark-bg-theme")).toBe(false);
    expect(attrs.has("data-secondary-theme")).toBe(false);
  });

  it("keeps accessibility and font-size attributes under adaptive pre-paint", () => {
    const { attrs, styles } = runPrePaint({
      [STORAGE_KEYS.DASHBOARD_SETTINGS]: JSON.stringify({
        colorTheme: "blue",
        colorThemeCustomized: true,
        lightBackgroundTheme: "warm",
        darkBackgroundTheme: "midnight",
        secondaryColorTheme: "purple",
        highContrast: true,
        reducedMotion: true,
        fontSize: "large",
      }),
    });
    expect(attrs.get("data-shell")).toBe("adaptive");
    expect(attrs.has("data-theme")).toBe(false);
    expect(attrs.has("data-light-bg-theme")).toBe(false);
    expect(attrs.has("data-dark-bg-theme")).toBe(false);
    expect(attrs.has("data-secondary-theme")).toBe(false);
    expect(attrs.get("data-high-contrast")).toBe("true");
    expect(attrs.get("data-reduced-motion")).toBe("true");
    expect(styles.get("--font-size-base")).toBe("20px");
  });

  it("stamps data-density defaulting to comfortable, normalizes spacious, and honors scr_pref_reduced_motion", () => {
    expect(runPrePaint({}).attrs.get("data-density")).toBe("comfortable");
    expect(runPrePaint({ [STORAGE_KEYS.PREF_DENSITY]: "default" }).attrs.get("data-density")).toBe(
      "default",
    );
    expect(runPrePaint({ [STORAGE_KEYS.PREF_DENSITY]: "compact" }).attrs.get("data-density")).toBe(
      "compact",
    );
    expect(runPrePaint({ [STORAGE_KEYS.PREF_DENSITY]: "spacious" }).attrs.get("data-density")).toBe(
      "comfortable",
    );
    expect(
      runPrePaint({ [STORAGE_KEYS.PREF_REDUCED_MOTION]: "true" }).attrs.get("data-reduced-motion"),
    ).toBe("true");
    expect(
      runPrePaint({ [STORAGE_KEYS.PREF_REDUCED_MOTION]: "false" }).attrs.has("data-reduced-motion"),
    ).toBe(false);
  });

  it("prefers explicit scr_pref_high_contrast and scr_pref_font_size mirrors over cfg defaults", () => {
    const enabled = runPrePaint({
      [STORAGE_KEYS.PREF_HIGH_CONTRAST]: "true",
      [STORAGE_KEYS.PREF_FONT_SIZE]: "xl",
      [STORAGE_KEYS.DASHBOARD_SETTINGS]: JSON.stringify({ highContrast: false, fontSize: "small" }),
    });
    expect(enabled.attrs.get("data-high-contrast")).toBe("true");
    expect(enabled.styles.get("--font-size-base")).toBe("22px");

    const disabled = runPrePaint({
      [STORAGE_KEYS.PREF_HIGH_CONTRAST]: "false",
      [STORAGE_KEYS.PREF_FONT_SIZE]: "xs",
      [STORAGE_KEYS.DASHBOARD_SETTINGS]: JSON.stringify({ highContrast: true, fontSize: "large" }),
    });
    expect(disabled.attrs.has("data-high-contrast")).toBe(false);
    expect(disabled.styles.get("--font-size-base")).toBe("13px");

    const invalidScale = runPrePaint({
      [STORAGE_KEYS.PREF_FONT_SIZE]: "invalid-scale",
      [STORAGE_KEYS.DASHBOARD_SETTINGS]: JSON.stringify({ fontSize: "large" }),
    });
    expect(invalidScale.styles.get("--font-size-base")).toBe("20px");
  });
});
