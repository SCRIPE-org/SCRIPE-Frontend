import { describe, expect, it } from "vitest";
import type {
  OperationsCalendarBlock,
  OperationsCalendarDay,
} from "../../domain/entities/OperationsCalendar";
import {
  blockPosition,
  buildTimeSlots,
  localPrefillForInstant,
  localToUtcInstant,
  occupyingBlocks,
  parseLocalToUtcInstant,
  placeBlocksOnTracks,
} from "./useCalendarLayout";

const day: OperationsCalendarDay = {
  dateLocal: "2026-09-09",
  timeZoneId: "Africa/Cairo",
  fromUtc: "2026-09-08T21:00:00Z",
  toUtc: "2026-09-09T21:00:00Z",
  asOfUtc: "2026-09-09T06:00:00Z",
  isTruncated: false,
  blocks: [],
};

function block(patch: Partial<OperationsCalendarBlock>): OperationsCalendarBlock {
  return {
    reservationId: "reservation-1",
    reservationNumber: "RES-1",
    resourceId: "resource-1",
    status: "Confirmed",
    startUtc: "2026-09-09T06:00:00Z",
    endUtc: "2026-09-09T07:00:00Z",
    quantity: 1,
    customerContactId: "customer-1",
    holdExpiresAtUtc: null,
    ...patch,
  };
}

describe("calendarLayout", () => {
  it("uses the server UTC day bounds so DST days produce 23 or 25 chronological slots", () => {
    expect(
      buildTimeSlots(
        { ...day, fromUtc: "2026-03-08T05:00:00Z", toUtc: "2026-03-09T04:00:00Z" },
        "en",
      ),
    ).toHaveLength(23);
    expect(
      buildTimeSlots(
        { ...day, fromUtc: "2026-11-01T04:00:00Z", toUtc: "2026-11-02T05:00:00Z" },
        "en",
      ),
    ).toHaveLength(25);
  });

  it("positions touching half-open bookings edge-to-edge without overlap", () => {
    const first = block({ startUtc: "2026-09-09T06:00:00Z", endUtc: "2026-09-09T07:00:00Z" });
    const second = block({
      reservationId: "reservation-2",
      startUtc: first.endUtc,
      endUtc: "2026-09-09T08:00:00Z",
    });
    const firstPosition = blockPosition(first, day);
    const secondPosition = blockPosition(second, day);

    expect(firstPosition.leftPercent + firstPosition.widthPercent).toBeCloseTo(
      secondPosition.leftPercent,
    );
    expect(placeBlocksOnTracks([first, second]).map((item) => item.track)).toEqual([0, 0]);
  });

  it("places genuinely overlapping occupancy on separate tracks", () => {
    const first = block({ startUtc: "2026-09-09T06:00:00Z", endUtc: "2026-09-09T08:00:00Z" });
    const second = block({
      reservationId: "reservation-2",
      startUtc: "2026-09-09T07:00:00Z",
      endUtc: "2026-09-09T09:00:00Z",
    });

    expect(placeBlocksOnTracks([first, second]).map((item) => item.track)).toEqual([0, 1]);
  });

  it("defensively excludes cancelled states from operational occupancy while including active, completed, no-show, and maintenance blocks", () => {
    const blocks = [
      block({ status: "Held" }),
      block({ reservationId: "confirmed", status: "Confirmed" }),
      block({ reservationId: "checked-in", status: "CheckedIn" }),
      block({ reservationId: "cancelled", status: "Cancelled" }),
      block({ reservationId: "completed", status: "Completed" }),
      block({ reservationId: "noshow", status: "NoShow" }),
      block({ reservationId: "maintenance", status: "Maintenance" as any }),
    ];

    expect(occupyingBlocks(blocks).map((item) => item.status)).toEqual([
      "Held",
      "Confirmed",
      "CheckedIn",
      "Completed",
      "NoShow",
      "Maintenance",
    ]);
  });

  it("formats an empty-slot instant into the approved resource timezone for Booking Workspace prefill", () => {
    expect(localPrefillForInstant("2026-09-09T07:30:00Z", "Africa/Cairo")).toEqual({
      date: "2026-09-09",
      startTime: "10:30",
    });
  });

  it("converts local date and time back to authoritative UTC instant across timezones", () => {
    // Cairo is UTC+3 in September (daylight saving time)
    expect(localToUtcInstant("2026-09-09", "10:30", "Africa/Cairo")).toBe(
      "2026-09-09T07:30:00.000Z",
    );

    // UTC
    expect(localToUtcInstant("2026-09-09", "10:30", "UTC")).toBe("2026-09-09T10:30:00.000Z");

    // Riyadh is UTC+3 standard year-round
    expect(localToUtcInstant("2026-04-16", "14:00", "Asia/Riyadh")).toBe(
      "2026-04-16T11:00:00.000Z",
    );

    // Exact round-trip check
    const originalUtc = "2026-10-15T18:45:00.000Z";
    const prefill = localPrefillForInstant(originalUtc, "America/New_York");
    const reconstructed = localToUtcInstant(prefill.date, prefill.startTime, "America/New_York");
    expect(reconstructed).toBe(originalUtc);
  });

  it("flags DST duplicate hours, nonexistent spring-forward gaps, and rejects invalid dates", () => {
    const fallBackSlots = buildTimeSlots(
      {
        ...day,
        fromUtc: "2026-11-01T04:00:00Z",
        toUtc: "2026-11-02T05:00:00Z",
        timeZoneId: "America/New_York",
      },
      "en",
    );
    expect(fallBackSlots.filter((s) => s.isDstDuplicate)).toHaveLength(1);

    expect(parseLocalToUtcInstant("2026-03-08", "02:30", "America/New_York")?.status).toBe(
      "dst-gap",
    );
    expect(parseLocalToUtcInstant("2026-11-01", "01:30", "America/New_York")?.status).toBe(
      "dst-ambiguous",
    );
    expect(parseLocalToUtcInstant("not-a-date", "10:00", "UTC")).toBeNull();
    expect(localToUtcInstant("", "10:00", "UTC")).toBe("");
  });
});
