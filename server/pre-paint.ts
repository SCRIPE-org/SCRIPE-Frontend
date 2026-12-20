import { STORAGE_KEYS } from "../src/core/config/storage-keys.ts";
import {
  DEFAULT_SHELL_KIND,
  SHELL_MODE_STORAGE_KEY,
} from "../src/core/ui/layout/shared/shell-switch-config.ts";
import type {
  ColorTheme,
  DarkBackgroundTheme,
  FontSize,
  LightBackgroundTheme,
  SecondaryColorTheme,
} from "../src/core/settings/types.ts";

// Pre-paint hydration script: executes synchronously in <head> before <body>
// paints or the theme provider mounts, aligning the 3-tier theme chain
// (localStorage.theme > scr_pref_theme > "system") and initial dark/light
// surface tokens without SSR/CSR mismatch or flash of navy/unstyled frames.
const VALID_COLOR_THEMES: Record<ColorTheme, 1> = {
  scripe: 1,
  purple: 1,
  blue: 1,
  green: 1,
  orange: 1,
  red: 1,
  teal: 1,
  pink: 1,
  indigo: 1,
  cyan: 1,
  amber: 1,
  yellow: 1,
  lime: 1,
  emerald: 1,
  sky: 1,
  violet: 1,
  fuchsia: 1,
  rose: 1,
  slate: 1,
  zinc: 1,
  stone: 1,
  gold: 1,
  coral: 1,
};

const VALID_SECONDARY_THEMES: Record<SecondaryColorTheme, 1> = VALID_COLOR_THEMES;

const VALID_LIGHT_BG_THEMES: Record<LightBackgroundTheme, 1> = {
  scripe: 1,
  default: 1,
  warm: 1,
  cool: 1,
  neutral: 1,
  soft: 1,
  cream: 1,
  mint: 1,
  lavender: 1,
  rose: 1,
  sky: 1,
  sand: 1,
  pearl: 1,
  ice: 1,
  linen: 1,
  cloud: 1,
  snow: 1,
};

const VALID_DARK_BG_THEMES: Record<DarkBackgroundTheme, 1> = {
  scripe: 1,
  default: 1,
  darker: 1,
  pitch: 1,
  slate: 1,
  "warm-dark": 1,
  forest: 1,
  ocean: 1,
  "purple-dark": 1,
  crimson: 1,
  midnight: 1,
  charcoal: 1,
  obsidian: 1,
  navy: 1,
  graphite: 1,
  onyx: 1,
  volcanic: 1,
};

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
    try { ls.removeItem("scr_admin_prefs_version"); } catch (e) {}

    var isValidTheme = function(v) {
      return v === "light" || v === "dark" || v === "system";
    };
    var rawTheme = ls.getItem("theme");
    var theme = isValidTheme(rawTheme) ? rawTheme : null;
    if (!theme) {
      var prefTheme = ls.getItem(${JSON.stringify(STORAGE_KEYS.PREF_THEME)});
      if (isValidTheme(prefTheme)) {
        // Do NOT promote scr_pref_theme into localStorage.theme; doing so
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

    var shellKillSwitch = root.getAttribute("data-shell-kill-switch") === "true";
    if (shellKillSwitch) {
      root.setAttribute("data-shell", ${JSON.stringify(DEFAULT_SHELL_KIND)});
    } else {
      var ssrShell = root.getAttribute("data-shell");
      var storedShell = null;
      try { storedShell = ls.getItem(${JSON.stringify(SHELL_MODE_STORAGE_KEY)}); } catch (e) {}
      var effectiveShell =
        storedShell === "adaptive" || storedShell === "legacy-nexus"
          ? storedShell
          : ssrShell === "adaptive" || ssrShell === "legacy-nexus"
            ? ssrShell
            : ${JSON.stringify(DEFAULT_SHELL_KIND)};
      root.setAttribute("data-shell", effectiveShell);
    }

    var rawPref = ls.getItem(${JSON.stringify(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS)});
    var rawUser = ls.getItem(${JSON.stringify(STORAGE_KEYS.DASHBOARD_SETTINGS)});
    var prefCfg = rawPref ? JSON.parse(rawPref) : null;
    var userCfg = rawUser ? JSON.parse(rawUser) : null;

    var allowedCfgKeys = {
      darkBackgroundTheme: 1,
      lightBackgroundTheme: 1,
      secondaryColorTheme: 1,
      colorTheme: 1,
      colorThemeCustomized: 1,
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

    var validDarkBg = ${JSON.stringify(VALID_DARK_BG_THEMES)};
    var validLightBg = ${JSON.stringify(VALID_LIGHT_BG_THEMES)};
    var validColorThemes = ${JSON.stringify(VALID_COLOR_THEMES)};
    var validSecondaryThemes = ${JSON.stringify(VALID_SECONDARY_THEMES)};
    var fontSizes = ${JSON.stringify(PRE_PAINT_FONT_SIZES)};

    var activeShell = root.getAttribute("data-shell");
    if (activeShell === "legacy-nexus") {
      root.setAttribute(
        "data-dark-bg-theme",
        typeof cfg.darkBackgroundTheme === "string" && hasOwn.call(validDarkBg, cfg.darkBackgroundTheme)
          ? cfg.darkBackgroundTheme
          : "default"
      );
      root.setAttribute(
        "data-light-bg-theme",
        typeof cfg.lightBackgroundTheme === "string" && hasOwn.call(validLightBg, cfg.lightBackgroundTheme)
          ? cfg.lightBackgroundTheme
          : "default"
      );
      root.setAttribute(
        "data-secondary-theme",
        typeof cfg.secondaryColorTheme === "string" && hasOwn.call(validSecondaryThemes, cfg.secondaryColorTheme)
          ? cfg.secondaryColorTheme
          : "lime"
      );

      var shouldApplyColorTheme =
        cfg.colorThemeCustomized === true ||
        (cfg.colorThemeCustomized === undefined && hasOwn.call(cfg, "colorTheme"));
      if (
        shouldApplyColorTheme &&
        typeof cfg.colorTheme === "string" &&
        hasOwn.call(validColorThemes, cfg.colorTheme)
      ) {
        root.setAttribute("data-theme", cfg.colorTheme);
      } else {
        root.removeAttribute("data-theme");
      }
    } else {
      root.removeAttribute("data-dark-bg-theme");
      root.removeAttribute("data-light-bg-theme");
      root.removeAttribute("data-secondary-theme");
      root.removeAttribute("data-theme");
    }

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
