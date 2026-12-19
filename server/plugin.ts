import { portalLink } from "../src/core/routing/docs";
import { timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { isIP } from "node:net";
import { resolve } from "node:path";
import type { Connect, Plugin } from "vite";
import { POST as establish } from "../src/app/api/auth/session/establish/route";
import { POST as refresh } from "../src/app/api/auth/session/refresh/route";
import { POST as logout } from "../src/app/api/auth/session/logout/route";
import { POST as bind } from "../src/app/api/auth/sso/bind/route";
import { POST as consume } from "../src/app/api/auth/sso/consume-binding/route";
import { methodNotAllowedResponse, noStoreJson } from "../src/core/services/session-relay-hmac";
import { proxy } from "../src/proxy";
import { renderDocument } from "./document";
import { resourceHeaders } from "./headers";

const authHandlers = new Map([
  ["/api/auth/session/establish", establish],
  ["/api/auth/session/refresh", refresh],
  ["/api/auth/session/logout", logout],
  ["/api/auth/sso/bind", bind],
  ["/api/auth/sso/consume-binding", consume],
]);

function copyHeaders(headers: Headers, res: ServerResponse) {
  headers.forEach((value, name) => {
    if (name !== "set-cookie") res.setHeader(name, value);
  });
  const cookies = headers.getSetCookie();
  if (cookies.length) res.setHeader("Set-Cookie", cookies);
}

const proxyKeyPattern = /^[0-9a-f]{64}$/;

// The standalone host accepts a single authenticated proxy hop. Never infer a
// trust chain from Forwarded, X-Forwarded-For, X-Real-IP or CDN headers.
function relayClientIp(req: IncomingMessage, proxyKey?: Buffer): string | undefined {
  const peer = req.socket.remoteAddress;
  if (!peer) return undefined;
  if (!proxyKey) return peer;
  if (!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(peer)) return undefined;

  const keys = req.headersDistinct["x-scripe-proxy-secret"];
  const addresses = req.headersDistinct["x-scripe-client-ip"];
  if (keys?.length !== 1 || addresses?.length !== 1) return undefined;
  if (!proxyKeyPattern.test(keys[0]) || !timingSafeEqual(proxyKey, Buffer.from(keys[0], "hex"))) {
    return undefined;
  }
  const ip = addresses[0];
  return !ip.includes("%") && isIP(ip) ? ip : undefined;
}

function requestHeaders(req: IncomingMessage, clientIp?: string) {
  const headers = new Headers();
  for (const key of [
    "host",
    "origin",
    "sec-fetch-site",
    "cookie",
    "user-agent",
    "accept-language",
    "x-tenant-context",
    "authorization",
    "x-sudo-token",
    "content-type",
    "cf-ipcountry",
  ]) {
    const value = req.headers[key];
    if (typeof value === "string") headers.set(key, value);
  }
  if (clientIp) headers.set("x-real-ip", clientIp);
  return headers;
}

async function dispatch(req: IncomingMessage, url: URL, post: typeof establish, proxyKey?: Buffer) {
  const clientIp = relayClientIp(req, proxyKey);
  if (!clientIp) return noStoreJson({ error: "untrusted_proxy" }, 403);
  if (req.method !== "POST") return methodNotAllowedResponse();
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > 1024 * 1024) {
      req.resume();
      return noStoreJson({ error: "payload_too_large" }, 413);
    }
    chunks.push(chunk);
  }
  return post(
    new Request(url, {
      method: "POST",
      headers: requestHeaders(req, clientIp),
      body: Buffer.concat(chunks),
    }),
  );
}

interface Options {
  isDev: boolean;
  allowedHosts?: string[] | true;
  /** Exact Host => public origin mapping for the loopback production host. */
  originByHost?: ReadonlyMap<string, string>;
  /** Set by the standalone host only. Vite never opts into proxy authentication. */
  trustedProxySecret?: string;
  html: () => Promise<string>;
}

