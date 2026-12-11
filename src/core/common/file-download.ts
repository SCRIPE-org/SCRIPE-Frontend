/**
 * Secure Browser File Download, Content-Disposition Parsing & CSV Hardening Utilities
 *
 * Centralizes authenticated Blob download triggers, RFC 5987 / RFC 6266 Content-Disposition
 * filename parsing with path-traversal protection, and OWASP CWE-1236 CSV formula-injection
 * neutralization with UTF-8 BOM emission for clean Excel Arabic rendering.
 */

const CSV_FORMULA_TRIGGERS = new Set(["=", "+", "-", "@", "\t", "\r", "\n"]);

function isLeadingIgnorableCsvChar(code: number): boolean {
  if (code <= 0x1f || code === 0x7f) return true;
  if (
    code === 0x00a0 ||
    code === 0x00ad ||
    code === 0x061c ||
    code === 0x1680 ||
    code === 0x180e ||
    (code >= 0x2000 && code <= 0x200f) ||
    (code >= 0x2028 && code <= 0x202f) ||
    (code >= 0x205f && code <= 0x206f) ||
    code === 0x3000 ||
    code === 0xfeff
  ) {
    return true;
  }
  return /\s/.test(String.fromCharCode(code));
}

function stripUnsafeFilenameControls(value: string): string {
  let out = "";
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (
      code <= 0x1f ||
      code === 0x7f ||
      code === 0x00ad ||
      code === 0x061c ||
      (code >= 0x200b && code <= 0x200f) ||
      (code >= 0x202a && code <= 0x202e) ||
      (code >= 0x2060 && code <= 0x206f) ||
      code === 0xfeff
    ) {
      continue;
    }
    out += value[i];
  }
  return out;
}

function sanitizeDownloadFilename(rawName: string, fallbackName: string): string {
  const cleanFallback = fallbackName ? sanitizeSingleFilename(fallbackName) || "download" : "";
  const candidate = sanitizeSingleFilename(rawName);
  return candidate || cleanFallback;
}

function sanitizeSingleFilename(rawName: string): string {
  if (!rawName || typeof rawName !== "string") return "";
  const stripped = stripUnsafeFilenameControls(rawName).trim();
  if (!stripped) return "";

  const segments = stripped.split(/[/\\]+/).filter((s) => s.length > 0 && s !== "." && s !== "..");
  if (segments.length === 0) return "";

  const basename = segments[segments.length - 1]
    .replace(/[<>:"/\\|?*]/g, "_")
    .replace(/\.{2,}/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .trim();

  if (!basename || basename === "." || basename === "..") return "";
  return basename;
}

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Parses a server `Content-Disposition` header into a safe local filename.
 * Prefers RFC 5987 `filename*=UTF-8''...` over quoted/unquoted `filename=...`,
 * strips path-traversal segments and control/BiDi characters, and falls back
 * deterministically to `fallbackName` when missing or unsafe.
 */
export function parseContentDispositionFilename(
  headerValue: string | null | undefined,
  fallbackName: string,
): string {
  if (!headerValue || typeof headerValue !== "string") {
    return sanitizeDownloadFilename("", fallbackName);
  }

  // 1. Prefer RFC 5987 extended parameter: filename*=charset'lang'encoded-value
  const rfc5987Match = headerValue.match(/filename\*\s*=\s*(?:"([^"]*)"|'([^']*)'|([^;\r\n]+))/i);
  if (rfc5987Match) {
    const rawExt = (rfc5987Match[1] ?? rfc5987Match[2] ?? rfc5987Match[3] ?? "").trim();
    const extParts = rawExt.match(/^[^']*'[^']*'(.*)$/);
    const decoded = safeDecodeURIComponent(extParts ? extParts[1] : rawExt);
    const sanitized = sanitizeSingleFilename(decoded);
    if (sanitized) return sanitized;
  }

  // 2. Fallback to standard filename="..." or filename=... (never fall through from quoted to bare)
  const quotedMatch = headerValue.match(/filename\s*=\s*"((?:[^"\\]|\\.)*)"/i);
  if (quotedMatch) {
    const unescaped = (quotedMatch[1] ?? "").replace(/\\(["\\])/g, "$1");
    return sanitizeDownloadFilename(unescaped, fallbackName);
  }

  const singleQuotedOrBareMatch = headerValue.match(/filename\s*=\s*(?:'([^']*)'|([^;\r\n"']+))/i);
  if (singleQuotedOrBareMatch) {
    const raw = (singleQuotedOrBareMatch[1] ?? singleQuotedOrBareMatch[2] ?? "").trim();
    return sanitizeDownloadFilename(raw, fallbackName);
  }

  return sanitizeDownloadFilename("", fallbackName);
}

/**
 * Triggers a deterministic browser download for a Blob using an off-DOM anchor
 * and revokes the temporary object URL after 1000ms.
 */
export function downloadBlobFile(blob: Blob, filename: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  const safeFilename = sanitizeDownloadFilename(filename, "download");
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = safeFilename;
  anchor.style.display = "none";

  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    if (anchor.parentNode) {
      anchor.parentNode.removeChild(anchor);
    }
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}

function formatCsvRawValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "";
  }
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString();
  }
  return String(value);
}

/**
 * Neutralizes spreadsheet formula payloads (OWASP CWE-1236) mirroring backend
 * `CsvFormulaGuard.Neutralize`: scans past leading ASCII control characters,
 * whitespace, BOM, and Unicode Format/BiDi characters and prefixes `'` when
 * the first active character is `=`, `+`, `-`, `@`, `\t`, `\r`, or `\n`.
 */
export function neutralizeCsvFormulaValue(value: unknown): string {
  const raw = formatCsvRawValue(value);
  if (!raw) return "";

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (CSV_FORMULA_TRIGGERS.has(ch)) {
      return `'${raw}`;
    }
    if (isLeadingIgnorableCsvChar(raw.charCodeAt(i))) {
      continue;
    }
    break;
  }

  return raw;
}

/**
 * Neutralizes formula-injection triggers and formats a cell value as an
 * RFC-4180 double-quoted CSV cell with doubled internal double quotes.
 */
export function sanitizeCsvCell(value: unknown): string {
  const safe = neutralizeCsvFormulaValue(value);
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Builds an RFC-4180 CSV `Blob` with every header and cell neutralized via
 * {@link sanitizeCsvCell} and a leading UTF-8 BOM (`\uFEFF`) so Excel renders
 * Arabic and multilingual UTF-8 text accurately.
 */
export function buildCsvBlobWithBom(
  headers: ReadonlyArray<unknown>,
  rows: ReadonlyArray<ReadonlyArray<unknown>>,
): Blob {
  const headerLine = headers.map((header) => sanitizeCsvCell(header)).join(",");
  const rowLines = rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(","));
  const csv = [headerLine, ...rowLines].join("\r\n");
  return new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
}
