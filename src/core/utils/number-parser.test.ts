import { expect, it } from "vitest";
import { parseLocalizedNumber } from "./number-parser";
it.each([
  ["٢٥.٥", 25.5],
  ["۲۵.۵", 25.5],
  ["٢٥٫٥", 25.5],
  ["١٬٢٣٤٫٥٠", 1234.5],
  ["۱۲۳٬۴۵۶٫۷۸", 123456.78],
  ["٠", 0],
  ["-٧٫٢", -7.2],
  ["20,000.50", 20000.5],
  ["20.000,50", 20000.5],
  ["25.5", 25.5],
  ["", undefined],
  ["غير متاح", undefined],
] as const)("parses %s", (value, expected) => {
  expect(parseLocalizedNumber(value)).toBe(expected);
});
