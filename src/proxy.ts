import { parseCookie } from "cookie";
import { STORAGE_KEYS } from "./core/config/storage-keys.ts";
import {
  getRouteAvailability,
  isRouteUnavailableInEnv,
  matchAppRoute,
} from "./core/config/app-route-manifest.ts";
import { applyPageSecurityHeaders, generateCspNonce } from "./core/config/security-headers.ts";
import { isSafeRedirectTarget } from "./core/common/redirect-safety.ts";

/**
 * Evaluate document requests before serving the SPA. The hint cookie prevents
 * a protected shell flash. API authentication and the client RouteGuard remain
 * authoritative even if this cookie is present. Keep the nonce off the wire
 * except in the CSP and matching HTML tags.
 */
export function proxy(request: Request, isDev = process.env.NODE_ENV !== "production") {
  const { pathname, search, protocol } = new URL(request.url);
  const nonce = generateCspNonce();
  const entry = matchAppRoute(pathname);
  const envName = isDev ? "development" : "production";
  const isMatchedUnavailable = Boolean(entry) && isRouteUnavailableInEnv(entry, envName);
  const isDevBlocked = Boolean(
    entry && (getRouteAvailability(entry) === "dev" || entry.devOnly) && !isDev,
  );
  const response = new Response(null, pageDecision());

  function pageDecision(): ResponseInit {
    if (!entry || isMatchedUnavailable) return { status: 404 };
    if (entry.binding === "public") return {};
    const cookies = parseCookie(request.headers.get("cookie") ?? "");
    if (Object.hasOwn(cookies, STORAGE_KEYS.scr_auth_state)) return {};

    const loginUrl = new URL("/login", request.url);
    const target = pathname + search;
    if (isSafeRedirectTarget(target)) loginUrl.searchParams.set("redirect", target);
    return { status: 307, headers: { location: loginUrl.href } };
  }

  applyPageSecurityHeaders(response, { nonce, pathname, isDev, isHttps: protocol === "https:" });
  // Keep prod-blocked dev tools as hard 0-byte 404s (`disabled: true`), while unknown and retired
  // paths keep `disabled: false` so server/plugin.ts serves the SPA recovery HTML with HTTP 404.
  return Object.assign(response, { nonce, disabled: isDevBlocked });
}
