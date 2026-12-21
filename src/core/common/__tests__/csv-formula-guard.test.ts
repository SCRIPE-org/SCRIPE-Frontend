import { describe, expect, it } from "vitest";
import { guardCsvExportCell, neutralizeCsvFormula, stripBidiControls } from "../csv-formula-guard";

describe("csv-formula-guard (BE CsvFormulaGuard parity)", () => {
  it("neutralizes OWASP CWE-1236 formula triggers including leading whitespace and Unicode Format chars", () => {
    const vectors = [
      "=CMD('calc')",
      "+1+1",
      "-1+1",
      "@SUM(1,2)",
      '\t=HYPERLINK("http://evil.com")',
      "\r\n=1+1",
      "\n=1+1",
      "  =1+1",
      "   +1+1",
      "   -1+1",
      "   @SUM(A1)",
      "\uFEFF=1+1",
      "\u200B=1+1",
      "\u200F-CMD",
      "\u{E0001}=1+1",
    ];

    for (const value of vectors) {
      expect(neutralizeCsvFormula(value)).toBe(`'${value}`);
      expect(guardCsvExportCell(value)).toBe(`"'${value.replace(/"/g, '""')}"`);
    }
  });

  it("preserves genuine finite negative and positive numbers verbatim as numeric strings", () => {
    expect(neutralizeCsvFormula(-42)).toBe("-42");
    expect(neutralizeCsvFormula(-3.14)).toBe("-3.14");
    expect(neutralizeCsvFormula(0)).toBe("0");
    expect(neutralizeCsvFormula(1250.75)).toBe("1250.75");
    expect(guardCsvExportCell(-42)).toBe('"-42"');
    expect(guardCsvExportCell(-3.14)).toBe('"-3.14"');
    expect(neutralizeCsvFormula(Number.NaN)).toBe("");
    expect(neutralizeCsvFormula(Number.POSITIVE_INFINITY)).toBe("");
    expect(neutralizeCsvFormula(Number.NEGATIVE_INFINITY)).toBe("");
  });

  it("leaves safe text, null/undefined, and RFC-4180 quoting accurate", () => {
    expect(neutralizeCsvFormula(null)).toBe("");
    expect(neutralizeCsvFormula(undefined)).toBe("");
    expect(neutralizeCsvFormula("")).toBe("");
    expect(neutralizeCsvFormula("Revenue Q4")).toBe("Revenue Q4");
    expect(neutralizeCsvFormula("أحمد حسن")).toBe("أحمد حسن");
    expect(guardCsvExportCell('Say "Hi", Team')).toBe('"Say ""Hi"", Team"');
  });

  it("strips dangerous BiDi override/isolate controls while preserving Arabic text", () => {
    expect(stripBidiControls("\u202Eabc\u202C")).toBe("abc");
    expect(stripBidiControls("\u2066أحمد\u2069")).toBe("أحمد");
    expect(stripBidiControls("\u200Etest\u200F")).toBe("test");
    expect(stripBidiControls(null)).toBe("");
  });
});
