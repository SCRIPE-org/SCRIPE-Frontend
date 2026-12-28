"use client";

import { useCallback } from "react";
import { useI18n, type Language } from "@core/providers/i18n-provider";
import { ar as bakeoffAr, en as bakeoffEn } from "../../../locales";

type NestedDict = Record<string, unknown>;

function lookupNestedKey(dict: NestedDict, key: string): string | null {
  const segments = key.split(".");
  let current: unknown = dict;
  for (const seg of segments) {
    if (
      current !== null &&
      typeof current === "object" &&
      Object.prototype.hasOwnProperty.call(current, seg)
    ) {
      current = (current as NestedDict)[seg];
    } else {
      return null;
    }
  }
  return typeof current === "string" ? current : null;
}

/**
 * Isolated translation hook for the dev-only skeleton bakeoff module.
 * Reads the active locale from `useI18n()` without polluting the production `module-registry.ts`.
 */
export function useBakeoffLocale() {
  const { language, direction, setLanguage, t } = useI18n();
  const activeDict: NestedDict = (language === "ar"
    ? bakeoffAr
    : bakeoffEn) as unknown as NestedDict;

  const tb = useCallback(
    (key: string): string => {
      const resolved = lookupNestedKey(activeDict, key);
      if (resolved !== null) return resolved;
      const fallback = lookupNestedKey(bakeoffEn as unknown as NestedDict, key);
      if (fallback !== null) return fallback;
      return t(key);
    },
    [activeDict, t],
  );

  const pickLabel = useCallback(
    (enText: string, arText: string, overrideLang?: Language): string => {
      const lang = overrideLang ?? language;
      return lang === "ar" ? arText : enText;
    },
    [language],
  );

  return { language, direction, setLanguage, tb, pickLabel };
}
