import { describe, it, expect } from "vitest";
import { initializeFormData, withFieldDefaults, toSubmitData } from "./form-values";
import type { FieldConfig } from "./form-field-types";
describe("generic form values", () => {
  const fields: FieldConfig[] = [
    { name: "count", type: "number", defaultValue: 5 },
    { name: "date", type: "date" },
    { name: "title", type: "text", defaultValue: "Fallback" },
  ];
  it("keeps initial zeroes, nulls, local calendar days and unrelated keys", () => {
    const initial = Object.freeze({
      count: 0,
      title: null,
      date: new Date(2026, 4, 12),
      other: "x",
    });
    const data = initializeFormData(fields, initial);
    expect(data).toEqual({ count: 0, title: null, date: "2026-05-12", other: "x" });
    expect(withFieldDefaults(fields, data, initial)).toBe(data);
  });
  it("fills newly revealed fields without replacing edits or mutating state", () => {
    const edited = Object.freeze({ title: "", custom: false });
    const next = withFieldDefaults(fields, edited, { count: 7, date: new Date(2026, 4, 12) });
    expect(next).toEqual({ title: "", custom: false, count: 5, date: "2026-05-12" });
    expect(withFieldDefaults(fields, next, {})).toBe(next);
  });
  it("converts only declared values and preserves absent numbers", () => {
    const data = Object.freeze({ count: "0", date: "2026-05-12T13:45", other: "5" });
    expect(toSubmitData(fields, data)).toEqual({
      count: 0,
      date: "2026-05-12T13:45:00.000Z",
      other: "5",
    });
    expect(toSubmitData(fields, { date: "", count: "" })).toEqual({ count: "" });
    expect(toSubmitData(fields, { date: 42, count: "pending" })).toEqual({ count: "pending" });
  });
});
