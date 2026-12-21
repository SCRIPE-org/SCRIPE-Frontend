/**
 * Spreadsheet Formula-Injection Guard (OWASP CWE-1236)
 *
 * Mirrors backend `Core.Application.DataExchange.CsvFormulaGuard.Neutralize` and
 * `StripBidiControls` for chart/dashboard data exports while preserving genuine
 * finite negative numeric values (e.g. `-42`, `-3.14`) as numbers rather than
 * prefixing them with an apostrophe.
 */

const FORMULA_TRIGGER_CHARS = new Set(["=", "+", "-", "@", "\t", "\r", "\n"]);
const UNICODE_FORMAT_RE = /\p{Cf}/u;
const BIDI_CONTROL_RE = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

function isLeadingIgnorable(ch: string): boolean {
  return /\s/.test(ch) || UNICODE_FORMAT_RE.test(ch);
}

/**
 * Strips Unicode bidirectional override/isolate control characters (U+200E..U+200F,
 * U+202A..U+202E, U+2066..U+2069) while preserving standard Arabic characters.
 */
export function stripBidiControls(value: string | null | undefined): string {
  if (!value) return "";
  return value.replace(BIDI_CONTROL_RE, "");
}

/**
 * Neutralizes spreadsheet formula payloads by prepending a single apostrophe when
 * a string value begins with `=`, `+`, `-`, `@`, `\t`, `\r`, or `\n` (including
 * after leading whitespace or Unicode Format invisibles).
 *
 * Genuine finite negative numbers (e.g. `-42`, `-3.14`) are preserved verbatim
 * as numeric strings so exported financial/KPI deltas remain numeric.
 */
export function neutralizeCsvFormula(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "";
  }

  const text = typeof value === "string" ? value : String(value);
  if (text.length === 0) {
    return "";
  }

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (FORMULA_TRIGGER_CHARS.has(ch)) {
      return `'${text}`;
    }
    if (isLeadingIgnorable(ch)) {
      continue;
    }
    break;
  }

  return text;
}

/**
 * Neutralizes formula triggers (preserving finite numeric values) and wraps the
 * result as an RFC-4180 double-quoted CSV cell.
 */
export function guardCsvExportCell(value: unknown): string {
  const safe = neutralizeCsvFormula(value);
  return `"${safe.replace(/"/g, '""')}"`;
}
