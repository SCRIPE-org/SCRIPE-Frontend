/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/exhaustive-deps */
"use client";

import type React from "react";
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { ar as coreAr } from "@core/locales/ar";
import { en as coreEn } from "@core/locales/en";
import { authLocales } from "@/shell/auth-registry";
import { deepMerge } from "@core/utils/deep-merge";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { interpolateI18nParams, resolveI18nEntry } from "./utils/i18n-plural";

// ─── TYPES ──────────────────────────────────────────────────
export type Language = "ar" | "en";
type Direction = "rtl" | "ltr";
type TranslationDict = Record<string, unknown>;

interface I18nContextType {
  language: Language;
  direction: Direction;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  registerBothLanguages: (en: TranslationDict, ar: TranslationDict) => void;
  markModuleLoaded: (moduleKey: string) => void;
  isModuleLoaded: (moduleKey: string) => boolean;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

// ─── DEV-MODE MISSING-KEY SURFACING ─────────────────────────
// In development we make missing translation keys LOUD instead of
// silently returning the bare key (which historically leaked raw keys
// like "signup.discovery.seePlans" to the UI, and turned the common
// `t(key) || "fallback"` pattern into dead code).
//
// In production we stay graceful — return the bare key, never throw —
// so a single missing key can never blank out or crash a screen.
const isDev = process.env.NODE_ENV !== "production";
const warnedMissingKeys = new Set<string>();

// ─── SSR LOCALE COOKIE (R8) ──────────────────────────────────
// Mirrors the resolved language into a cookie under the SAME name as the
// localStorage key above it (STORAGE_KEYS.LANGUAGE / "scr_lang") so the root
// Node host can read it and emit the
// correct <html lang dir> before first paint — localStorage does not exist
// yet at request time, so without this the server always guesses and the
// client effect below has to correct it after mount.
function persistLanguageCookie(lang: Language) {
  if (typeof document === "undefined") return;
  try {
    const safeLang: Language = lang === "ar" ? "ar" : "en";
    const isHttps = typeof window !== "undefined" && window.location?.protocol === "https:";
    const secureAttr = isHttps ? "; Secure" : "";
    document.cookie = `${STORAGE_KEYS.LANGUAGE}=${safeLang}; path=/; max-age=31536000; samesite=lax${secureAttr}`;
  } catch {
    // Sandboxed opaque-origin frames disallow document.cookie writes.
  }
}

function reportMissingKey(key: string, language: Language): string {
  if (isDev && !warnedMissingKeys.has(`${language}:${key}`)) {
    warnedMissingKeys.add(`${language}:${key}`);

    console.warn(`[i18n] missing key: "${key}" (language: "${language}")`);
  }
  return key;
}

export interface I18nProviderProps {
  children: React.ReactNode;
  initialLanguage?: Language;
  isolatedPreview?: boolean;
}

type LocalePair = Record<Language, TranslationDict>;

// deepMerge mutates nested branches. Own each dictionary once per provider
// so registrations do not leak between sessions or back into locale imports.
function createRegistry(locales: readonly LocalePair[]): LocalePair {
  const registry = structuredClone({ en: coreEn, ar: coreAr });
  for (const { en, ar } of locales) {
    deepMerge(registry.en, structuredClone(en));
    deepMerge(registry.ar, structuredClone(ar));
  }
  return registry;
}

export function I18nProvider({
  children,
  initialLanguage = "en",
  isolatedPreview = false,
  locales = authLocales,
}: I18nProviderProps & { locales?: readonly LocalePair[] }) {
  const registry = useMemo(() => createRegistry(locales), [locales]);
  const loadedModules = useMemo(() => new Set<string>(), [registry]);

  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [dictVersion, setDictVersion] = useState(0);

  const direction: Direction = language === "ar" ? "rtl" : "ltr";

  // ─── REGISTRATION (both languages at once) ────────────────
  // Uses shared deepMerge utility to safely merge lazy-loaded module
  // locales without clobbering sibling keys under shared namespaces.
  const registerBothLanguages = useCallback(
    (enTranslations: TranslationDict, arTranslations: TranslationDict) => {
      deepMerge(registry.en, structuredClone(enTranslations));
      deepMerge(registry.ar, structuredClone(arTranslations));
      setDictVersion((n) => n + 1);
    },
    [registry],
  );

  // ─── MODULE TRACKING ──────────────────────────────────────
  const markModuleLoaded = useCallback(
    (moduleKey: string) => {
      loadedModules.add(moduleKey);
    },
    [loadedModules],
  );

  const isModuleLoaded = useCallback(
    (moduleKey: string) => {
      return loadedModules.has(moduleKey);
    },
    [loadedModules],
  );

  // ─── TRANSLATION FUNCTION ─────────────────────────────────
  const t = useCallback(
    (key: string, params?: Record<string, any>): string => {
      if (!key || typeof key !== "string") return key || "";
      const resolved = resolveI18nEntry(registry[language], key, language, params);
      if (resolved !== null) {
        return interpolateI18nParams(resolved, params);
      }

      reportMissingKey(key, language);
      if (params && typeof params.defaultValue === "string") {
        return interpolateI18nParams(params.defaultValue, params);
      }
      return key;
    },
    [language, dictVersion, registry],
  );

  // ─── LANGUAGE SWITCH ──────────────────────────────────────
  const handleSetLanguage = useCallback(
    (lang: Language) => {
      setLanguage(lang);
      if (!isolatedPreview) {
        try {
          localStorage.setItem(STORAGE_KEYS.LANGUAGE, lang);
        } catch {
          // Ignore storage access failures in sandboxed/restricted contexts
        }
        persistLanguageCookie(lang);
      }
      document.documentElement.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
      document.documentElement.setAttribute("lang", lang);

      // Update body class for font
      if (lang === "ar") {
        document.body.classList.add("font-arabic");
        document.body.classList.remove("font-english");
      } else {
        document.body.classList.add("font-english");
        document.body.classList.remove("font-arabic");
      }
    },
    [isolatedPreview],
  );

  // ─── HYDRATION: Apply saved language's DOM side-effects on mount ──
  // R8 — this <html> can carry writes from up to three sources: the server
  // (this provider's own cookie, read in the root layout), this effect, and
  // DocsI18nProvider on docs routes. DocsI18nProvider already guards itself;
  // this one now does too — read first, compare, only touch the DOM when this
  // provider's own target actually differs, so a cookie that already matches
  // produces zero writes instead of an unconditional (and possibly redundant)
  // one.
  useEffect(() => {
    if (isolatedPreview) return;
    let cancelled = false;
    let targetLang: Language = initialLanguage;
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LANGUAGE) as Language | null;
      const tenantPref = localStorage.getItem(STORAGE_KEYS.PREF_LANG) as Language | null;
      if (saved === "en" || saved === "ar") {
        targetLang = saved;
      } else if (tenantPref === "en" || tenantPref === "ar") {
        targetLang = tenantPref;
      }
    } catch {
      // Ignore storage access failures in restricted contexts
    }

    if (targetLang !== initialLanguage) {
      queueMicrotask(() => {
        if (!cancelled) {
          setLanguage(targetLang);
        }
      });
    }

    const targetDir = targetLang === "ar" ? "rtl" : "ltr";
    if (document.documentElement.getAttribute("dir") !== targetDir) {
      document.documentElement.setAttribute("dir", targetDir);
    }
    if (document.documentElement.getAttribute("lang") !== targetLang) {
      document.documentElement.setAttribute("lang", targetLang);
    }
    const fontClass = targetLang === "ar" ? "font-arabic" : "font-english";
    const staleFontClass = targetLang === "ar" ? "font-english" : "font-arabic";
    if (!document.body.classList.contains(fontClass)) {
      document.body.classList.add(fontClass);
    }
    if (document.body.classList.contains(staleFontClass)) {
      document.body.classList.remove(staleFontClass);
    }
    // Backfills the cookie for sessions that only ever had the localStorage
    // value (e.g. existing users, before this cookie existed), so the very
    // next request already gets the correct SSR <html lang dir>.
    persistLanguageCookie(targetLang);

    return () => {
      cancelled = true;
    };
  }, []);

  // ─── CROSS-TAB SYNC ───────────────────────────────────────
  // Keep language, dir, lang, and body font class aligned across same-origin
  // tabs without re-writing localStorage (which would bounce storage events).
  useEffect(() => {
    if (isolatedPreview || typeof window === "undefined") return;

    const applyDomOnly = (lang: Language) => {
      setLanguage(lang);
      const targetDir = lang === "ar" ? "rtl" : "ltr";
      if (document.documentElement.getAttribute("dir") !== targetDir) {
        document.documentElement.setAttribute("dir", targetDir);
      }
      if (document.documentElement.getAttribute("lang") !== lang) {
        document.documentElement.setAttribute("lang", lang);
      }
      const fontClass = lang === "ar" ? "font-arabic" : "font-english";
      const staleFontClass = lang === "ar" ? "font-english" : "font-arabic";
      if (!document.body.classList.contains(fontClass)) {
        document.body.classList.add(fontClass);
      }
      if (document.body.classList.contains(staleFontClass)) {
        document.body.classList.remove(staleFontClass);
      }
      persistLanguageCookie(lang);
    };

    const resolveEffectiveLanguage = (): Language => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEYS.LANGUAGE);
        if (saved === "en" || saved === "ar") return saved;
        const tenantPref = window.localStorage.getItem(STORAGE_KEYS.PREF_LANG);
        if (tenantPref === "en" || tenantPref === "ar") return tenantPref;
      } catch {
        // Ignore storage access failures in restricted contexts.
      }
      return initialLanguage;
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEYS.LANGUAGE || event.key === null) {
        const next: Language =
          event.newValue === "en" || event.newValue === "ar"
            ? event.newValue
            : resolveEffectiveLanguage();
        applyDomOnly(next);
        return;
      }
      if (event.key === STORAGE_KEYS.PREF_LANG) {
        try {
          const personal = window.localStorage.getItem(STORAGE_KEYS.LANGUAGE);
          if (personal === "en" || personal === "ar") return;
        } catch {
          // Ignore storage access failures.
        }
        const next: Language =
          event.newValue === "en" || event.newValue === "ar" ? event.newValue : initialLanguage;
        applyDomOnly(next);
      }
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [isolatedPreview, initialLanguage]);

  // ─── STABLE CONTEXT VALUE ─────────────────────────────────
  const contextValue = useMemo<I18nContextType>(
    () => ({
      language,
      direction,
      setLanguage: handleSetLanguage,
      t,
      registerBothLanguages,
      markModuleLoaded,
      isModuleLoaded,
    }),
    [
      language,
      direction,
      handleSetLanguage,
      t,
      registerBothLanguages,
      markModuleLoaded,
      isModuleLoaded,
    ],
  );

  return <I18nContext.Provider value={contextValue}>{children}</I18nContext.Provider>;
}

// ─── CONSUMER HOOK ──────────────────────────────────────────
export function useI18n() {
  const context = useContext(I18nContext);
  if (context === undefined) {
    // Unmounted/no-provider fallback — returns interpolated defaultValue or raw key with coherent "ar"/"rtl" contract
    return {
      language: "ar" as const,
      direction: "rtl" as const,
      setLanguage: () => {},
      t: (key: string, params?: Record<string, string | number>) => {
        if (params && typeof params.defaultValue === "string") {
          return interpolateI18nParams(params.defaultValue, params);
        }
        return key;
      },
      registerBothLanguages: () => {},
      markModuleLoaded: () => {},
      isModuleLoaded: () => false,
    };
  }
  return context;
}
