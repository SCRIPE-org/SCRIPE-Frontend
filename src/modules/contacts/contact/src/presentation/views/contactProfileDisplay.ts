import { resolveIntlLocale } from "@core/common/utils";

export function otherContactId(current: string, source: string, target: string) {
  return source === current ? target : source;
}
export function profileDate(isoString: string | undefined, language: string) {
  const intlLocale = resolveIntlLocale(language);
  if (!isoString) return "—";
  try {
    return new Intl.DateTimeFormat(intlLocale, {
      year: "numeric",
      ...(/^\d{4}-\d{2}-\d{2}$/.test(isoString) ? { timeZone: "UTC" } : {}),
      month: "short",
      day: "numeric",
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}
