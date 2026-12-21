import { describe, expect, it } from "vitest";
import { buildChartCsvWithMetadata, sanitizeCsvFilename } from "../chart-csv-export";
import {
  isConcurrencyConflictError,
  reconcileChartPreferencesConflict,
  resetToManagedDefaults,
} from "../personalization-contract";
import {
  formatFiscalPeriod,
  formatTemporalTick,
  formatTemporalTooltipLabel,
  isValidTimeZone,
  resolveDstOccurrence,
} from "../temporal-format";

describe("temporal-format (M1/T1 timezone, fiscal, DST, and BiDi)", () => {
  it("validates IANA timezones and separates calendar vs fiscal period ticks", () => {
    expect(isValidTimeZone("Africa/Cairo")).toBe(true);
    expect(isValidTimeZone("America/New_York")).toBe(true);
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);

    expect(formatFiscalPeriod(2025, 7, 7)).toBe("FY26 Q1");
    expect(formatFiscalPeriod(2026, 6, 7)).toBe("FY26 Q4");
    expect(formatFiscalPeriod(2026, 1, 1)).toBe("FY26 Q1");

    const fiscalTick = formatTemporalTick("2025-07-15T12:00:00Z", {
      timeZone: "UTC",
      bucket: "quarter",
      calendarSystem: "fiscal",
      fiscalStartMonth: 7,
      direction: "rtl",
    });
    expect(fiscalTick).toBe("\u2066\u200EFY26 Q1\u2069");

    const fiscalYearTick = formatTemporalTick("2025-07-15T12:00:00Z", {
      timeZone: "UTC",
      bucket: "year",
      calendarSystem: "fiscal",
      fiscalStartMonth: 7,
      direction: "ltr",
    });
    expect(fiscalYearTick).toBe("\u200EFY26");

    const fiscalJan = formatTemporalTick("2026-01-15T12:00:00Z", {
      timeZone: "UTC",
      bucket: "month",
      calendarSystem: "fiscal",
      fiscalStartMonth: 7,
      direction: "ltr",
    });
    const fiscalFeb = formatTemporalTick("2026-02-15T12:00:00Z", {
      timeZone: "UTC",
      bucket: "month",
      calendarSystem: "fiscal",
      fiscalStartMonth: 7,
      direction: "ltr",
    });
    expect(fiscalJan).toContain("Jan FY26");
    expect(fiscalFeb).toContain("Feb FY26");
    expect(fiscalJan).not.toBe(fiscalFeb);

    const fiscalDay = formatTemporalTick("2026-01-15T12:00:00Z", {
      timeZone: "UTC",
      bucket: "day",
      calendarSystem: "fiscal",
      fiscalStartMonth: 7,
      direction: "ltr",
    });
    expect(fiscalDay).toContain("Jan 15");

    const calendarTick = formatTemporalTick("2025-07-15T12:00:00Z", {
      timeZone: "UTC",
      bucket: "month",
      calendarSystem: "calendar",
      direction: "ltr",
    });
    expect(calendarTick).toContain("Jul 2025");
    expect(calendarTick.startsWith("\u200E")).toBe(true);

    const arabicMonthTick = formatTemporalTick("2026-12-15T12:00:00Z", {
      timeZone: "Africa/Cairo",
      bucket: "month",
      calendarSystem: "calendar",
      locale: "ar",
      direction: "rtl",
    });
    expect(arabicMonthTick.startsWith("\u2068")).toBe(true);
    expect(arabicMonthTick.endsWith("\u2069")).toBe(true);
    expect(arabicMonthTick.includes("\u2066")).toBe(false);
    expect(arabicMonthTick.includes("\u200E")).toBe(false);
  });

  it("detects DST fall-back duplicate hours and spring-forward gaps with distinct BiDi offset labels", () => {
    // 2026-11-01 01:00 occurs twice in America/New_York (05:00Z = UTC-4, 06:00Z = UTC-5)
    const firstFold = resolveDstOccurrence("2026-11-01T05:00:00Z", "America/New_York");
    const secondFold = resolveDstOccurrence("2026-11-01T06:00:00Z", "America/New_York");

    expect(firstFold.occurrence).toBe("duplicate-fold");
    expect(secondFold.occurrence).toBe("duplicate-fold");
    expect(firstFold.localDateTimeKey).toBe(secondFold.localDateTimeKey);
    expect(firstFold.offsetLabel).not.toBe(secondFold.offsetLabel);

    const tooltip1 = formatTemporalTooltipLabel("2026-11-01T05:00:00Z", {
      timeZone: "America/New_York",
      bucket: "hour",
      direction: "rtl",
    });
    const tooltip2 = formatTemporalTooltipLabel("2026-11-01T06:00:00Z", {
      timeZone: "America/New_York",
      bucket: "hour",
      direction: "rtl",
    });
    expect(tooltip1).toContain("[DST ×2]");
    expect(tooltip1).toContain("\u2066\u200E");
    expect(tooltip1).not.toBe(tooltip2);

    // 2026-03-08 07:00Z jumps America/New_York from 01:59 EST (UTC-5) to 03:00 EDT (UTC-4)
    const springGap = resolveDstOccurrence("2026-03-08T07:00:00Z", "America/New_York");
    expect(springGap.occurrence).toBe("gap-spring-forward");
    expect(springGap.wallClockGapMinutes).toBe(60);

    // Non-60-minute DST fold: Australia/Lord_Howe shifts by 30m (UTC+11 -> UTC+10:30)
    const lhFirst = resolveDstOccurrence("2026-04-04T14:45:00Z", "Australia/Lord_Howe");
    const lhSecond = resolveDstOccurrence("2026-04-04T15:15:00Z", "Australia/Lord_Howe");
    expect(lhFirst.occurrence).toBe("duplicate-fold");
    expect(lhSecond.occurrence).toBe("duplicate-fold");
    expect(lhFirst.localDateTimeKey).toBe(lhSecond.localDateTimeKey);
    expect(lhFirst.offsetLabel).not.toBe(lhSecond.offsetLabel);
  });
});

