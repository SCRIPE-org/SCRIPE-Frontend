/**
 * Zero-dependency Temporal Analysis & Formatting helpers (`M1`/`T1` — `SCRIPE-1111`).
 *
 * Uses `Intl.DateTimeFormat` with explicit IANA timezones, bucket granularities,
 * DST duplicate/gap occurrence detection, fiscal vs. calendar separation, and
 * Arabic RTL BiDi isolate formatting (`\u2066...\u2069` + `\u200E`).
 */

export type TemporalBucket = "minute" | "hour" | "day" | "week" | "month" | "quarter" | "year";
export type CalendarSystem = "calendar" | "fiscal";
export type DstOccurrence = "normal" | "duplicate-fold" | "gap-spring-forward";

export interface TemporalFormatOptions {
  /** Explicit IANA timezone (e.g. `"UTC"`, `"Africa/Cairo"`, `"America/New_York"`). */
  readonly timeZone: string;
  /** Bucket granularity governing tick and tooltip format. */
  readonly bucket: TemporalBucket;
  /** Calendar vs. fiscal axis tick labeling. */
  readonly calendarSystem?: CalendarSystem;
  /** 1-based month index starting the fiscal year (default `1` = January). */
  readonly fiscalStartMonth?: number;
  /** BCP-47 locale (default `"en-US"`). */
  readonly locale?: string;
  /** Rendering direction; LTR timestamps/offsets wrap in BiDi isolates under `"rtl"`. */
  readonly direction?: "ltr" | "rtl";
}

export interface DstResolution {
  readonly occurrence: DstOccurrence;
  readonly offsetLabel: string;
  readonly localDateTimeKey: string;
  readonly wallClockGapMinutes: number | null;
}

const ONE_HOUR_MS = 3_600_000;

/** Validates an IANA timezone identifier via `Intl.DateTimeFormat`. */
export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone || typeof timeZone !== "string") return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

function getSafeTimeZone(timeZone: string): string {
  return isValidTimeZone(timeZone) ? timeZone : "UTC";
}

function parseOffsetMinutes(offsetLabel: string): number {
  const normalized = offsetLabel.trim().toUpperCase();
  if (normalized === "GMT" || normalized === "UTC" || normalized === "Z") {
    return 0;
  }
  const match = normalized.match(/^(?:GMT|UTC)([+-])(\d{1,2})(?::?(\d{2}))?$/);
  if (!match) return 0;
  const sign = match[1] === "-" ? -1 : 1;
  const hours = Number.parseInt(match[2], 10);
  const mins = match[3] ? Number.parseInt(match[3], 10) : 0;
  return sign * (hours * 60 + mins);
}

function extractParts(
  date: Date,
  timeZone: string,
): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  offsetLabel: string;
  offsetMinutes: number;
  localDateTimeKey: string;
} {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "shortOffset",
  });
  const parts = formatter.formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  const year = Number.parseInt(read("year"), 10);
  const month = Number.parseInt(read("month"), 10);
  const day = Number.parseInt(read("day"), 10);
  const rawHour = Number.parseInt(read("hour"), 10);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number.parseInt(read("minute"), 10);
  const rawOffset = read("timeZoneName") || "UTC";
  const offsetLabel = rawOffset.replace(/^GMT/, "UTC");
  const pad = (n: number) => String(n).padStart(2, "0");

  return {
    year,
    month,
    day,
    hour,
    minute,
    offsetLabel,
    offsetMinutes: parseOffsetMinutes(offsetLabel),
    localDateTimeKey: `${year}-${pad(month)}-${pad(day)} ${pad(hour)}:${pad(minute)}`,
  };
}

/**
 * Classifies whether a UTC instant sits inside a DST fall-back duplicate hour
 * (`duplicate-fold`) or right across a spring-forward transition (`gap-spring-forward`).
 */
