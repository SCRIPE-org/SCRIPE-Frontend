/**
 * Runtime 4-Tier Shell Switch Configuration (`SCRIPE-822` / `UX-DEC-06` / `UX-DEC-07-H`)
 *
 * Strictly runtime-resolved (zero `NEXT_PUBLIC_*` build-time lock-in):
 *   Tier 1: Emergency Kill-Switch (`SCRIPE_SHELL_KILL_SWITCH` -> `html[data-shell-kill-switch="true"]`) -> `"legacy-nexus"`
 *   Tier 2: Entitlement / Feature Gate (`Shell.Adaptive.Enabled === false`) -> `"legacy-nexus"`
 *   Tier 3: Runtime Preference (`?shell=` safe query override > `scr_shell_mode` storage > cookie)
 *   Tier 4: Safe Default -> `"legacy-nexus"`
 */

/** Supported operational shell hosts rendered inside `AuthenticatedShellFrame`. */
export type ShellKind = "legacy-nexus" | "adaptive";

/** Default production shell guaranteeing 100% Legacy Nexus preservation. */
export const DEFAULT_SHELL_KIND: ShellKind = "legacy-nexus";

/** Runtime preference key stored in `localStorage` and mirrored to `document.cookie`. */
export const SHELL_MODE_STORAGE_KEY = "scr_shell_mode";

/** Runtime preference cookie name read on SSR by `src/app/layout.tsx`. */
export const SHELL_MODE_COOKIE_NAME = "scr_shell_mode";

/** Entitlement feature key controlling Adaptive shell availability when explicitly configured. */
export const SHELL_ADAPTIVE_FEATURE_KEY = "Shell.Adaptive.Enabled";

/** DOM custom event dispatched whenever the runtime shell mode changes in-tab. */
export const SHELL_CHANGE_EVENT = "scripe:shell-mode-changed";

/** Parses an untrusted string into a valid {@link ShellKind}, returning `null` otherwise. */
export function parseShellKind(value: unknown): ShellKind | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "legacy-nexus" || normalized === "adaptive") {
    return normalized;
  }
  return null;
}

/**
 * Evaluates the server-side `SCRIPE_SHELL_KILL_SWITCH` environment variable.
 * Any truthy operator value (`"1"`, `"true"`, `"yes"`, `"on"`) forces Legacy Nexus immediately.
 */
export function isShellKillSwitchEnvEnabled(rawValue: string | undefined): boolean {
  if (typeof rawValue !== "string") return false;
  const normalized = rawValue.trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes" || normalized === "on";
}

/** Reads whether SSR stamped the runtime emergency kill-switch attribute on `<html>`. */
export function isShellKillSwitchDomActive(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.getAttribute("data-shell-kill-switch") === "true";
}

function readCookieValue(name: string): string | null {
  if (typeof document === "undefined" || window.origin === "null" || !document.cookie) return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        return decodeURIComponent(trimmed.slice(prefix.length));
      } catch {
        return trimmed.slice(prefix.length);
      }
    }
  }
  return null;
}

type InMemoryPreferenceOverride =
  | { readonly active: false }
  | { readonly active: true; readonly value: ShellKind | null };

let inMemoryPreferenceOverride: InMemoryPreferenceOverride = { active: false };

/**
 * Reads the client-side runtime shell preference (`?shell=` query param > in-memory write fallback
 * > `localStorage` > cookie).
 * Returns `null` when unset or invalid so the resolver falls through to {@link DEFAULT_SHELL_KIND}.
 */
export function readClientShellPreference(): ShellKind | null {
  if (typeof window === "undefined") return null;

  try {
    const params = new URLSearchParams(window.location.search);
    const queryOverride = parseShellKind(params.get("shell"));
    if (queryOverride) return queryOverride;
  } catch {
    // Ignore malformed query string
  }

  if (inMemoryPreferenceOverride.active) {
    return inMemoryPreferenceOverride.value;
  }

  try {
    const stored = parseShellKind(window.localStorage.getItem(SHELL_MODE_STORAGE_KEY));
    if (stored) return stored;
  } catch {
    // Ignore sandboxed / restricted localStorage
  }

  return parseShellKind(readCookieValue(SHELL_MODE_COOKIE_NAME));
}

/**
 * Persists a runtime shell preference to both `localStorage` and cookie and notifies
 * live `ShellSwitchHost` subscribers in the current tab without triggering a page reload.
 * If `localStorage.setItem` fails while an older value remains readable, retains an in-memory
 * override so live subscribers always observe the updated preference.
 */
