/** Keep HTML date values on their local calendar day. Timestamps still represent instants. */
export function parseDateSafe(value?: string | null): Date | null {
  if (!value) return null;
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (day) {
    const date = localDay(Number(day[1]), Number(day[2]) - 1, Number(day[3]));
    return formatDateLocal(date) === value ? date : null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function localDay(year: number, month: number, day: number) {
  // Avoid the Date constructor's 1900 offset for years below 100.
  const date = new Date(0);
  date.setFullYear(year, month, day);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function formatDateLocal(date: Date) {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
export function sameMonth(a: Date, b: Date) {
  return a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
}
export function monthDay(month: Date, day: number) {
  return localDay(month.getFullYear(), month.getMonth(), day);
}
export function monthLength(month: Date) {
  return localDay(month.getFullYear(), month.getMonth() + 1, 0).getDate();
}
// Helper: Get locale-aware week start day (0 = Sunday, 6 = Saturday)
function getWeekStartDay(locale: string): number {
  // Arabic/Middle Eastern locales typically start on Saturday (6)
  // Western locales typically start on Sunday (0)
  return locale.startsWith("ar") ? 6 : 0;
}

// Helper: Get locale-aware weekday names
export function getWeekDays(locale: string): string[] {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const weekStart = getWeekStartDay(locale);
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(2024, 0, weekStart + i + 7); // 7 January 2024 was a Sunday.
    return formatter.format(date);
  });
}

export function monthCells(month: Date, locale: string) {
  const leading = (monthDay(month, 1).getDay() - getWeekStartDay(locale) + 7) % 7;
  const count = Math.ceil((leading + monthLength(month)) / 7) * 7;
  return Array.from({ length: count }, (_, i) => monthDay(month, i + 1 - leading));
}

export function nearestDay(month: Date, preferred: number, disabled: (day: Date) => boolean) {
  const length = monthLength(month);
  const day = Math.min(length, Math.max(1, preferred));
  if (!disabled(monthDay(month, day))) return day;
  for (let offset = 1; offset < length; offset++) {
    if (day + offset <= length && !disabled(monthDay(month, day + offset))) return day + offset;
    if (day - offset >= 1 && !disabled(monthDay(month, day - offset))) return day - offset;
  }
  return day;
}
