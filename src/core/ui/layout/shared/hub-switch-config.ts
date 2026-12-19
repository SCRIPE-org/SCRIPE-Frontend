/**
 * Runtime Hub Switch Configuration (`SCRIPE-824` Legacy `/hub` Protected Rollback Backup)
 *
 * Strictly runtime-resolved (zero `NEXT_PUBLIC_*` build-time lock-in), mirroring
 * `shell-switch-config.ts` while keeping the shipped V05.1 Adaptive Hub as the default:
 *   Tier 1: Emergency Kill-Switch (`SCRIPE_HUB_KILL_SWITCH` -> `html[data-hub-kill-switch="true"]`) -> `"legacy"`
 *   Tier 2: Runtime Preference (`?hub=` query override > `scr_hub_mode` localStorage > cookie)
 *   Tier 3: Safe Default -> `"adaptive"` (shipped V05.1 Adaptive Hub)
 */

/** Supported standalone `/hub` launchpad hosts. */
export type HubKind = "adaptive" | "legacy";

/** Default production hub preserving the merged V05.1 Adaptive Hub (`SCRIPE-824`). */
export const DEFAULT_HUB_KIND: HubKind = "adaptive";

/** Runtime preference key stored in `localStorage` and mirrored to `document.cookie`. */
export const HUB_MODE_STORAGE_KEY = "scr_hub_mode";

/** Runtime preference cookie name read on SSR by `src/app/layout.tsx`. */
export const HUB_MODE_COOKIE_NAME = "scr_hub_mode";

/** DOM custom event dispatched whenever the runtime hub mode changes in-tab. */
export const HUB_CHANGE_EVENT = "scripe:hub-mode-changed";

/** Parses an untrusted string into a valid {@link HubKind}, returning `null` otherwise. */
export function parseHubKind(value: unknown): HubKind | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "adaptive" || normalized === "legacy") {
    return normalized;
  }
  return null;
}

/**
 * Evaluates the server-side `SCRIPE_HUB_KILL_SWITCH` environment variable.
 * Any truthy operator value (`"1"`, `"true"`, `"yes"`, `"on"`) forces the pre-V05.1 Legacy Hub.
 */
export function isHubKillSwitchEnvEnabled(rawValue: string | undefined): boolean {
  if (typeof rawValue !== "string") return false;
  const normalized = rawValue.trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes" || normalized === "on";
}

/** Reads whether SSR stamped the runtime emergency hub kill-switch attribute on `<html>`. */
export function isHubKillSwitchDomActive(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.getAttribute("data-hub-kill-switch") === "true";
}

function readCookieValue(name: string): string | null {
  if (typeof document === "undefined" || !document.cookie) return null;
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

type InMemoryHubOverride =
  | { readonly active: false }
  | { readonly active: true; readonly value: HubKind | null };

let inMemoryHubOverride: InMemoryHubOverride = { active: false };

/**
 * Reads the client-side runtime hub preference (`?hub=` query param > in-memory write fallback
 * > `localStorage` > cookie).
 * Returns `null` when unset or invalid so the resolver falls through to {@link DEFAULT_HUB_KIND}.
 */
export function readClientHubPreference(): HubKind | null {
  if (typeof window === "undefined") return null;

  try {
    const params = new URLSearchParams(window.location.search);
    const queryOverride = parseHubKind(params.get("hub"));
    if (queryOverride) return queryOverride;
  } catch {
    // Ignore malformed query string
  }

  if (inMemoryHubOverride.active) {
    return inMemoryHubOverride.value;
  }

  try {
    const stored = parseHubKind(window.localStorage.getItem(HUB_MODE_STORAGE_KEY));
    if (stored) return stored;
  } catch {
    // Ignore sandboxed / restricted localStorage
  }

  return parseHubKind(readCookieValue(HUB_MODE_COOKIE_NAME));
}

/**
 * Persists a runtime hub preference to both `localStorage` and cookie and notifies
 * live `HubSwitchHost` subscribers in the current tab without triggering a page reload.
 */
export function writeClientHubPreference(kind: HubKind): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(HUB_MODE_STORAGE_KEY, kind);
    inMemoryHubOverride = { active: false };
  } catch {
    inMemoryHubOverride = { active: true, value: kind };
  }

  try {
    const secureFlag = window.location?.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${HUB_MODE_COOKIE_NAME}=${encodeURIComponent(kind)}; Path=/; Max-Age=31536000; SameSite=Lax${secureFlag}`;
  } catch {
    // Ignore restricted cookie contexts
  }

  try {
    window.dispatchEvent(new CustomEvent(HUB_CHANGE_EVENT, { detail: { hub: kind } }));
  } catch {
    // Ignore synthetic event errors
  }
}

/** Clears the persisted runtime hub preference and notifies live subscribers. */
export function clearClientHubPreference(): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(HUB_MODE_STORAGE_KEY);
    inMemoryHubOverride = { active: false };
  } catch {
    inMemoryHubOverride = { active: true, value: null };
  }

  try {
    const secureFlag = window.location?.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${HUB_MODE_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax${secureFlag}`;
  } catch {
    // Ignore cookie errors
  }

  try {
    window.dispatchEvent(new CustomEvent(HUB_CHANGE_EVENT, { detail: { hub: DEFAULT_HUB_KIND } }));
  } catch {
    // Ignore synthetic event errors
  }
}

/**
 * Subscribes to runtime hub preference updates (same-tab custom events + cross-tab storage events).
 */
export function subscribeHubPreferenceChange(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === HUB_MODE_STORAGE_KEY) {
      inMemoryHubOverride = { active: false };
      listener();
    }
  };

  window.addEventListener(HUB_CHANGE_EVENT, listener);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(HUB_CHANGE_EVENT, listener);
    window.removeEventListener("storage", handleStorage);
  };
}

/** Input contract for deterministic runtime hub resolution. */
export interface ResolveRuntimeHubInput {
  readonly killSwitchActive?: boolean;
  readonly preference?: HubKind | null;
}

/**
 * Pure 3-tier runtime hub resolver:
 *   1. Kill-switch active (`SCRIPE_HUB_KILL_SWITCH`) -> `"legacy"`
 *   2. Valid runtime preference (`"adaptive"` | `"legacy"`)
 *   3. Safe default -> `"adaptive"` (shipped V05.1 Adaptive Hub)
 */
export function resolveRuntimeHub(input: ResolveRuntimeHubInput): HubKind {
  if (input.killSwitchActive) {
    return "legacy";
  }
  if (input.preference === "adaptive" || input.preference === "legacy") {
    return input.preference;
  }
  return DEFAULT_HUB_KIND;
}