export function resolveDstOccurrence(instantIsoUtc: string, timeZone: string): DstResolution {
  const safeTz = getSafeTimeZone(timeZone);
  const date = new Date(instantIsoUtc);
  if (Number.isNaN(date.getTime())) {
    return {
      occurrence: "normal",
      offsetLabel: "UTC",
      localDateTimeKey: instantIsoUtc,
      wallClockGapMinutes: null,
    };
  }

  const current = extractParts(date, safeTz);
  const prevHour = extractParts(new Date(date.getTime() - ONE_HOUR_MS), safeTz);
  const nextHour = extractParts(new Date(date.getTime() + ONE_HOUR_MS), safeTz);

  // Fall-back duplicate: compare using the actual transition offset delta so both
  // 60-minute zones (e.g. America/New_York) and 30-minute zones (Australia/Lord_Howe) match.
  const isDuplicateBefore = (() => {
    const deltaMinutes = prevHour.offsetMinutes - current.offsetMinutes;
    if (deltaMinutes <= 0) return false;
    const candidate = extractParts(new Date(date.getTime() - deltaMinutes * 60_000), safeTz);
    return (
      candidate.localDateTimeKey === current.localDateTimeKey &&
      candidate.offsetMinutes !== current.offsetMinutes
    );
  })();
  const isDuplicateAfter = (() => {
    const deltaMinutes = current.offsetMinutes - nextHour.offsetMinutes;
    if (deltaMinutes <= 0) return false;
    const candidate = extractParts(new Date(date.getTime() + deltaMinutes * 60_000), safeTz);
    return (
      candidate.localDateTimeKey === current.localDateTimeKey &&
      candidate.offsetMinutes !== current.offsetMinutes
    );
  })();

  if (isDuplicateBefore || isDuplicateAfter) {
    return {
      occurrence: "duplicate-fold",
      offsetLabel: current.offsetLabel,
      localDateTimeKey: current.localDateTimeKey,
      wallClockGapMinutes: null,
    };
  }

  // Spring-forward gap: offset jumped forward relative to the previous hour
  if (current.offsetMinutes > prevHour.offsetMinutes) {
    return {
      occurrence: "gap-spring-forward",
      offsetLabel: current.offsetLabel,
      localDateTimeKey: current.localDateTimeKey,
      wallClockGapMinutes: current.offsetMinutes - prevHour.offsetMinutes,
    };
  }

  return {
    occurrence: "normal",
    offsetLabel: current.offsetLabel,
    localDateTimeKey: current.localDateTimeKey,
    wallClockGapMinutes: null,
  };
}

/**
 * Formats a calendar year/month pair into a fiscal year and quarter string (e.g. `FY26 Q1`).
 * When `fiscalStartMonth > 1` and `month >= fiscalStartMonth`, the fiscal year advances to `year + 1`.
 */
export function formatFiscalPeriod(
  year: number,
  month1Based: number,
  fiscalStartMonth = 1,
): string {
  const start = Math.min(12, Math.max(1, Math.trunc(fiscalStartMonth)));
  const normalizedMonth = Math.min(12, Math.max(1, Math.trunc(month1Based)));
  const offsetMonths = (normalizedMonth - start + 12) % 12;
  const quarter = Math.floor(offsetMonths / 3) + 1;
  const fiscalYear = start > 1 && normalizedMonth >= start ? year + 1 : year;
  return `FY${String(fiscalYear).slice(-2)} Q${quarter}`;
}

const RTL_SCRIPT_RE = /[\u0590-\u08FF]/;

function wrapLtrIsolate(text: string, direction: "ltr" | "rtl"): string {
  if (direction !== "rtl") {
    return `\u200E${text}`;
  }
  // Preserve natural Arabic/RTL word ordering with First-Strong Isolate (FSI/PDI)
  // while forcing LTR isolation (LRI+LRM/PDI) on pure numeric/Latin timestamps & offsets.
  return RTL_SCRIPT_RE.test(text) ? `\u2068${text}\u2069` : `\u2066\u200E${text}\u2069`;
}

