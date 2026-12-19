import { noStoreJson } from "../../src/core/services/session-relay-hmac.ts";
import {
  generateSsoBrowserBinding,
  setSsoBindingCookie,
  validateSameOriginBrowserRequest,
} from "../../src/core/services/session-relay-sso-binding.ts";

/**
 * Generates a CSPRNG first-party SSO login browser-binding nonce, sets it in an
 * `HttpOnly; SameSite=Lax` cookie, and returns its SHA-256 `browserBindingHash`.
 */
export async function bindSso(request: Request) {
  const validation = validateSameOriginBrowserRequest(request, { requireSecFetchSite: false });
  if (!validation.ok) return validation.response;

  const { nonce, browserBindingHash } = generateSsoBrowserBinding();
  const response = noStoreJson({ browserBindingHash }, 200);
  setSsoBindingCookie(response, nonce, validation.ctx.isSecureTransport);
  return response;
}
