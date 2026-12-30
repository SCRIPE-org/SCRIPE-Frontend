import { LEGACY_STORAGE_KEYS, STORAGE_KEYS } from "../src/core/config/storage-keys.ts";
import type { FontSize } from "../src/core/settings/types.ts";

// Pre-paint hydration script: executes synchronously in <head> before <body>
// paints or the theme provider mounts, aligning the 3-tier theme chain
// (scr_theme [migrating legacy "theme"] > scr_pref_theme > "system"), locking
// data-shell="adaptive", and stripping legacy cosmetic attributes without SSR/CSR flash.
const PRE_PAINT_FONT_SIZES: Record<FontSize, string> = {
  xs: "13px",
  small: "14px",
  medium: "16px",
  default: "18px",
  large: "20px",
  xl: "22px",
};

export const PRE_PAINT_INIT_SCRIPT = `(function() {
  try {
    var root = document.documentElement;
    var ls = window.localStorage;
    var hasOwn = Object.prototype.hasOwnProperty;
    try {
      ls.removeItem("scr_user_prefs_version");
      ls.removeItem("scr_shell_mode");
    } catch (e) {}

    var isValidTheme = function(v) {
      return v === "light" || v === "dark" || v === "system";
    };
    var rawTheme = ls.getItem(${JSON.stringify(STORAGE_KEYS.THEME)});
    var theme = isValidTheme(rawTheme) ? rawTheme : null;
    if (!theme) {
      var legacyTheme = ls.getItem(${JSON.stringify(LEGACY_STORAGE_KEYS.THEME)});
      if (isValidTheme(legacyTheme)) {
        theme = legacyTheme;
        try {
          ls.setItem(${JSON.stringify(STORAGE_KEYS.THEME)}, legacyTheme);
          ls.removeItem(${JSON.stringify(LEGACY_STORAGE_KEYS.THEME)});
        } catch (e) {}
      }
    }
    if (!theme) {
      var prefTheme = ls.getItem(${JSON.stringify(STORAGE_KEYS.PREF_THEME)});
      if (isValidTheme(prefTheme)) {
        // Do NOT promote scr_pref_theme into scr_theme; doing so
        // falsely locks out server/tenant governedThemeMode updates.
        theme = prefTheme;
      }
    }
    var resolvedTheme = (!theme || theme === "system")
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : theme;

    root.classList.remove("light", "dark");
    if (resolvedTheme === "dark" || resolvedTheme === "light") {
      root.classList.add(resolvedTheme);
      root.style.colorScheme = resolvedTheme;
    }

    root.setAttribute("data-layout", "nexus");
    root.setAttribute("data-shell", "adaptive");

    var rawPref = ls.getItem(${JSON.stringify(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS)});
    var rawUser = ls.getItem(${JSON.stringify(STORAGE_KEYS.DASHBOARD_SETTINGS)});
    var prefCfg = rawPref ? JSON.parse(rawPref) : null;
    var userCfg = rawUser ? JSON.parse(rawUser) : null;

    var allowedCfgKeys = {
      highContrast: 1,
      reducedMotion: 1,
      fontSize: 1
    };
    var cfg = Object.create(null);
    var copySafe = function(src) {
      if (!src || typeof src !== "object" || Array.isArray(src)) return;
      var keys = Object.keys(src);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
        if (!hasOwn.call(src, k) || !hasOwn.call(allowedCfgKeys, k)) continue;
        cfg[k] = src[k];
      }
    };
    copySafe(prefCfg);
    copySafe(userCfg);

    var fontSizes = ${JSON.stringify(PRE_PAINT_FONT_SIZES)};

    root.removeAttribute("data-dark-bg-theme");
    root.removeAttribute("data-light-bg-theme");
    root.removeAttribute("data-secondary-theme");
    root.removeAttribute("data-theme");

    var rawHighContrast = ls.getItem(${JSON.stringify(STORAGE_KEYS.PREF_HIGH_CONTRAST)});
    if (rawHighContrast === "true" || (rawHighContrast === null && cfg.highContrast === true)) {
      root.setAttribute("data-high-contrast", "true");
    } else if (rawHighContrast === "false") {
      root.removeAttribute("data-high-contrast");
    }
    if (
      cfg.reducedMotion === true ||
      ls.getItem(${JSON.stringify(STORAGE_KEYS.PREF_REDUCED_MOTION)}) === "true"
    ) {
      root.setAttribute("data-reduced-motion", "true");
    }

    var rawDensity = ls.getItem(${JSON.stringify(STORAGE_KEYS.PREF_DENSITY)});
    var effectiveDensity =
      rawDensity === "compact" || rawDensity === "default" || rawDensity === "comfortable"
        ? rawDensity
        : rawDensity === "spacious"
          ? "comfortable"
          : "comfortable";
    root.setAttribute("data-density", effectiveDensity);

    var rawFontSize = ls.getItem(${JSON.stringify(STORAGE_KEYS.PREF_FONT_SIZE)});
    var effectiveFontSize =
      typeof rawFontSize === "string" && hasOwn.call(fontSizes, rawFontSize)
        ? rawFontSize
        : cfg.fontSize;
    if (typeof effectiveFontSize === "string" && hasOwn.call(fontSizes, effectiveFontSize)) {
      root.style.setProperty("--font-size-base", fontSizes[effectiveFontSize]);
    }
  } catch (e) {}
})();`;
