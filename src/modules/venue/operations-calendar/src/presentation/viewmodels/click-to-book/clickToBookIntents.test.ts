import { describe, expect, it } from "vitest";
import { getNextSlotInstantUtc } from "./clickToBookIntents";

describe("getNextSlotInstantUtc", () => {
  it("aligns an invalid half-hour instant to a 60-minute local slot grid", () => {
    expect(getNextSlotInstantUtc(60, "UTC", "2026-12-08T10:30:00.000Z")).toBe(
      "2026-12-08T11:00:00.000Z",
    );
  });

  it("aligns against local midnight in time zones with fractional UTC offsets", () => {
    expect(getNextSlotInstantUtc(60, "Asia/Kolkata", "2026-12-08T10:10:00.000Z")).toBe(
      "2026-12-08T10:30:00.000Z",
    );
  });

  it("preserves an exact boundary and advances a partial minute", () => {
    expect(getNextSlotInstantUtc(60, "UTC", "2026-12-08T10:00:00.000Z")).toBe(
      "2026-12-08T10:00:00.000Z",
    );
    expect(getNextSlotInstantUtc(60, "UTC", "2026-12-08T10:00:01.000Z")).toBe(
      "2026-12-08T11:00:00.000Z",
    );
  });
});
