import {
  buildCommonSecurityHeaders,
  buildStaticResourceCsp,
} from "../src/core/config/security-headers.ts";

/** Baseline rules for Vite static responses and API routes. Pages use the nonce policy in proxy.ts. */
export function resourceHeaders(pathname: string, isDev: boolean): Headers {
  const headers = new Headers();
  for (const { key, value } of buildCommonSecurityHeaders({ isDev })) {
    headers.set(key, value);
  }
  if (pathname === "/offline.html") {
    headers.set("Content-Security-Policy", buildStaticResourceCsp("offline"));
    headers.set("Cache-Control", "no-cache");
  } else if (pathname.startsWith("/api/")) {
    headers.set("Content-Security-Policy", buildStaticResourceCsp("api"));
    headers.set("Cross-Origin-Resource-Policy", "same-origin");
  } else if (/^\/(fonts|brand)\//.test(pathname)) {
    headers.set("Cross-Origin-Resource-Policy", "cross-origin");
    headers.set("Access-Control-Allow-Origin", "*");
  } else if (pathname.startsWith("/assets/")) {
    headers.set("Cross-Origin-Resource-Policy", "cross-origin");
  }
  return headers;
}
