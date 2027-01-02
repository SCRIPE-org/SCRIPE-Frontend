import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useSudoStore } from "@core/store/useSudoStore";
/**
 * Generate a UUID v4 string.
 * Uses crypto.randomUUID() when available (secure contexts / HTTPS),
 * falls back to crypto.getRandomValues() (available in ALL contexts).
 * Both paths are cryptographically secure.
 */
function generateUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback: manual UUID v4 via crypto.getRandomValues()
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * S0.15: Enterprise-grade CSRF token store.
 *
 * OWASP Signed Double-Submit Cookie pattern with cross-origin SPA delivery.
 *
 * The backend issues a fresh HMAC-signed CSRF token on EVERY response via
 * the X-CSRF-Token response header (exposed via CORS). We capture it here
 * and echo it back on state-changing requests (POST/PUT/PATCH/DELETE).
 *
 * Why NOT read document.cookie:
 *   The __Host- cookie is set on the BACKEND domain (onrender.com), but the
 *   frontend is on the workspace host. Same-Origin Policy prevents JS on one domain
 *   from reading cookies set by another domain via document.cookie.
 *
 * Why this is still CSRF-safe:
 *   This token is HMAC-signed server-side with a secret + JWT jti.
 *   An attacker on evil.com:
 *     a) Cannot read the X-CSRF-Token response header (CORS blocks it)
 *     b) Cannot forge a valid HMAC without the server secret
 *     c) Cannot replay a token (it's session-bound via jti)
 *
 * Reference: OWASP CSRF Cheat Sheet — Signed Double-Submit Cookie
 */
let _csrfToken: string | null = null;

function getCsrfToken(): string | null {
  return _csrfToken;
}

export function setCsrfToken(token: string | null): void {
  if (token) _csrfToken = token;
}

// The i18n provider updates <html lang> synchronously, including in storage-restricted previews.
// Storage events only reach other tabs and can disagree with this tab's selected language.
export function requestLanguage(): "en" | "ar" {
  const lang = typeof document === "undefined" ? undefined : document.documentElement.lang;
  if (lang === "ar" || lang === "en") return lang;
  try {
    return typeof window !== "undefined" &&
      window.localStorage.getItem(STORAGE_KEYS.LANGUAGE) === "ar"
      ? "ar"
      : "en";
  } catch {
    return "en";
  }
}

const TENANT_CONTEXT_EXEMPT_PATH_FRAGMENTS = [
  "/auth/user/login",
  "/auth/user/logout",
  "/auth/user/refresh",
  "/auth/user/stop-impersonation",
  "/api/auth/session/",
] as const;

function shouldAttachTenantContextHeader(url?: string): boolean {
  if (!url) return true;
  const normalized = url.toLowerCase();
  return !TENANT_CONTEXT_EXEMPT_PATH_FRAGMENTS.some((fragment) => normalized.includes(fragment));
}

/**
 * Builds runtime security and context headers shared by Axios interceptors
 * and keepalive fetch calls (e.g., beforeunload user-settings flush).
 */
export function buildRequestSecurityHeaders(options?: {
  tenantContextId?: string | null;
  isMutating?: boolean;
  url?: string;
}): Record<string, string> {
  const headers: Record<string, string> = {
    "Accept-Language": requestLanguage(),
  };

  if (options?.tenantContextId && shouldAttachTenantContextHeader(options?.url)) {
    headers["X-Tenant-Context"] = options.tenantContextId;
  }

  if (options?.isMutating) {
    headers["X-Request-Timestamp"] = Date.now().toString();
    headers["X-Request-Nonce"] = generateUUID();

    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers["X-CSRF-Token"] = csrfToken;
    }
  }

  if (!String(options?.url ?? "").includes("/auth/sudo/")) {
    const sudoToken = useSudoStore.getState().getValidSudoToken();
    if (sudoToken) {
      headers["X-Sudo-Token"] = sudoToken;
    }
  }

  return headers;
}
