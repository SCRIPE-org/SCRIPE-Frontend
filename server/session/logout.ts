import {
  buildSignedRelayHeaders,
  clearRelayCookies,
  noStoreJson,
  readRelayCookie,
  resolveUpstreamUrl,
  validateRelayRequest,
} from "../../src/core/services/session-relay-hmac.ts";

/**
 * First-party custom-domain logout relay. Revokes the stored server refresh token,
 * forwards any supplied Bearer `Authorization` header for immediate JTI blacklisting & Sudo
 * eviction, and clears `__Host-scripe_refresh_token` / dev cookies.
 */
export async function logoutSession(request: Request) {
  const validation = validateRelayRequest(request);
  if (!validation.ok) return validation.response;

  let logoutScope: "app" | "central" = "app";
  try {
    const rawBody = await request.text();
    if (rawBody.trim()) {
      const parsed = JSON.parse(rawBody) as { logoutScope?: unknown };
      if (parsed?.logoutScope === "central") {
        logoutScope = "central";
      }
    }
  } catch {
    // Empty or malformed logout payload still revokes with safe "app" default
  }

  const parsedCookie = readRelayCookie(request, validation.ctx.isSecureTransport);
  const hasAuthHeader = Boolean(request.headers.get("authorization")?.trim());
  if (!parsedCookie && !hasAuthHeader) {
    const response = noStoreJson({ success: true }, 200);
    clearRelayCookies(response, validation.ctx.isSecureTransport);
    return response;
  }

  const canonicalPath =
    parsedCookie?.principalType === "customer_account"
      ? "/api/v1/auth/customer-account/logout"
      : "/api/v1/auth/admin/logout";
  const forwardBody = JSON.stringify({
    ...(parsedCookie ? { refreshToken: parsedCookie.refreshToken } : {}),
    logoutScope,
  });
  const headers = buildSignedRelayHeaders({
    request,
    ctx: validation.ctx,
    canonicalPath,
    bodyJson: forwardBody,
    forwardAuth: true,
  });

  try {
    await fetch(resolveUpstreamUrl(canonicalPath), {
      method: "POST",
      headers,
      body: forwardBody,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    // Always expire local first-party relay cookie even if upstream fails
  }

  const response = noStoreJson({ success: true }, 200);
  clearRelayCookies(response, validation.ctx.isSecureTransport);
  return response;
}
