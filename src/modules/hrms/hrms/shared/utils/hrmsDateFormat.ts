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

/**
 * Formats a Date object as local `YYYY-MM-DD` without UTC off-by-one shift.
 */
export function toLocalDateInputValue(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Formats an ISO timestamp as `HH:mm` (24-hour) inside a specific IANA timezone.
 */
export function formatTimeInTimezone(
  isoString: string | null | undefined,
  timeZone = "Africa/Cairo",
): string {
  if (!isoString) return "";
  const parsed = parseUtcDate(isoString);
  if (!parsed) return "";
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone,
    }).formatToParts(parsed);
    const hh = parts.find((p) => p.type === "hour")?.value ?? "00";
    const mm = parts.find((p) => p.type === "minute")?.value ?? "00";
    return `${hh === "24" ? "00" : hh}:${mm}`;
  } catch {
    return "";
  }
}

/**
 * Converts a local `YYYY-MM-DD` + `HH:mm` in the given IANA timezone into a UTC ISO string.
 */
export function zonedLocalDateTimeToIso(
  dateStr: string,
  timeStr: string,
  timeZone = "Africa/Cairo",
): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const approxUtcMs = Date.UTC(y, m - 1, d, hh, mm, 0);
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const parts = fmt.formatToParts(new Date(approxUtcMs));
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
    const tzHour = get("hour") === 24 ? 0 : get("hour");
    const tzAsUtcMs = Date.UTC(get("year"), get("month") - 1, get("day"), tzHour, get("minute"), get("second"));
    const offsetMs = tzAsUtcMs - approxUtcMs;
    return new Date(approxUtcMs - offsetMs).toISOString();
  } catch {
    return new Date(approxUtcMs).toISOString();
  }
}

/**
 * Strips any `T...` timestamp suffix for safe date-input binding (`YYYY-MM-DD`).
 */
export function toDateInputSlice(value: string | Date | null | undefined): string {
  if (!value) return "";
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : toLocalDateInputValue(value);
  }
  return value.includes("T") ? value.split("T")[0] : value;
}
