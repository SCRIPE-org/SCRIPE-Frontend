import { createServer } from "node:http";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { middleware } from "./plugin";
import { STORAGE_KEYS } from "../src/core/config/storage-keys";

const serve = middleware({
  isDev: true,
  html: async () =>
    '<html lang="__SCRIPE_LANG__" dir="__SCRIPE_DIR__" data-shell="__SCRIPE_SHELL__" data-country="__SCRIPE_COUNTRY__"><script nonce="__SCRIPE_NONCE__"></script></html>',
});
const server = createServer((req, res) => {
  serve(req, res, (err) => res.writeHead(err ? 500 : 418).end());
});
let origin: string;

beforeAll(async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  origin = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
});
afterAll(async () => {
  server.close();
  await once(server, "close");
});

describe("local first-party HTTP bridge", () => {
  it("allows opaque Studio frames to load public modules without exposing APIs or maps", async () => {
    for (const path of ["/assets/index-abc.js", "/assets/index-abc.css", "/assets/chunk.mjs"]) {
      const res = await fetch(origin + path, { headers: { origin: "null" } });
      expect(res.headers.get("access-control-allow-origin")).toBe("*");
      expect(res.headers.has("access-control-allow-credentials")).toBe(false);
    }
    for (const path of ["/assets/index.js.map", "/api/auth/session/refresh", "/assets/data.json"]) {
      const res = await fetch(origin + path, { headers: { origin: "null" } });
      expect(res.headers.has("access-control-allow-origin")).toBe(false);
    }
  });
  it("preserves a protected navigation's query and distinguishes unknown pages", async () => {
    const res = await fetch(origin + "/overview?tab=a&sort=b", { redirect: "manual" });
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get("location")!).searchParams.get("redirect")).toBe(
      "/overview?tab=a&sort=b",
    );
    const missing = await fetch(origin + "/no-such-page-here");
    expect(missing.status).toBe(404);
    expect(await missing.text()).toContain("<html");
  });

  it("binds Arabic and shell preferences to the same HTML response as the CSP nonce", async () => {
    vi.stubEnv("SCRIPE_SHELL_KILL_SWITCH", "false");
    try {
      const res = await fetch(origin + "/login", {
        headers: {
          cookie: STORAGE_KEYS.LANGUAGE + "=ar; scr_shell_mode=adaptive",
          "cf-ipcountry": "eg",
        },
      });
      const nonce = res.headers.get("content-security-policy")?.match(/'nonce-([^']+)'/)?.[1];
      expect(nonce).toBeTruthy();
      expect(res.headers.get("cache-control")).toContain("no-store");
      const html = await res.text();
      expect(html).toContain('lang="ar" dir="rtl" data-shell="adaptive" data-country="EG"');
      expect(html).toContain('nonce="' + nonce + '"');
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it.each(["GET", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"])(
    "rejects %s on all five first-party paths before the general API proxy",
    async (method) => {
      for (const suffix of [
        "session/establish",
        "session/refresh",
        "session/logout",
        "sso/bind",
        "sso/consume-binding",
      ]) {
        const res = await fetch(origin + "/api/auth/" + suffix, { method });
        expect(res.status).toBe(405);
        expect(res.headers.get("allow")).toBe("POST");
        expect(res.headers.get("cache-control")).toContain("no-store");
        expect(res.headers.get("content-security-policy")).toContain("default-src 'none'");
        await res.body?.cancel();
      }
    },
  );

  it("preserves the general proxy for other API paths", async () => {
    expect((await fetch(origin + "/api/v1/auth/admin/login")).status).toBe(418);
  });

  it("enforces origin checks and sends multiple Set-Cookie values independently", async () => {
    vi.stubEnv("NODE_ENV", "development");
    try {
      const bind = origin + "/api/auth/sso/bind";
      const denied = await fetch(bind, {
        method: "POST",
        headers: { origin: "https://other.invalid" },
      });
      expect(denied.status).toBe(403);
      const headers = { origin, "sec-fetch-site": "same-origin" };
      const bound = await fetch(bind, { method: "POST", headers });
      expect(bound.status).toBe(200);
      const cookie = bound.headers.getSetCookie()[0].split(";")[0];
      const consumed = await fetch(origin + "/api/auth/sso/consume-binding", {
        method: "POST",
        headers: { ...headers, cookie },
        body: "{}",
      });
      expect(consumed.status).toBe(200);
      expect(consumed.headers.getSetCookie()).toHaveLength(2);
      expect(await consumed.json()).toMatchObject({ browserBindingNonce: cookie.split("=")[1] });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
