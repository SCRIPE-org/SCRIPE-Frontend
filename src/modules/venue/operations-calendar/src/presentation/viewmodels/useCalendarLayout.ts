import type {
  OperationsCalendarBlock,
  OperationsCalendarDay,
} from "../../domain/entities/OperationsCalendar";

const OCCUPYING = new Set<string>([
  "Held",
  "Confirmed",
  "CheckedIn",
  "Completed",
  "NoShow",
  "Maintenance",
  "Blocked",
  "Unavailable",
]);
const HOUR_MS = 60 * 60 * 1000;

export interface CalendarTimeSlot {
  instantUtc: string;
  label: string;
  /** True on the second occurrence of a repeated fall-back DST local hour. */
  isDstDuplicate?: boolean;
}

export interface ParsedLocalInstant {
  instantUtc: string;
  status: "exact" | "dst-gap" | "dst-ambiguous";
}

/**
 * Documentation for module export
 */
export interface TrackedCalendarBlock {
  block: OperationsCalendarBlock;
  track: number;
}

/**
 * Documentation for module export
 */
export function occupyingBlocks(blocks: OperationsCalendarBlock[]): OperationsCalendarBlock[] {
  return blocks.filter((block) => OCCUPYING.has(block.status));
}

/**
 * Documentation for module export
 */
export function placeBlocksOnTracks(blocks: OperationsCalendarBlock[]): TrackedCalendarBlock[] {
  const trackEnds: number[] = [];
  return [...occupyingBlocks(blocks)]
    .sort(
      (left, right) =>
        Date.parse(left.startUtc) - Date.parse(right.startUtc) ||
        Date.parse(left.endUtc) - Date.parse(right.endUtc) ||
        left.reservationId.localeCompare(right.reservationId),
    )
    .map((block) => {
      const start = Date.parse(block.startUtc);
      let track = trackEnds.findIndex((end) => end <= start);
      if (track < 0) track = trackEnds.length;
      trackEnds[track] = Date.parse(block.endUtc);
      return { block, track };
    });
}

/**
 * Documentation for module export
 */
export function buildTimeSlots(day: OperationsCalendarDay, locale: string): CalendarTimeSlot[] {
  const from = Date.parse(day.fromUtc);
  const to = Date.parse(day.toUtc);
  const count = Math.max(0, Math.ceil((to - from) / HOUR_MS));
  const formatter = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: day.timeZoneId,
  });
  const seenLabels = new Set<string>();
  return Array.from({ length: count }, (_, index) => {
    const instant = new Date(from + index * HOUR_MS);
    const label = formatter.format(instant);
    const isDstDuplicate = seenLabels.has(label);
    seenLabels.add(label);
    return {
      instantUtc: instant.toISOString(),
      label,
      ...(isDstDuplicate ? { isDstDuplicate: true } : {}),
    };
  });
}

/**
 * Documentation for module export
 */
export function blockPosition(block: OperationsCalendarBlock, day: OperationsCalendarDay) {
  const from = Date.parse(day.fromUtc);
  const to = Date.parse(day.toUtc);
  const duration = Math.max(1, to - from);
  const clippedStart = Math.max(from, Date.parse(block.startUtc));
  const clippedEnd = Math.min(to, Date.parse(block.endUtc));
  return {
    leftPercent: ((clippedStart - from) / duration) * 100,
    widthPercent: Math.max(0, ((clippedEnd - clippedStart) / duration) * 100),
  };
}

/**
 * Documentation for module export
 */
export function localPrefillForInstant(instantUtc: string, timeZoneId: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: timeZoneId,
  }).formatToParts(new Date(instantUtc));
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return {
    date: `${value("year")}-${value("month")}-${value("day")}`,
    startTime: `${value("hour")}:${value("minute")}`,
  };
}

/** Parses a local wall-clock date/time in `timeZoneId`, surfacing DST gaps and ambiguous hours. */
export function parseLocalToUtcInstant(
  dateStr: string,
  timeStr: string,
  timeZoneId: string,
): ParsedLocalInstant | null {
  const dateParts = (dateStr || "").split("-");
  if (dateParts.length !== 3) return null;
  const [hourStr = "0", minuteStr = "0"] = (timeStr || "00:00").split(":");
  const y = Number(dateParts[0]);
  const m = Number(dateParts[1]) - 1;
  const d = Number(dateParts[2]);
  const h = Number(hourStr);
  const min = Number(minuteStr);

  if (
    !Number.isInteger(y) ||
    !Number.isInteger(m) ||
    !Number.isInteger(d) ||
    !Number.isInteger(h) ||
    !Number.isInteger(min) ||
    m < 0 ||
    m > 11 ||
    d < 1 ||
    d > 31 ||
    h < 0 ||
    h > 23 ||
    min < 0 ||
    min > 59
  ) {
    return null;
  }

  try {
    const targetWallMs = Date.UTC(y, m, d, h, min, 0, 0);
    let candidate = targetWallMs;
    for (let i = 0; i < 3; i++) {
      const prefill = localPrefillForInstant(new Date(candidate).toISOString(), timeZoneId);
      const [pYear, pMonth, pDay] = prefill.date.split("-").map(Number);
      const [pHour, pMin] = prefill.startTime.split(":").map(Number);
      const diffMs = targetWallMs - Date.UTC(pYear, pMonth - 1, pDay, pHour, pMin, 0, 0);
      if (diffMs === 0) break;
      candidate += diffMs;
    }

    const roundTrip = localPrefillForInstant(new Date(candidate).toISOString(), timeZoneId);
    const expectedDate = `${String(y).padStart(4, "0")}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const expectedTime = `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
    if (roundTrip.date !== expectedDate || roundTrip.startTime !== expectedTime) {
      return { instantUtc: new Date(candidate).toISOString(), status: "dst-gap" };
    }

    const earlier = localPrefillForInstant(new Date(candidate - HOUR_MS).toISOString(), timeZoneId);
    const later = localPrefillForInstant(new Date(candidate + HOUR_MS).toISOString(), timeZoneId);
    const isAmbiguous =
      (earlier.date === expectedDate && earlier.startTime === expectedTime) ||
      (later.date === expectedDate && later.startTime === expectedTime);
    return {
      instantUtc: new Date(candidate).toISOString(),
      status: isAmbiguous ? "dst-ambiguous" : "exact",
    };
  } catch {
    return null;
  }
}

export function localToUtcInstant(dateStr: string, timeStr: string, timeZoneId: string): string {
  const parsed = parseLocalToUtcInstant(dateStr, timeStr, timeZoneId);
  return parsed ? parsed.instantUtc : "";
}
