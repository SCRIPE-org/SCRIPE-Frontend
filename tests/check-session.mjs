import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { once } from "node:events";

import { createServer, request } from "node:http";

// A loopback test double exercises the built relay across real HTTP boundaries.
// No external identity service, developer session or persistent credentials.
const origin = "https://tenant.example.test";
const secret = randomBytes(48).toString("hex");
const trusted = process.argv.includes("--trusted");
const proxyKey = randomBytes(32).toString("hex");
const proxyHeaders = trusted
  ? { "x-scripe-client-ip": "192.0.2.20", "x-scripe-proxy-secret": proxyKey }
  : {};
const digest = (value) => createHash("sha256").update(value);
const calls = [];
const api = createServer(async (req, res) => {
  let body = "";
  for await (const chunk of req) body += chunk;
  const field = (key) => req.headers["x-scripe-session-relay-" + key];
  const signed = [
    req.method,
    req.url,
    digest(body).digest("hex"),
    field("nonce"),
    field("ts"),
    field("client-ip"),
  ].join("\n");
  const valid = field("sig") === createHmac("sha256", secret).update(signed).digest("hex");
  if (
    !valid ||
    req.headers.origin !== origin ||
    field("client-ip") !== (trusted ? "192.0.2.20" : "127.0.0.1") ||
    req.headers["x-scripe-proxy-secret"] ||
    req.headers["x-scripe-client-ip"]
  )
    return res.writeHead(403).end();
  calls.push({ path: req.url, data: JSON.parse(body) });
  res.setHeader("Content-Type", "application/json");
  if (req.url.endsWith("/logout")) return res.end('{"success":true}');
  res.setHeader("X-Scripe-Relay-Refresh-Token", "rotation-" + calls.length);
  res.setHeader("X-Scripe-Relay-Principal-Type", "user");
  res.end(JSON.stringify({ data: { accessToken: "synthetic", refreshToken: "private" } }));
});
const listen = async (server) => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server.address().port;
};
const reserved = createServer();
const port = await listen(reserved);
const apiPort = await listen(api);
await new Promise((resolve) => reserved.close(resolve));
const host = spawn(process.execPath, ["build-server/host.mjs"], {
  env: {
    PORT: String(port),
    NODE_ENV: "production",
    VITE_API_URL: "https://api.example.test/api",
    VITE_IDENTITY_API_URL: "https://identity.example.test/api",
    SCRIPE_PUBLIC_ORIGINS: origin,
    ...(trusted ? { SCRIPE_TRUSTED_PROXY_SECRET: proxyKey } : {}),
    SCRIPE_API_INTERNAL_URL: "http://127.0.0.1:" + apiPort,
    SCRIPE_SESSION_RELAY_HMAC_SECRET: secret,
  },
  windowsHide: true,
  stdio: ["ignore", "pipe", "inherit"],
  timeout: 60000,
});
function post(path, data = {}, cookie = "", sender = origin, edge = proxyHeaders) {
  return new Promise((resolve, reject) => {
    const req = request(
      {
        hostname: "127.0.0.1",
        port,
        method: "POST",
        path: "/api/auth/" + path,
        timeout: 10000,
        headers: {
          host: new URL(origin).host,
          origin: sender,
          "sec-fetch-site": "same-origin",
          "content-type": "application/json",
          cookie,
          "x-forwarded-for": "192.0.2.99",
          ...edge,
        },
      },
      (res) => {
        let raw = "";
        res.on("data", (chunk) => (raw += chunk));
        res.on("end", () =>
          resolve({
            status: res.statusCode,
            raw,
            cache: res.headers["cache-control"],
            cookies: res.headers["set-cookie"] ?? [],
          }),
        );
      },
    );
    req.on("timeout", () => req.destroy(new Error("Relay timeout")));
    req.on("error", reject);
    req.end(JSON.stringify(data));
  });
}
function readCookie(result, prefix = "__Host-") {
  assert.equal(result.status, 200);
  assert.match(result.cache, /no-store/);
  assert.doesNotMatch(result.raw, /refreshToken|rotation-|private/i);
  const cookie = result.cookies.find((value) => value.startsWith(prefix));
  assert.ok(cookie, "Expected protected cookie");
  for (const flag of ["HttpOnly", "Secure", "Path=/", "SameSite="])
    assert.ok(cookie.includes(flag), flag);
  return cookie.split(";")[0];
}
try {
  await Promise.race([
    once(host.stdout, "data"),
    once(host, "exit").then(() => {
      throw Error("Host failed to start");
    }),
  ]);
  // The standalone host runs without Vite's config loader. Its CSP must use
  // the public VITE_* settings even when no legacy variables are present.
  const page = await new Promise((resolve, reject) => {
    const req = request(
      {
        hostname: "127.0.0.1",
        port,
        method: "HEAD",
        path: "/login",
        headers: { host: new URL(origin).host },
        timeout: 10000,
      },
      (res) => {
        res.resume();
        resolve(res);
      },
    );
    req.on("timeout", () => req.destroy(new Error("Login page timeout")));
    req.on("error", reject);
    req.end();
  });
  assert.equal(page.statusCode, 200);
  const policy = page.headers["content-security-policy"];
  const connections = policy?.match(/(?:^|;\s*)connect-src ([^;]+)/)?.[1].split(/\s+/);
  for (const service of ["api", "identity"]) {
    for (const protocol of ["https", "wss"]) {
      const expected = protocol + "://" + service + ".example.test";
      assert.ok(connections?.includes(expected), "Missing connect-src origin " + expected);
    }
  }
  assert.doesNotMatch(policy, /127\.0\.0\.1|localhost/);
  if (trusted) {
    assert.equal((await post("session/refresh", {}, "", origin, {})).status, 403);
    assert.equal(
      (
        await post("session/refresh", {}, "", origin, {
          ...proxyHeaders,
          "x-scripe-proxy-secret": "0".repeat(64),
        })
      ).status,
      403,
    );
  }
  assert.equal(
    (await post("session/refresh", {}, "", "https://different.example.test")).status,
    403,
  );
  assert.equal((await post("session/refresh")).status, 401);
  assert.equal(calls.length, 0);
  const login = await post("session/establish", { mode: "admin-login", refreshToken: "ignored" });
  const first = readCookie(login, "__Host-scripe_refresh_v2=user");
  assert.equal(calls[0].data.refreshToken, undefined);
  const second = readCookie(
    await post("session/refresh", {}, first),
    "__Host-scripe_refresh_v2=user",
  );
  assert.notEqual(second, first);
  assert.equal(calls[1].data.refreshToken, "rotation-1");
  const logout = await post("session/logout", {}, second);
  assert.equal(logout.status, 200);
  assert.ok(
    logout.cookies.some(
      (c) => c.startsWith("__Host-scripe_refresh_v2=") && /Max-Age=0/i.test(c),
    ),
  );
  assert.ok(
    logout.cookies.some(
      (c) => c.startsWith("__Host-scripe_refresh_token=") && /Max-Age=0/i.test(c),
    ),
  );
  assert.equal(calls[2].data.refreshToken, "rotation-2");
  assert.deepEqual(
    calls.map((c) => c.path),
    ["login", "refresh", "logout"].map((p) => "/api/v1/auth/user/" + p),
  );
  const bind = await post("sso/bind");
  const consumed = await post("sso/consume-binding", {}, readCookie(bind));
  assert.equal(consumed.status, 200);
  assert.equal(
    digest(JSON.parse(consumed.raw).browserBindingNonce).digest("base64url"),
    JSON.parse(bind.raw).browserBindingHash,
  );
  assert.ok(consumed.cookies.some((c) => /Max-Age=0/i.test(c)));
  const result = {
    upstream: "synthetic loopback",
    trusted,
    signedRequests: calls.length,
    rotation: true,
    logout: true,
    ssoBinding: true,
    originRejection: true,
    missingSession: true,
  };
  console.log(result);
} finally {
  host.kill();
  api.close();
  api.closeAllConnections();
}