export function middleware({
  isDev,
  allowedHosts,
  originByHost,
  trustedProxySecret,
  html,
}: Options): Connect.NextHandleFunction {
  let proxyKey: Buffer | undefined;
  if (trustedProxySecret !== undefined) {
    if (
      isDev ||
      !originByHost?.size ||
      [...originByHost.values()].some((origin) => !origin.startsWith("https://"))
    ) {
      throw Error("Trusted proxy requires standalone HTTPS public origins");
    }
    if (
      !proxyKeyPattern.test(trustedProxySecret) ||
      trustedProxySecret === process.env.SCRIPE_SESSION_RELAY_HMAC_SECRET?.trim()
    ) {
      throw Error("SCRIPE_TRUSTED_PROXY_SECRET must be an independent 32-byte lowercase hex key");
    }
    proxyKey = Buffer.from(trustedProxySecret, "hex");
  }
  return async (req, res, next) => {
    try {
      // Runs before Vite's own host check. Restrict the first-party handlers to local
      // development or names explicitly configured by the operator.
      const host = req.headers.host ?? "";
      if (!/^[-a-z0-9.[\]:]+$/i.test(host) || !req.url?.startsWith("/")) {
        res.writeHead(400).end();
        return;
      }
      // In production TLS terminates at the edge. Derive the browser origin
      // from configuration, never from user-controlled forwarding headers.
      const origin = originByHost?.get(host.toLowerCase());
      if (originByHost && !origin) {
        res.writeHead(403).end();
        return;
      }
      const scheme = "encrypted" in req.socket && req.socket.encrypted ? "https" : "http";
      const url = new URL((origin ?? scheme + "://" + host) + req.url);
      const local =
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
        url.hostname.endsWith(".localhost");
      if (
        !origin &&
        !local &&
        !(Array.isArray(allowedHosts) && allowedHosts.includes(url.hostname))
      ) {
        res.writeHead(403).end();
        return;
      }

      const path = url.pathname;
      if (
        (req.method === "GET" || req.method === "HEAD") &&
        /^\/(docs|commercial)(?:\/|$)/.test(path)
      ) {
        const portal = portalLink(path);
        if (portal.origin === url.origin) throw Error("Docs portal must use a separate origin");
        portal.search = url.search;
        res.writeHead(307, { Location: portal.href, "Cache-Control": "no-store" });
        res.end();
        return;
      }
      const handler = authHandlers.get(path.replace(/\/$/, ""));
      if (handler) {
        copyHeaders(resourceHeaders(path, isDev), res);
        const result = await dispatch(req, url, handler, proxyKey);
        copyHeaders(result.headers, res);
        res.writeHead(result.status).end(Buffer.from(await result.arrayBuffer()));
        return;
      }

      const asset =
        /^\/(?:api|hubs|src|assets|node_modules|@[^/]*)(?:\/|$)/.test(path) ||
        (/\/[^/]+\.[^/]+$/.test(path) && path !== "/index.html");
      if (
        asset ||
        !["GET", "HEAD"].includes(req.method ?? "") ||
        req.headers.accept === "text/x-vite-ping"
      ) {
        copyHeaders(resourceHeaders(path, isDev), res);
        next();
        return;
      }

      if (path === "/index.html") url.pathname = "/";
      const request = new Request(url, { headers: requestHeaders(req) });
      const result = proxy(request, isDev);
      copyHeaders(result.headers, res);
      if (result.disabled || result.status === 307) {
        res.writeHead(result.status).end();
        return;
      }

      // Render the SPA even on unknown paths so the localized 404 can be displayed.
      const body =
        req.method === "HEAD" ? undefined : renderDocument(await html(), request, result.nonce);
      res.writeHead(result.status, { "Content-Type": "text/html; charset=utf-8" }).end(body);
    } catch (error) {
      next(error);
    }
  };
}

/** Local development and built-asset preview only. A static dist/ upload has no session relay. */
export default function scripeServer(): Plugin {
  return {
    name: "scripe-first-party-server",
    configureServer(server) {
      const index = resolve(server.config.root, "index.html");
      server.middlewares.use(
        middleware({
          isDev: true,
          allowedHosts: server.config.server.allowedHosts,
          html: async () => server.transformIndexHtml("/index.html", await readFile(index, "utf8")),
        }),
      );
    },
    configurePreviewServer(server) {
      const index = resolve(server.config.root, server.config.build.outDir, "index.html");
      server.middlewares.use(
        middleware({
          isDev: false,
          allowedHosts: server.config.preview.allowedHosts,
          html: () => readFile(index, "utf8"),
        }),
      );
    },
  };
}
