/**
 * Safe localStorage helpers for remembering the visitor's last-used
 * sign-in method and tenant-scoped SSO provider preference.
 */

const LAST_METHOD_KEY = "scripe.auth.lastMethod";
const LAST_SSO_IDP_PREFIX = "scripe.auth.lastSsoIdp.";

export type RememberedAuthMethod = "passkey" | "magic" | "phone" | "qr" | "sso";

export function readLastAuthMethod(): RememberedAuthMethod | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(LAST_METHOD_KEY);
    if (
      val === "passkey" ||
      val === "magic" ||
      val === "phone" ||
      val === "qr" ||
      val === "sso"
    ) {
      return val;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLastAuthMethod(method: RememberedAuthMethod): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LAST_METHOD_KEY, method);
  } catch {
    // Storage unavailable (private browsing / strict policy)
  }
}

function ssoStorageKey(tenantScope: string | null | undefined): string {
  const key = (tenantScope ?? "platform").trim().toLowerCase() || "platform";
  return `${LAST_SSO_IDP_PREFIX}${key}`;
}

export function readLastSsoProviderId(tenantScope: string | null | undefined): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ssoStorageKey(tenantScope));
  } catch {
    return null;
  }
}

export function saveLastSsoProviderId(
  tenantScope: string | null | undefined,
  providerId: string,
): void {
  if (typeof window === "undefined" || !providerId) return;
  try {
    window.localStorage.setItem(ssoStorageKey(tenantScope), providerId);
  } catch {
    // Storage unavailable
  }
}
