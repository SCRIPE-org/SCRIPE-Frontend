import { describe, it, expect } from "vitest";
import { parseUtcCalendarDate, computeExactAge, isMinorAge } from "./date";

describe("parseUtcCalendarDate", () => {
  it("parses valid YYYY-MM-DD strings as UTC midnight", () => {
    const parsed = parseUtcCalendarDate("2010-05-14");
    expect(parsed).not.toBeNull();
    expect(parsed?.toISOString()).toBe("2010-05-14T00:00:00.000Z");
  });

  it("rejects impossible calendar dates like Feb 31", () => {
    expect(parseUtcCalendarDate("2026-02-31")).toBeNull();
    expect(parseUtcCalendarDate("2025-02-29")).toBeNull();
    expect(parseUtcCalendarDate("2024-02-29")).not.toBeNull();
  });

  it("returns null for empty or invalid values", () => {
    expect(parseUtcCalendarDate(null)).toBeNull();
    expect(parseUtcCalendarDate(undefined)).toBeNull();
    expect(parseUtcCalendarDate("")).toBeNull();
    expect(parseUtcCalendarDate("not-a-date")).toBeNull();
  });
});

describe("computeExactAge", () => {
  it("computes exact age accurately across birthday boundaries in UTC", () => {
    const beforeBirthday = new Date(Date.UTC(2026, 4, 13)); // 2026-05-13
    const onBirthday = new Date(Date.UTC(2026, 4, 14)); // 2026-05-14
    const afterBirthday = new Date(Date.UTC(2026, 4, 15)); // 2026-05-15

    expect(computeExactAge("2008-05-14", beforeBirthday)).toBe(17);
    expect(computeExactAge("2008-05-14", onBirthday)).toBe(18);
    expect(computeExactAge("2008-05-14", afterBirthday)).toBe(18);
  });

  it("clamps future birthdates to 0 and returns null for invalid inputs", () => {
    expect(computeExactAge("2030-01-01", new Date(Date.UTC(2026, 0, 1)))).toBe(0);
    expect(computeExactAge("invalid", new Date(Date.UTC(2026, 0, 1)))).toBeNull();
  });
});

describe("isMinorAge", () => {
  it("supports default adult threshold 18 and configurable thresholds", () => {
    const asOf = new Date(Date.UTC(2026, 4, 14));
    expect(isMinorAge("2008-05-15", 18, asOf)).toBe(true);
    expect(isMinorAge("2008-05-14", 18, asOf)).toBe(false);
    expect(isMinorAge("2006-05-14", 21, asOf)).toBe(true);
    expect(isMinorAge(null, 18, asOf)).toBeNull();
  });
});
