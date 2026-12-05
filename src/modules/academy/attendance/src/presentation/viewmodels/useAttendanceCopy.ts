"use client";

import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { ar, en } from "../../../locales";
import type { attendanceEn } from "../../../locales/attendance.en";

export type AttendanceCopyKey = keyof typeof attendanceEn;
type PluralKey = "sessionCount" | "rosterCount";

/**
 * Bilingual copy hook for Academy attendance with plural and interpolation support.
 */
export function useAttendanceCopy() {
  const { language, direction } = useI18n();
  useModuleLocales(() => import("../../../locales"), "academy.attendanceUi");
  const dictionary: Record<string, string> =
    language === "ar" ? ar.academy.attendanceUi : en.academy.attendanceUi;
  const copy = (key: AttendanceCopyKey | PluralKey, params?: Record<string, string | number>) => {
    const resolvedKey =
      key === "sessionCount" || key === "rosterCount"
        ? `${key}_${params?.count === 1 ? "one" : "other"}`
        : key;
    let text =
      dictionary[resolvedKey] ??
      en.academy.attendanceUi[resolvedKey as AttendanceCopyKey] ??
      resolvedKey;
    if (params) {
      for (const [paramKey, paramValue] of Object.entries(params)) {
        text = text.replace(`{{${paramKey}}}`, String(paramValue));
      }
    }
    return text;
  };
  return { language, direction, copy };
}

export type AttendanceCopy = ReturnType<typeof useAttendanceCopy>["copy"];
