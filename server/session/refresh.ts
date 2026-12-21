import {
  buildSignedRelayHeaders,
  clearRelayCookies,
  extractRelaySessionTokens,
  noStoreJson,
  readRelayCookie,
  resolveUpstreamUrl,
  sanitizeRelayJsonPayload,
  setRelayCookie,
  validateRelayRequest,
} from "../../src/core/services/session-relay-hmac.ts";

export async function refreshSession(request: Request) {
  const validation = validateRelayRequest(request);
  if (!validation.ok) return validation.response;

  const parsedCookie = readRelayCookie(request, validation.ctx.isSecureTransport);
  if (!parsedCookie) {
    const unauthorized = noStoreJson({ error: "missing_refresh_session" }, 401);
    clearRelayCookies(unauthorized, validation.ctx.isSecureTransport);
    return unauthorized;
  }

  const canonicalPath =
    parsedCookie.principalType === "customer_account"
      ? "/api/v1/auth/customer-account/refresh"
      : "/api/v1/auth/admin/refresh";
  const forwardBody = JSON.stringify({ refreshToken: parsedCookie.refreshToken });
  const headers = buildSignedRelayHeaders({
    request,
    ctx: validation.ctx,
    canonicalPath,
    bodyJson: forwardBody,
  });

  try {
    const upstreamResponse = await fetch(resolveUpstreamUrl(canonicalPath), {
      method: "POST",
      headers,
      body: forwardBody,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });

    const text = await upstreamResponse.text();
    let rawJson: unknown = {};
    if (text) {
      try {
        rawJson = JSON.parse(text);
      } catch {
        rawJson = { error: "invalid_upstream_response" };
      }
    }

    const sanitized = sanitizeRelayJsonPayload(rawJson);
    const response = noStoreJson(sanitized, upstreamResponse.status);
    const upstreamRetryAfter = upstreamResponse.headers.get("retry-after");
    if (upstreamRetryAfter) {
      response.headers.set("Retry-After", upstreamRetryAfter);
    }

    if (upstreamResponse.status === 401 || upstreamResponse.status === 403) {
      clearRelayCookies(response, validation.ctx.isSecureTransport);
      return response;
    }

    if (upstreamResponse.ok) {
      const { refreshToken, principalType, maxAgeSeconds } = extractRelaySessionTokens(
        upstreamResponse,
        rawJson,
      );
      if (principalType !== parsedCookie.principalType) {
        const invalid = noStoreJson({ error: "invalid_principal_type" }, 502);
        clearRelayCookies(invalid, validation.ctx.isSecureTransport);
        return invalid;
      }
      if (refreshToken) {
        setRelayCookie(response, {
          principalType,
          refreshToken,
          isSecureTransport: validation.ctx.isSecureTransport,
          maxAgeSeconds,
        });
      }
    }

    return response;
  } catch {
    return noStoreJson({ error: "upstream_relay_unreachable" }, 502);
  }
}
