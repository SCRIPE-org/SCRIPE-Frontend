import { parseCookie, stringifySetCookie } from "cookie";

export const RELAY_COOKIE_PROD = "__Host-scripe_refresh_v2";
export const RELAY_COOKIE_DEV_HTTP = "scripe_custom_refresh_v2";
export const LEGACY_RELAY_COOKIE_PROD = "__Host-scripe_refresh_token";
export const LEGACY_RELAY_COOKIE_DEV_HTTP = "scripe_custom_refresh_token";

export type RelayPrincipalType = "user" | "customer_account";

export interface ParsedRelayCookie {
  principalType: RelayPrincipalType;
  refreshToken: string;
}

export function isValidPrincipalType(value: unknown): value is RelayPrincipalType {
  return value === "user" || value === "customer_account";
}

export function readRelayCookie(
  request: Request,
  isSecureTransport: boolean,
): ParsedRelayCookie | null {
  const isProd = process.env.NODE_ENV === "production";
  const raw =
    parseCookie(request.headers.get("cookie") ?? "")[RELAY_COOKIE_PROD] ??
    (!isProd && !isSecureTransport
      ? parseCookie(request.headers.get("cookie") ?? "")[RELAY_COOKIE_DEV_HTTP]
      : undefined);
  if (!raw) return null;

  const sepIdx = raw.indexOf("|");
  if (sepIdx <= 0) return null;
  const principalType = raw.slice(0, sepIdx);
  const refreshToken = raw.slice(sepIdx + 1);
  if (!isValidPrincipalType(principalType) || !refreshToken.trim()) {
    return null;
  }
  return { principalType, refreshToken };
}

export function setRelayCookie(
  response: Response,
  params: {
    principalType: RelayPrincipalType;
    refreshToken: string;
    isSecureTransport: boolean;
    maxAgeSeconds?: number | null;
  },
): void {
  const isProd = process.env.NODE_ENV === "production";
  const cookieName = isProd || params.isSecureTransport ? RELAY_COOKIE_PROD : RELAY_COOKIE_DEV_HTTP;
  const maxAge =
    params.maxAgeSeconds && Number.isFinite(params.maxAgeSeconds) && params.maxAgeSeconds > 0
      ? Math.floor(params.maxAgeSeconds)
      : undefined;

  response.headers.append(
    "Set-Cookie",
    stringifySetCookie(
      {
        name: cookieName,
        value: `${params.principalType}|${params.refreshToken}`,
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isProd || params.isSecureTransport,
        ...(maxAge !== undefined ? { maxAge } : {}),
      },
      { encode: encodeURIComponent },
    ),
  );
}

export function clearRelayCookies(response: Response, isSecureTransport: boolean): void {
  const isProd = process.env.NODE_ENV === "production";
  for (const name of [RELAY_COOKIE_PROD, LEGACY_RELAY_COOKIE_PROD]) {
    response.headers.append(
      "Set-Cookie",
      stringifySetCookie(
        {
          name,
          value: "",
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          secure: true,
          maxAge: 0,
        },
        { encode: encodeURIComponent },
      ),
    );
  }
  if (!isProd && !isSecureTransport) {
    for (const name of [RELAY_COOKIE_DEV_HTTP, LEGACY_RELAY_COOKIE_DEV_HTTP]) {
      response.headers.append(
        "Set-Cookie",
        stringifySetCookie(
          {
            name,
            value: "",
            httpOnly: true,
            sameSite: "lax",
            path: "/",
            secure: false,
            maxAge: 0,
          },
          { encode: encodeURIComponent },
        ),
      );
    }
  }
}

function stripRefreshKeys(record: Record<string, unknown>): Record<string, unknown> {
  const clone = { ...record };
  delete clone.refreshToken;
  delete clone.RefreshToken;
  delete clone.staySignedIn;
  delete clone.StaySignedIn;
  return clone;
}

export function sanitizeRelayJsonPayload(payload: unknown): unknown {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return payload;
  }
  const clone = stripRefreshKeys(payload as Record<string, unknown>);
  if (clone.data && typeof clone.data === "object" && !Array.isArray(clone.data)) {
    clone.data = stripRefreshKeys(clone.data as Record<string, unknown>);
  }
  return clone;
}

export function extractRelaySessionTokens(
  upstreamResponse: Response,
  rawJson: unknown,
): {
  refreshToken: string | null;
  principalType: RelayPrincipalType | null;
  maxAgeSeconds: number | null;
} {
  const refreshToken = upstreamResponse.headers.get("x-scripe-relay-refresh-token")?.trim() || null;
  const headerPrincipal = upstreamResponse.headers.get("x-scripe-relay-principal-type")?.trim();
  const bodyObj =
    rawJson && typeof rawJson === "object" && !Array.isArray(rawJson)
      ? (rawJson as Record<string, unknown>)
      : null;
  const unwrapped =
    bodyObj?.data && typeof bodyObj.data === "object" && !Array.isArray(bodyObj.data)
      ? (bodyObj.data as Record<string, unknown>)
      : bodyObj;

  const declarations = [
    headerPrincipal,
    unwrapped?.principalType,
    unwrapped?.principal_type,
    unwrapped?.type,
  ].filter((value) => value !== undefined && value !== null);
  const candidateType = declarations[0];
  const principalType =
    isValidPrincipalType(candidateType) && declarations.every((value) => value === candidateType)
      ? candidateType
      : null;

  const rawMaxAge = upstreamResponse.headers.get("x-scripe-relay-refresh-maxage");
  const parsedMaxAge = rawMaxAge ? Number.parseInt(rawMaxAge, 10) : NaN;
  const maxAgeSeconds = Number.isFinite(parsedMaxAge) && parsedMaxAge > 0 ? parsedMaxAge : null;

  return { refreshToken, principalType, maxAgeSeconds };
}
