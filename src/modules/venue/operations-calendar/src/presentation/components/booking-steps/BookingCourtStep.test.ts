import { describe, expect, it } from "vitest";
import { buildStartTimeOptions } from "./BookingCourtStep";

describe("buildStartTimeOptions", () => {
  it("uses the authoritative 60-minute start increment without offering half-hour starts", () => {
    const options = buildStartTimeOptions(60);

    expect(options).toHaveLength(24);
    expect(options).toContain("23:00");
    expect(options).not.toContain("23:30");
    expect(options.every((time) => time.endsWith(":00"))).toBe(true);
  });

  it("preserves explicitly configured non-hour-aligned grids", () => {
    const options = buildStartTimeOptions(30);

    expect(options).toHaveLength(48);
    expect(options).toContain("09:30");
  });
});
