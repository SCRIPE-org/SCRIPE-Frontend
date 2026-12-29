import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  formatHrmsDate,
  formatHrmsDateTime,
  formatHrmsTime,
  formatTimeInTimezone,
  getHrmsDateLocale,
  toDateInputSlice,
  toLocalDateInputValue,
  zonedLocalDateTimeToIso,
} from "./hrmsDateFormat";

function walkSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe("HRMS shared date formatting & standardization (DEF-QA-008)", () => {
  it("resolves canonical HRMS locales (en-GB for EN, ar-EG for AR)", () => {
    expect(getHrmsDateLocale("en")).toBe("en-GB");
    expect(getHrmsDateLocale("ar")).toBe("ar-EG");
  });

  it("formats date-only ISO strings as DD/MM/YYYY in EN and ar-EG in AR without UTC shift", () => {
    expect(formatHrmsDate("2026-12-01", "en")).toBe("01/12/2026");
    expect(formatHrmsDate("2026-12-31", "en")).toBe("31/12/2026");
    const arStart = formatHrmsDate("2026-12-01", "ar");
    expect(arStart).not.toContain("2026-12-01");
    expect(arStart).toBeTruthy();
  });

  it("returns fallback for null/empty/invalid values", () => {
    expect(formatHrmsDate(null, "en")).toBe("—");
    expect(formatHrmsDate("", "ar", "N/A")).toBe("N/A");
    expect(formatHrmsDate("not-a-date", "en")).toBe("—");
    expect(formatHrmsDateTime(undefined, "en")).toBe("—");
    expect(formatHrmsTime(null, "en")).toBe("—");
  });

  it("formats local Date values as YYYY-MM-DD without UTC off-by-one shift", () => {
    const localDate = new Date(2026, 11, 29, 0, 15, 0); // 00:15 local time
    expect(toLocalDateInputValue(localDate)).toBe("2026-12-29");
    expect(toDateInputSlice("2026-12-29T23:59:59Z")).toBe("2026-12-29");
    expect(toDateInputSlice("2026-12-29")).toBe("2026-12-29");
    expect(toDateInputSlice(localDate)).toBe("2026-12-29");
    expect(toDateInputSlice(null)).toBe("");
  });

  it("round-trips Cairo local date+time to UTC ISO and back accurately", () => {
    const utcIso = zonedLocalDateTimeToIso("2026-12-29", "09:30", "Africa/Cairo");
    expect(utcIso).toBe("2026-12-29T07:30:00.000Z"); // Cairo winter UTC+2
    expect(formatTimeInTimezone(utcIso, "Africa/Cairo")).toBe("09:30");

    const summerUtc = zonedLocalDateTimeToIso("2026-07-15", "09:30", "Africa/Cairo");
    expect(summerUtc).toBe("2026-07-15T06:30:00.000Z"); // Cairo DST UTC+3
    expect(formatTimeInTimezone(summerUtc, "Africa/Cairo")).toBe("09:30");
  });

  it("keeps zero native type=\"date\" inputs and zero raw Date.toISOString().split('T')[0] in HRMS components", () => {
    const hrmsRoot = path.resolve(__dirname, "../../");
    const files = walkSourceFiles(hrmsRoot);
    const nativeDateHits: string[] = [];
    const utcTodayHits: string[] = [];

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      const rel = path.relative(hrmsRoot, file).replace(/\\/g, "/");
      if (/type\s*=\s*["']date["']/.test(content)) {
        nativeDateHits.push(rel);
      }
      if (/new Date\([^)]*\)\.toISOString\(\)\.split\(["']T["']\)/.test(content)) {
        utcTodayHits.push(rel);
      }
    }

    expect(nativeDateHits).toEqual([]);
    expect(utcTodayHits).toEqual([]);
  });
});
