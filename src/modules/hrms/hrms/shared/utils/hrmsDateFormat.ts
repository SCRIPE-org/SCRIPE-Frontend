import { parseUtcDate } from "@core/common/utils";

/**
 * Returns the canonical HRMS display locale:
 * - Arabic/Egyptian: `ar-EG` (day/month/year)
 * - English: `en-GB` (day/month/year)
 */
export function getHrmsDateLocale(language: string): string {
  return language === "ar" ? "ar-EG" : "en-GB";
}

/**
 * Formats a date or ISO timestamp consistently across HRMS using DD/MM/YYYY semantics.
 * Preserves date-only strings (`YYYY-MM-DD`) without timezone shift and treats offset-less
 * ISO datetimes as UTC via `parseUtcDate`.
 */
export function formatHrmsDate(
  value: string | Date | null | undefined,
  language = "en",
  fallback = "—",
): string {
  if (value === null || value === undefined || value === "") return fallback;
  const locale = getHrmsDateLocale(language);

  if (typeof value === "string") {
    const trimmed = value.trim();
    const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (dateOnlyMatch) {
      const year = Number(dateOnlyMatch[1]);
      const month = Number(dateOnlyMatch[2]);
      const day = Number(dateOnlyMatch[3]);
      const d = new Date(Date.UTC(year, month - 1, day));
      if (!Number.isNaN(d.getTime())) {
        return new Intl.DateTimeFormat(locale, {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          timeZone: "UTC",
        }).format(d);
      }
    }
  }

  const parsed = parseUtcDate(value);
  if (!parsed) return fallback;

  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(parsed);
}

/**
 * Formats a date+time value consistently across HRMS in the active locale.
 */
export function formatHrmsDateTime(
  value: string | Date | null | undefined,
  language = "en",
  fallback = "—",
): string {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = parseUtcDate(value);
  if (!parsed) return fallback;

  return new Intl.DateTimeFormat(getHrmsDateLocale(language), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

/**
 * Formats a time value consistently across HRMS in the active locale.
 */
export function formatHrmsTime(
  value: string | Date | null | undefined,
  language = "en",
  fallback = "—",
): string {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = parseUtcDate(value);
  if (!parsed) return fallback;

  return new Intl.DateTimeFormat(getHrmsDateLocale(language), {
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}
