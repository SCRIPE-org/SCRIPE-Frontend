/**
 * Matches keyboard command-search shortcuts (`Cmd+K` / `Ctrl+K`) using physical key code
 * (`event.code === "KeyK"`) so non-Latin / Arabic keyboard layouts work reliably.
 *
 * When synthetic DOM test events omit `event.code`, falls back safely to lowercase Latin `k`
 * (UTF-16 code unit 107) while still rejecting AltGr combinations (`event.altKey`).
 */
export function isCommandSearchShortcut(
  event: Pick<KeyboardEvent, "metaKey" | "ctrlKey" | "altKey" | "code" | "key">,
): boolean {
  if (!(event.metaKey || event.ctrlKey) || event.altKey) {
    return false;
  }
  if (event.code) {
    return event.code === "KeyK";
  }
  return (
    typeof event.key === "string" &&
    event.key.length === 1 &&
    event.key.toLowerCase().charCodeAt(0) === 107
  );
}
