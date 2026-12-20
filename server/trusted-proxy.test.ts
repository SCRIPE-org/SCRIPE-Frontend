import { createHash, createHmac, randomBytes } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { middleware } from "./plugin";

const origin = "https://tenant.example.test";
const proxySecret = randomBytes(32).toString("hex");
const hmacSecret = randomBytes(32).toString("hex");
const standalone = {
  isDev: false,
  html: async () => "",
  originByHost: new Map([[new URL(origin).host, origin]]),
};
const trusted = { ...standalone, trustedProxySecret: proxySecret };
const ipHeader = "x-scripe-client-ip";
const secretHeader = "x-scripe-proxy-secret";
const valid = { [ipHeader]: ["203.0.113.14"], [secretHeader]: [proxySecret] };
const upstream = vi.fn(async (_url: string, _init: RequestInit) =>
  Response.json({ success: true }, { headers: { "X-Scripe-Relay-Principal-Type": "admin" } }),
);

// Simulate parsed Node headers without opening a listener or making an API call.
async function relay(
  options: Parameters<typeof middleware>[0],
  injected: Record<string, string[]>,
  peer = "127.0.0.1",
  path = "/api/auth/session/refresh",
) {
  const headers = {
    host: new URL(origin).host,
    origin,
    "sec-fetch-site": "same-origin",
    cookie: "__Host-scripe_refresh_token=admin%7Ctest",
    "x-forwarded-for": "198.51.100.7",
    "x-real-ip": "198.51.100.8",
    "x-vercel-forwarded-for": "198.51.100.9",
    "cf-connecting-ip": "198.51.100.10",
    ...Object.fromEntries(
      Object.entries(injected).map(([name, values]) => [name, values.join(", ")]),
    ),
  };
  const request = Object.assign(Readable.from([Buffer.from("{}")]), {
    method: "POST",
    url: path,
    socket: { remoteAddress: peer, encrypted: !options.originByHost },
    headers,
    headersDistinct: injected,
  });
  let status = 0;
  const response = {
    setHeader: vi.fn(),
    writeHead(code: number) {
      status = code;
      return this;
    },
    end: vi.fn(),
  };
  await middleware(options)(
    request as unknown as IncomingMessage,
    response as unknown as ServerResponse,
    (error) => {
      throw error ?? Error("Relay was not handled");
    },
  );
  return status;
}

beforeEach(() => {
  vi.stubEnv("SCRIPE_SESSION_RELAY_HMAC_SECRET", hmacSecret);
  vi.stubEnv("SCRIPE_TRUSTED_PROXY_SECRET", proxySecret);
  vi.stubEnv("SCRIPE_TRUST_CF_CONNECTING_IP", "true");
  vi.stubEnv("SCRIPE_API_INTERNAL_URL", "https://backend.example.test");
  vi.stubGlobal("fetch", upstream);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  upstream.mockClear();
});

describe("first-party relay client address", () => {
  it.each(["203.0.113.7", "2001:db8::10"])("signs the verified address %s only", async (ip) => {
    expect(await relay(trusted, { ...valid, [ipHeader]: [ip] })).toBe(200);
    expect(upstream).toHaveBeenCalledTimes(1);
    const [url, init] = upstream.mock.calls[0];
    const sent = new Headers(init.headers);
    expect(sent.get("X-Forwarded-For")).toBe(ip);
    expect(sent.get("X-Scripe-Session-Relay-Client-Ip")).toBe(ip);
    expect(sent.has(secretHeader)).toBe(false);
    expect(sent.has(ipHeader)).toBe(false);
    const canonical = [
      init.method,
      new URL(url).pathname,
      createHash("sha256").update(String(init.body)).digest("hex"),
      sent.get("X-Scripe-Session-Relay-Nonce"),
      sent.get("X-Scripe-Session-Relay-Ts"),
      ip,
    ].join("\n");
    expect(sent.get("X-Scripe-Session-Relay-Sig")).toBe(
      createHmac("sha256", hmacSecret).update(canonical).digest("hex"),
    );
  });

  it("uses the socket in standalone default, dev and preview despite unsolicited headers and env", async () => {
    for (const options of [
      standalone,
      ...[true, false].map((isDev) => ({
        isDev,
        allowedHosts: [new URL(origin).host],
        html: standalone.html,
      })),
    ]) {
      expect(await relay(options, valid, "192.0.2.1")).toBe(200);
      const sent = new Headers(upstream.mock.calls.at(-1)![1].headers);
      expect(sent.get("X-Scripe-Session-Relay-Client-Ip")).toBe("192.0.2.1");
      expect(sent.has(secretHeader)).toBe(false);
    }
  });

  it("rejects a non-loopback peer even with the correct credential", async () => {
    expect(await relay(trusted, valid, "192.0.2.1")).toBe(403);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("requires the authenticated headers on all five routes", async () => {
    for (const path of [
      "session/establish",
      "session/refresh",
      "session/logout",
      "sso/bind",
      "sso/consume-binding",
    ]) {
      expect(await relay(trusted, {}, "127.0.0.1", "/api/auth/" + path)).toBe(403);
    }
    expect(upstream).not.toHaveBeenCalled();
  });

  it("rejects wrong or duplicated credentials, missing addresses and ambiguous IPs", async () => {
    const invalid: Record<string, string[]>[] = [
      { [ipHeader]: valid[ipHeader] },
      { [secretHeader]: [proxySecret] },
      { ...valid, [secretHeader]: [randomBytes(32).toString("hex")] },
      { ...valid, [secretHeader]: ["invalid"] },
      { ...valid, [secretHeader]: [proxySecret, proxySecret] },
      { ...valid, [ipHeader]: ["203.0.113.1", "203.0.113.2"] },
      ...["", "bad", "999.0.0.1", "fe80::1%eth0", "203.0.113.2:80", "203.0.113.1, 203.0.113.2"].map(
        (ip) => ({ ...valid, [ipHeader]: [ip] }),
      ),
    ];
    for (const headers of invalid) {
      expect(await relay(trusted, headers)).toBe(403);
    }
    expect(upstream).not.toHaveBeenCalled();
  });

  it("fails startup for malformed or reused secrets and non-standalone configurations", () => {
    for (const trustedProxySecret of ["", "bad", hmacSecret]) {
      expect(() => middleware({ ...standalone, trustedProxySecret })).toThrow(
        /SCRIPE_TRUSTED_PROXY_SECRET/,
      );
    }
    expect(() => middleware({ ...trusted, isDev: true })).toThrow(/HTTPS/);
    expect(() => middleware({ ...trusted, originByHost: undefined })).toThrow(/HTTPS/);
    expect(() =>
      middleware({ ...trusted, originByHost: new Map([["localhost", "http://localhost"]]) }),
    ).toThrow(/HTTPS/);
  });
});
