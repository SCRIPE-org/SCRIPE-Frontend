import {
  buildSignedRelayHeaders,
  clearRelayCookies,
  isValidPrincipalType,
  noStoreJson,
  readRelayCookie,
  resolveUpstreamUrl,
  validateRelayRequest,
  type RelayPrincipalType,
} from "../../src/core/services/session-relay-hmac.ts";

/**
 * Decodes only the routing discriminator (`principal_type`) from a Bearer JWT payload when no
 * relay cookie is present. Authorization and cryptographic verification remain strictly enforced
 * by the backend API before any `jti` revocation occurs.
 */
function readBearerPrincipalTypeHint(authHeader: string | null): RelayPrincipalType | null {
  if (!authHeader) return null;
  const match = /^Bearer\s+([^\s]+)$/i.exec(authHeader.trim());
  if (!match) return null;
  const segments = match[1].split(".");
  if (segments.length !== 3 || !segments[1]) return null;
  try {
    const json = Buffer.from(segments[1], "base64url").toString("utf8");
    const claims = JSON.parse(json) as { principal_type?: unknown };
    return isValidPrincipalType(claims?.principal_type) ? claims.principal_type : null;
  } catch {
    return null;
  }
}

/**
 * First-party custom-domain logout relay. Revokes the stored server refresh token,
 * forwards any supplied Bearer `Authorization` header for immediate JTI blacklisting & Sudo
 * eviction, and clears `__Host-scripe_refresh_v2` plus legacy v1/dev cookies.
 */
export async function logoutSession(request: Request) {
  const validation = validateRelayRequest(request);
  if (!validation.ok) return validation.response;

  let logoutScope: "app" | "central" = "app";
  let bodyPrincipalType: RelayPrincipalType | null = null;
  let hasInvalidBodyPrincipal = false;
  try {
    const rawBody = await request.text();
    if (rawBody.trim()) {
      const parsed = JSON.parse(rawBody) as { logoutScope?: unknown; principalType?: unknown };
      if (parsed?.logoutScope === "central") {
        logoutScope = "central";
      }
      if (parsed?.principalType !== undefined && parsed?.principalType !== null) {
        if (isValidPrincipalType(parsed.principalType)) {
          bodyPrincipalType = parsed.principalType;
        } else {
          hasInvalidBodyPrincipal = true;
        }
      }
    }
  } catch {
    // Empty or malformed logout payload still revokes with safe "app" default
  }

  const parsedCookie = readRelayCookie(request, validation.ctx.isSecureTransport);
  const authHeader = request.headers.get("authorization")?.trim() ?? null;
  const hasAuthHeader = Boolean(authHeader);
  if (!parsedCookie && !hasAuthHeader) {
    const response = noStoreJson({ success: true }, 200);
    clearRelayCookies(response, validation.ctx.isSecureTransport);
    return response;
  }

  let principalType: RelayPrincipalType | null = parsedCookie?.principalType ?? null;
  if (!principalType) {
    if (hasInvalidBodyPrincipal) {
      const response = noStoreJson({ success: true }, 200);
      clearRelayCookies(response, validation.ctx.isSecureTransport);
      return response;
    }
    const jwtPrincipalHint = readBearerPrincipalTypeHint(authHeader);
    if (jwtPrincipalHint && bodyPrincipalType && jwtPrincipalHint !== bodyPrincipalType) {
      const response = noStoreJson({ success: true }, 200);
      clearRelayCookies(response, validation.ctx.isSecureTransport);
      return response;
    }
    principalType = jwtPrincipalHint ?? bodyPrincipalType;
    if (!principalType) {
      const response = noStoreJson({ success: true }, 200);
      clearRelayCookies(response, validation.ctx.isSecureTransport);
      return response;
    }
  }

  const canonicalPath =
    principalType === "customer_account"
      ? "/api/v1/auth/customer-account/logout"
      : "/api/v1/auth/user/logout";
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
