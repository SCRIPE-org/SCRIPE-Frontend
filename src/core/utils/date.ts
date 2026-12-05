/**
 * Domain-agnostic UTC-safe calendar date and age utilities.
 */

const ISO_CALENDAR_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parses a calendar date string (`YYYY-MM-DD` or ISO timestamp) or `Date` into a UTC midnight `Date`.
 * Returns `null` for missing, malformed, or impossible calendar dates (e.g. `"2026-02-31"`).
 */
export function parseUtcCalendarDate(input: string | Date | null | undefined): Date | null {
  if (input === null || input === undefined || input === "") {
    return null;
  }

  if (input instanceof Date) {
    return Number.isFinite(input.getTime()) ? input : null;
  }

  const trimmed = String(input).trim();
  if (!trimmed) {
    return null;
  }

  const match = ISO_CALENDAR_DATE_RE.exec(trimmed);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const utc = new Date(Date.UTC(year, month - 1, day));
    if (
      utc.getUTCFullYear() !== year ||
      utc.getUTCMonth() !== month - 1 ||
      utc.getUTCDate() !== day
    ) {
      return null;
    }
    return utc;
  }

  const parsed = new Date(trimmed);
  return Number.isFinite(parsed.getTime()) ? parsed : null;
}

/**
 * Computes exact elapsed calendar years between `dateOfBirth` and `asOfDate` in UTC.
 * Returns `null` when `dateOfBirth` cannot be parsed.
 */
export function computeExactAge(
  dateOfBirth: string | Date | null | undefined,
  asOfDate: Date = new Date(),
): number | null {
  const dob = parseUtcCalendarDate(dateOfBirth);
  if (!dob || !Number.isFinite(asOfDate.getTime())) {
    return null;
  }

  let age = asOfDate.getUTCFullYear() - dob.getUTCFullYear();
  const monthDelta = asOfDate.getUTCMonth() - dob.getUTCMonth();
  if (monthDelta < 0 || (monthDelta === 0 && asOfDate.getUTCDate() < dob.getUTCDate())) {
    age -= 1;
  }

  return Math.max(0, age);
}

/**
 * Determines whether a birth date represents a minor strictly below `adultAge` (default `18`).
 * Returns `null` when `dateOfBirth` is missing or invalid.
 */
export function isMinorAge(
  dateOfBirth: string | Date | null | undefined,
  adultAge: number = 18,
  asOfDate: Date = new Date(),
): boolean | null {
  const age = computeExactAge(dateOfBirth, asOfDate);
  if (age === null) {
    return null;
  }
  return age < adultAge;
}
