/**
 * Resolves the default IANA timezone for HRMS attendance forms and imports.
 * Uses the active browser timezone when valid, preferring `Africa/Cairo` for Arabic/Egypt
 * contexts instead of hardcoding `UTC`.
 */
export function resolveDefaultAttendanceTimezone(language?: string): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (resolved && resolved.trim().length > 0 && resolved.toUpperCase() !== "UTC") {
      return resolved;
    }
  } catch {
    // Ignore Intl errors in restricted runtimes
  }
  return language === "ar" ? "Africa/Cairo" : "UTC";
}
