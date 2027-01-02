import type { useI18n } from "@core/providers/i18n-provider";
import type { ar, en } from "../../locales";

type Guide = typeof en.apikeys.guide | typeof ar.apikeys.guide;
export type GuideLabel = {
  [K in keyof Guide]: Guide[K] extends string ? K : never;
}[keyof Guide];

// The provider selects the plural form from the numeric count. Keep the
// formatted value separate so a localized number never changes that choice.
export function apiKeyGuide(t: ReturnType<typeof useI18n>["t"]) {
  return (
    ...[key, params]:
      | [key: GuideLabel]
      | [key: Extract<keyof Guide, "days">, params: { count: number; days: string }]
  ) => t(`apikeys.guide.${key}`, params);
}
