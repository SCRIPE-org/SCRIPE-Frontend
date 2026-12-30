"use client";

import { useLayoutEffect, useRef } from "react";
import { useI18n } from "@core/providers/i18n-provider";

/** Translate at settlement without making a language change invalidate a pending write. */
export function useApiKeyFeedbackTranslation() {
  const { t } = useI18n();
  const current = useRef(t);
  useLayoutEffect(() => {
    current.current = t;
  }, [t]);

  return (key: string) => current.current(key);
}