/** Formats a UTC instant for compact axis ticks with explicit timezone & calendar/fiscal separation. */
export function formatTemporalTick(instantIsoUtc: string, options: TemporalFormatOptions): string {
  const safeTz = getSafeTimeZone(options.timeZone);
  const direction = options.direction ?? "ltr";
  const locale = options.locale ?? "en-US";
  const date = new Date(instantIsoUtc);
  if (Number.isNaN(date.getTime())) {
    return wrapLtrIsolate(instantIsoUtc, direction);
  }

  const parts = extractParts(date, safeTz);

  if (options.calendarSystem === "fiscal") {
    const fiscalLabel = formatFiscalPeriod(parts.year, parts.month, options.fiscalStartMonth ?? 1);
    const [fiscalYearTag] = fiscalLabel.split(" ");
    if (options.bucket === "year") {
      return wrapLtrIsolate(fiscalYearTag, direction);
    }
    if (options.bucket === "quarter") {
      return wrapLtrIsolate(fiscalLabel, direction);
    }
    if (options.bucket === "month") {
      const monthLabel = new Intl.DateTimeFormat(locale, {
        timeZone: safeTz,
        month: "short",
      }).format(date);
      return wrapLtrIsolate(`${monthLabel} ${fiscalYearTag}`, direction);
    }
    // Preserve full sub-quarter date/time granularity for week, day, hour, and minute buckets.
  }

  if (options.bucket === "year") {
    return wrapLtrIsolate(String(parts.year), direction);
  }
  if (options.bucket === "quarter") {
    const q = Math.floor((parts.month - 1) / 3) + 1;
    return wrapLtrIsolate(`${parts.year} Q${q}`, direction);
  }
  if (options.bucket === "month") {
    const label = new Intl.DateTimeFormat(locale, {
      timeZone: safeTz,
      month: "short",
      year: "numeric",
    }).format(date);
    return wrapLtrIsolate(label, direction);
  }
  if (options.bucket === "day" || options.bucket === "week") {
    const label = new Intl.DateTimeFormat(locale, {
      timeZone: safeTz,
      month: "short",
      day: "numeric",
    }).format(date);
    return wrapLtrIsolate(label, direction);
  }

  const dst = resolveDstOccurrence(instantIsoUtc, safeTz);
  const pad = (n: number) => String(n).padStart(2, "0");
  const hhmm = `${pad(parts.hour)}:${pad(parts.minute)}`;
  const raw = dst.occurrence === "duplicate-fold" ? `${hhmm} (${dst.offsetLabel})` : hhmm;
  return wrapLtrIsolate(raw, direction);
}

/**
 * Formats a UTC instant for chart tooltips and accessible tables, always disclosing
 * timezone, offset on DST transitions, and fiscal/calendar basis cleanly in BiDi order.
 */
export function formatTemporalTooltipLabel(
  instantIsoUtc: string,
  options: TemporalFormatOptions,
): string {
  const safeTz = getSafeTimeZone(options.timeZone);
  const direction = options.direction ?? "ltr";
  const date = new Date(instantIsoUtc);
  if (Number.isNaN(date.getTime())) {
    return wrapLtrIsolate(instantIsoUtc, direction);
  }

  const parts = extractParts(date, safeTz);
  const dst = resolveDstOccurrence(instantIsoUtc, safeTz);
  const basisTag =
    options.calendarSystem === "fiscal"
      ? ` · ${formatFiscalPeriod(parts.year, parts.month, options.fiscalStartMonth ?? 1)}`
      : "";
  const dstSuffix =
    dst.occurrence === "duplicate-fold"
      ? " [DST ×2]"
      : dst.occurrence === "gap-spring-forward"
        ? ` [DST +${dst.wallClockGapMinutes ?? 60}m]`
        : "";
  const core = `${dst.localDateTimeKey} (${dst.offsetLabel} · ${safeTz})${basisTag}${dstSuffix}`;
  return wrapLtrIsolate(core, direction);
}
