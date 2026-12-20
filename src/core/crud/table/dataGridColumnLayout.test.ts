import { describe, expect, it } from "vitest";
import { buildColumnLayouts } from "./dataGridColumnLayout";
import { NARROW_PRIMARY_COL_MAX_MIN_WIDTH_PX } from "./dataGridUtils";

describe("shared data grid column geometry", () => {
  const columns = [
    { key: "name", label: "Name", minWidth: 240, width: "20rem" },
    { key: "profile.amount", label: "Amount", numeric: true, minWidth: 180, maxWidth: 400 },
  ];
  const options = {
    columnWidths: {},
    columnOffsets: {
      name: { edge: "left" as const, offsetPx: 44, isBoundary: true },
      "profile.amount": { edge: "right" as const, offsetPx: 0, isBoundary: false },
    },
    isNarrowContainer: true,
  };
  it("shares styles for a column, including logical offsets for RTL and narrow primary cells", () => {
    const layout = buildColumnLayouts(columns, options);
    expect(layout("name").style).toBe(layout("name").style);
    expect(layout("name").style).toEqual({
      width: "20rem",
      minWidth: NARROW_PRIMARY_COL_MAX_MIN_WIDTH_PX + "px",
      insetInlineStart: "44px",
    });
    expect(layout("name").headerPin).toContain("border-e");
    expect(layout("profile.amount").cellPin).toContain("end-0");
    expect(layout("profile.amount").alignClass).toBe("text-end");
    expect(layout("profile.amount").style).toEqual({
      minWidth: "180px",
      maxWidth: "400px",
      insetInlineEnd: "0px",
    });
  });
  it("uses a resized width and never reuses the previous layout for removed columns", () => {
    const layout = buildColumnLayouts(columns, { ...options, columnWidths: { name: 320 } });
    expect(layout("name").style).toEqual({
      width: "320px",
      minWidth: "320px",
      insetInlineStart: "44px",
    });
    const next = buildColumnLayouts(columns.slice(1), options);
    expect(next("name").column).toBeUndefined();
    expect(next("name").style).toBeUndefined();
    expect(next("profile.amount").minimum).toBe(NARROW_PRIMARY_COL_MAX_MIN_WIDTH_PX);
  });
});
