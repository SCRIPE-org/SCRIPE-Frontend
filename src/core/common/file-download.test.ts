import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  buildCsvBlobWithBom,
  downloadBlobFile,
  neutralizeCsvFormulaValue,
  parseContentDispositionFilename,
  sanitizeCsvCell,
} from "./file-download";

describe("parseContentDispositionFilename", () => {
  it("prefers RFC 5987 filename* UTF-8 encoding and decodes Arabic filenames", () => {
    const header =
      "attachment; filename=\"fallback.pdf\"; filename*=UTF-8''%D8%AA%D9%82%D8%B1%D9%8A%D8%B1%202026.pdf";
    expect(parseContentDispositionFilename(header, "default.pdf")).toBe("تقرير 2026.pdf");
  });

  it("extracts quoted and unquoted filename parameters", () => {
    expect(
      parseContentDispositionFilename('attachment; filename="compliance-report-2026.csv"', "f.csv"),
    ).toBe("compliance-report-2026.csv");
    expect(parseContentDispositionFilename("attachment; filename=export-data.xlsx", "f.xlsx")).toBe(
      "export-data.xlsx",
    );
  });

  it("strips path traversal segments, slashes, and control/BiDi characters", () => {
    expect(
      parseContentDispositionFilename('attachment; filename="../../etc/passwd"', "fallback.csv"),
    ).toBe("passwd");
    expect(
      parseContentDispositionFilename(
        'attachment; filename="..\\..\\secret\\report\u202E.xlsx"',
        "fallback.xlsx",
      ),
    ).toBe("report.xlsx");
    expect(parseContentDispositionFilename('attachment; filename="../.."', "fallback.csv")).toBe(
      "fallback.csv",
    );
  });

  it("returns sanitized fallbackName when header is missing or malformed", () => {
    expect(parseContentDispositionFilename(null, "report.csv")).toBe("report.csv");
    expect(parseContentDispositionFilename(undefined, "report.csv")).toBe("report.csv");
    expect(parseContentDispositionFilename("inline", "report.csv")).toBe("report.csv");
    expect(parseContentDispositionFilename("attachment; filename*=UTF-8''%E0%A4%A", "f.csv")).toBe(
      "%E0%A4%A",
    );
  });
});

describe("downloadBlobFile", () => {
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    vi.useFakeTimers();
    URL.createObjectURL = vi.fn(() => "blob:https://app.scripe.test/object-1");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    vi.restoreAllMocks();
  });

  it("creates an off-DOM anchor, clicks it, removes it, and revokes the URL after 1000ms", () => {
    const appendSpy = vi.spyOn(document.body, "appendChild");
    const removeSpy = vi.spyOn(document.body, "removeChild");
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    const blob = new Blob(["hello"], { type: "text/plain" });
    downloadBlobFile(blob, "../../unsafe/report.txt");

    expect(URL.createObjectURL).toHaveBeenCalledWith(blob);
    expect(appendSpy).toHaveBeenCalledTimes(1);
    const anchor = appendSpy.mock.calls[0][0] as HTMLAnchorElement;
    expect(anchor.tagName).toBe("A");
    expect(anchor.href).toBe("blob:https://app.scripe.test/object-1");
    expect(anchor.download).toBe("report.txt");
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(removeSpy).toHaveBeenCalledWith(anchor);
    expect(document.body.contains(anchor)).toBe(false);

    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(999);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:https://app.scripe.test/object-1");
  });
});

describe("sanitizeCsvCell & neutralizeCsvFormulaValue", () => {
  it("handles null, undefined, and numeric formatting safely", () => {
    expect(sanitizeCsvCell(null)).toBe('""');
    expect(sanitizeCsvCell(undefined)).toBe('""');
    expect(sanitizeCsvCell(0)).toBe('"0"');
    expect(sanitizeCsvCell(1250.75)).toBe('"1250.75"');
    expect(sanitizeCsvCell(-42.5)).toBe('"\'-42.5"');
    expect(sanitizeCsvCell(Number.NaN)).toBe('""');
    expect(sanitizeCsvCell(Number.POSITIVE_INFINITY)).toBe('""');
  });

  it("neutralizes direct and obfuscated OWASP CWE-1236 formula triggers", () => {
    expect(neutralizeCsvFormulaValue("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(neutralizeCsvFormulaValue("+201001234567")).toBe("'+201001234567");
    expect(neutralizeCsvFormulaValue("-1+1")).toBe("'-1+1");
    expect(neutralizeCsvFormulaValue("@cmd|' /C calc'!A0")).toBe("'@cmd|' /C calc'!A0");
    expect(neutralizeCsvFormulaValue("\t1+1")).toBe("'\t1+1");
    expect(neutralizeCsvFormulaValue("\r=1+1")).toBe("'\r=1+1");
    expect(neutralizeCsvFormulaValue('  =HYPERLINK("http://evil")')).toBe(
      '\'  =HYPERLINK("http://evil")',
    );
    expect(neutralizeCsvFormulaValue("\uFEFF=1+1")).toBe("'\uFEFF=1+1");
    expect(neutralizeCsvFormulaValue("\u202E=1+1")).toBe("'\u202E=1+1");
    expect(neutralizeCsvFormulaValue("\u061C@SUM(1)")).toBe("'\u061C@SUM(1)");
    expect(neutralizeCsvFormulaValue("\u0000+cmd")).toBe("'\u0000+cmd");
  });

  it("preserves safe Arabic and English text while applying RFC 4180 quote escaping", () => {
    expect(sanitizeCsvCell("أحمد حسن")).toBe('"أحمد حسن"');
    expect(sanitizeCsvCell("\u200Fمرحبا بكم")).toBe('"\u200Fمرحبا بكم"');
    expect(sanitizeCsvCell('Say "Hello", World')).toBe('"Say ""Hello"", World"');
  });
});

describe("buildCsvBlobWithBom", () => {
  it("prepends UTF-8 BOM bytes and neutralizes formula payloads with Arabic rendering support", async () => {
    const blob = buildCsvBlobWithBom(
      ["الاسم", "Value"],
      [
        ["محمد علي", "=SUM(A1:A2)"],
        ["\uFEFF\u202E+cmd", 'Quote "test"'],
      ],
    );

    expect(blob.type).toBe("text/csv;charset=utf-8;");
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);

    const decodedWithoutBomStrip = new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes);
    expect(decodedWithoutBomStrip.startsWith("\uFEFF")).toBe(true);
    expect(decodedWithoutBomStrip).toBe(
      '\uFEFF"الاسم","Value"\r\n"محمد علي","\'=SUM(A1:A2)"\r\n"\'\uFEFF\u202E+cmd","Quote ""test"""',
    );
  });
});