export function writeClientShellPreference(kind: ShellKind): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(SHELL_MODE_STORAGE_KEY, kind);
    inMemoryPreferenceOverride = { active: false };
  } catch {
    inMemoryPreferenceOverride = { active: true, value: kind };
  }

  try {
    const secureFlag = window.location?.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${SHELL_MODE_COOKIE_NAME}=${encodeURIComponent(kind)}; Path=/; Max-Age=31536000; SameSite=Lax${secureFlag}`;
  } catch {
    // Ignore restricted cookie contexts
  }

  try {
    window.dispatchEvent(new CustomEvent(SHELL_CHANGE_EVENT, { detail: { shell: kind } }));
  } catch {
    // Ignore synthetic event errors
  }
}

/** Clears the persisted runtime shell preference and notifies live subscribers. */
export function clearClientShellPreference(): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(SHELL_MODE_STORAGE_KEY);
    inMemoryPreferenceOverride = { active: false };
  } catch {
    inMemoryPreferenceOverride = { active: true, value: null };
  }

  try {
    const secureFlag = window.location?.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${SHELL_MODE_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax${secureFlag}`;
  } catch {
    // Ignore cookie errors
  }

  try {
    window.dispatchEvent(
      new CustomEvent(SHELL_CHANGE_EVENT, { detail: { shell: DEFAULT_SHELL_KIND } }),
    );
  } catch {
    // Ignore synthetic event errors
  }
}

/**
 * Subscribes to runtime shell preference updates (same-tab custom events + cross-tab storage events).
 */
export function subscribeShellPreferenceChange(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SHELL_MODE_STORAGE_KEY) {
      inMemoryPreferenceOverride = { active: false };
      listener();
    }
  };

  window.addEventListener(SHELL_CHANGE_EVENT, listener);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(SHELL_CHANGE_EVENT, listener);
    window.removeEventListener("storage", handleStorage);
  };
}

/** Minimal feature-flag entry shape compatible with cached `user-subscription` payloads. */
export interface ShellEntitlementFeatureEntry {
  readonly featureKey?: string | null;
  readonly value?: unknown;
}

/**
 * Evaluates whether `Shell.Adaptive.Enabled` is explicitly enabled or disabled in cached features.
 * Returns `false` ONLY when explicitly disabled (`false` / `"false"` / `"0"`), `true` when explicitly
 * enabled, and `null` when absent/unseeded so dev/platform environments can still test runtime switching.
 */
export function readAdaptiveEntitlementFromFeatures(
  features: readonly ShellEntitlementFeatureEntry[] | null | undefined,
): boolean | null {
  if (!Array.isArray(features) || features.length === 0) return null;
  const target = SHELL_ADAPTIVE_FEATURE_KEY.toLowerCase();
  const match = features.find(
    (entry) => typeof entry?.featureKey === "string" && entry.featureKey.toLowerCase() === target,
  );
  if (!match) return null;
  if (typeof match.value === "boolean") return match.value;
  if (typeof match.value === "number") return match.value !== 0;
  if (typeof match.value === "string") {
    const normalized = match.value.trim().toLowerCase();
    if (
      normalized === "false" ||
      normalized === "0" ||
      normalized === "off" ||
      normalized === "no"
    ) {
      return false;
    }
    if (
      normalized === "true" ||
      normalized === "1" ||
      normalized === "on" ||
      normalized === "yes"
    ) {
      return true;
    }
  }
  return null;
}

/** Input contract for deterministic 4-tier shell resolution. */
export interface ResolveRuntimeShellInput {
  readonly killSwitchActive?: boolean;
  readonly adaptiveEntitled?: boolean | null;
  readonly preference?: ShellKind | null;
}

/**
 * Pure 4-tier runtime shell resolver:
 *   1. Kill-switch active -> `"legacy-nexus"`
 *   2. Entitlement explicitly `false` -> `"legacy-nexus"`
 *   3. Valid runtime preference (`"adaptive"` | `"legacy-nexus"`)
 *   4. Safe default -> `"legacy-nexus"`
 */
export function resolveRuntimeShell(input: ResolveRuntimeShellInput): ShellKind {
  if (input.killSwitchActive) {
    return DEFAULT_SHELL_KIND;
  }
  if (input.adaptiveEntitled === false) {
    return DEFAULT_SHELL_KIND;
  }
  if (input.preference === "adaptive" || input.preference === "legacy-nexus") {
    return input.preference;
  }
  return DEFAULT_SHELL_KIND;
}
