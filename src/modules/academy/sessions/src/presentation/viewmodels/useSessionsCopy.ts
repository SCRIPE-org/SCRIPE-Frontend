"use client";

import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { ar, en } from "../../../locales";
import type { sessionsEn } from "../../../locales/sessions.en";

export type SessionCopyKey = keyof typeof sessionsEn;

/**
 * Bilingual copy hook for Academy sessions without dynamic key-prefix concatenation.
 */
export function useSessionsCopy() {
  const { language, direction } = useI18n();
  useModuleLocales(() => import("../../../locales"), "academy.sessionsUi");
  const dictionary = language === "ar" ? ar.academy.sessionsUi : en.academy.sessionsUi;
  const copy = (key: SessionCopyKey, params?: Record<string, string | number>) => {
    let text: string = dictionary[key] ?? en.academy.sessionsUi[key];
    if (params) {
      for (const [paramKey, paramValue] of Object.entries(params)) {
        text = text.replace(`{${paramKey}}`, String(paramValue));
      }
    }
    return text;
  };
  return { language, direction, copy };
}