describe("chart-csv-export (scope metadata & CWE-1236 formula guard)", () => {
  it("embeds observed/selected/applied scope metadata, preserves finite numbers, and neutralizes formula payloads", () => {
    const csv = buildChartCsvWithMetadata({
      title: "Revenue Breakdown",
      headers: ["Period", "Amount", "Note"],
      rows: [
        ["2026-12", 0, "=CMD|' /C calc'!A0"],
        ["2026-11", -42.5, "\u{E0001}=1+1"],
      ],
      metadata: {
        observedScope: "tenant:ahly / branch:main",
        selectedScope: "branch:main",
        appliedScope: "status=Confirmed",
        timeZone: "Africa/Cairo",
        bucket: "month",
        calendarSystem: "fiscal",
        exportedAtUtc: "2026-12-21T18:00:00Z",
      },
    });

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"Observed Scope","tenant:ahly / branch:main"');
    expect(csv).toContain('"Selected Scope","branch:main"');
    expect(csv).toContain('"Applied Scope","status=Confirmed"');
    expect(csv).toContain('"Timezone","Africa/Cairo"');
    expect(csv).toContain('"Calendar System","fiscal"');
    expect(csv).toContain('"Row Count","2"');
    // Genuine finite JS numbers preserved without apostrophe prefix
    expect(csv).toContain('"2026-12","0","\'=CMD|\' /C calc\'!A0"');
    expect(csv).toContain('"2026-11","-42.5","\'\u{E0001}=1+1"');

    expect(sanitizeCsvFilename("../bad:name?.csv")).toBe("bad-name-.csv");
    expect(sanitizeCsvFilename("monthly report")).toBe("monthly-report.csv");
  });
});

describe("personalization-contract (409 conflict & managed default reset)", () => {
  const managedDefaults = {
    timeZone: "UTC",
    bucket: "day" as const,
    calendarSystem: "calendar" as const,
    fiscalStartMonth: 1,
    showDataTableFallback: false,
  };

  it("detects 409 conflicts, preserves local draft, and advances baseRowVersion", () => {
    expect(isConcurrencyConflictError({ status: 409 })).toBe(true);
    expect(
      isConcurrencyConflictError({
        response: { data: { errorCode: "ENTITY_CONCURRENCY_CONFLICT" } },
      }),
    ).toBe(true);
    expect(isConcurrencyConflictError({ status: 500 })).toBe(false);

    const localDraft = {
      timeZone: "Africa/Cairo",
      bucket: "week" as const,
      calendarSystem: "fiscal" as const,
      fiscalStartMonth: 7,
      showDataTableFallback: true,
      rowVersion: "rv-1",
    };
    const serverSnapshot = {
      ...managedDefaults,
      timeZone: "Europe/London",
      rowVersion: "rv-2",
    };

    const reconciled = reconcileChartPreferencesConflict(localDraft, serverSnapshot);
    expect(reconciled.hasConflict).toBe(true);
    expect(reconciled.baseRowVersion).toBe("rv-2");
    expect(reconciled.draft.timeZone).toBe("Africa/Cairo");
    expect(reconciled.draft.showDataTableFallback).toBe(true);
    expect(reconciled.draft.rowVersion).toBe("rv-2");
  });

  it("restores managed defaults cleanly with the active server rowVersion", () => {
    expect(resetToManagedDefaults(managedDefaults, "rv-9")).toEqual({
      ...managedDefaults,
      rowVersion: "rv-9",
    });
  });
});
