import { responseCookie } from "./response-cookie.test-helper";
import { createHash, createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { establishSession } from "./establish";
import { refreshSession } from "./refresh";
import { logoutSession } from "./logout";
import {
  LEGACY_RELAY_COOKIE_DEV_HTTP,
  LEGACY_RELAY_COOKIE_PROD,
  RELAY_COOKIE_DEV_HTTP,
  RELAY_COOKIE_PROD,
} from "@core/services/session-relay-hmac";
import { SSO_BINDING_COOKIE_PROD } from "@core/services/session-relay-sso-binding";

function makeBearerJwt(principalType: unknown): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify(
      principalType === undefined ? { sub: "u-1" } : { sub: "u-1", principal_type: principalType },
    ),
  ).toString("base64url");
  return `${header}.${payload}.sig`;
}

const TEST_RELAY_SECRET = "test-relay-hmac-secret-at-least-32-characters-long-1234";

function buildJsonPostRequest(
  url: string,
  body: Record<string, unknown>,
  headers: Record<string, string> = {},
): Request {
  return new Request(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe("Custom-domain 3-route session micro-relay (/api/auth/session/*)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.stubEnv("SCRIPE_SESSION_RELAY_HMAC_SECRET", TEST_RELAY_SECRET);
    vi.stubEnv("VITE_API_URL", "https://api.scripe.org/api");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("rejects cross-site Fetch Metadata and mismatched Origin headers (SEC-RELAY-01)", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const crossSiteReq = buildJsonPostRequest(
      "https://portal.club.com/api/auth/session/establish",
      { code: "c1", state: "s1" },
      {
        host: "portal.club.com",
        origin: "https://portal.club.com",
        "sec-fetch-site": "cross-site",
      },
    );
    const crossSiteRes = await establishSession(crossSiteReq);
    expect(crossSiteRes.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();

    const badOriginReq = buildJsonPostRequest(
      "https://portal.club.com/api/auth/session/refresh",
      {},
      {
        host: "portal.club.com",
        origin: "https://evil.com",
        "sec-fetch-site": "same-origin",
      },
    );
    const badOriginRes = await refreshSession(badOriginReq);
    expect(badOriginRes.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();

    const missingOriginReq = buildJsonPostRequest(
      "https://portal.club.com/api/auth/session/logout",
      {},
      { host: "portal.club.com" },
    );
    const missingOriginRes = await logoutSession(missingOriginReq);
    expect(missingOriginRes.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("fails closed in production when SCRIPE_SESSION_RELAY_HMAC_SECRET is missing or weak", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SCRIPE_SESSION_RELAY_HMAC_SECRET", "");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const req = buildJsonPostRequest(
      "https://portal.club.com/api/auth/session/establish",
      { code: "c1", state: "s1" },
      {
        "x-forwarded-host": "portal.club.com",
        "x-forwarded-proto": "https",
        origin: "https://portal.club.com",
      },
    );
    const res = await establishSession(req);
    expect(res.status).toBe(503);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("signs S2S /establish request with HMAC-SHA256, sets __Host-scripe_refresh_v2 for operational user/customer account, and strips refreshToken JSON", async () => {
    vi.stubEnv("NODE_ENV", "production");
    let capturedUrl = "";
    let capturedHeaders: Record<string, string> = {};
    let capturedBody = "";

    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      capturedUrl = String(url);
      capturedHeaders = (init?.headers ?? {}) as Record<string, string>;
      capturedBody = String(init?.body ?? "");
      return new Response(
        JSON.stringify({
          type: "user",
          accessToken: "jwt-access-1",
          refreshToken: "should-be-stripped-if-present",
          staySignedIn: true,
          expiresAt: "2026-12-01T00:00:00Z",
          mustChangePassword: false,
        }),
        {
          status: 200,
          headers: {
            "content-type": "application/json",
            "x-scripe-relay-refresh-token": "srv-refresh-tok-user",
            "x-scripe-relay-principal-type": "user",
            "x-scripe-relay-refresh-maxage": "3600",
          },
        },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const req = buildJsonPostRequest(
      "https://portal.club.com/api/auth/session/establish",
      { code: "handoff-code-1", state: "handoff-state-1" },
      {
        "x-forwarded-host": "portal.club.com",
        "x-forwarded-proto": "https",
        origin: "https://portal.club.com",
        "sec-fetch-site": "same-origin",
        "x-forwarded-for": "203.0.113.42, 10.0.0.1",
      },
    );

    const res = await establishSession(req);
    expect(res.status).toBe(200);
    expect(capturedUrl).toBe("https://api.scripe.org/api/v1/auth/sso/handoff");

    // Verify canonical HMAC signature matches server verifier contract
    const ts = capturedHeaders["X-Scripe-Session-Relay-Ts"];
    const nonce = capturedHeaders["X-Scripe-Session-Relay-Nonce"];
    const clientIp = capturedHeaders["X-Scripe-Session-Relay-Client-Ip"];
    const sig = capturedHeaders["X-Scripe-Session-Relay-Sig"];
    expect(clientIp).toBe("203.0.113.42");
    expect(capturedHeaders["X-Forwarded-For"]).toBe("203.0.113.42");
    expect(capturedHeaders.Origin).toBe("https://portal.club.com");
    const bodyHash = createHash("sha256").update(capturedBody, "utf8").digest("hex");
    const canonical = `POST\n/api/v1/auth/sso/handoff\n${bodyHash}\n${nonce}\n${ts}\n${clientIp}`;
    const expectedSig = createHmac("sha256", TEST_RELAY_SECRET)
      .update(canonical, "utf8")
      .digest("hex");
    expect(sig).toBe(expectedSig);

    // Refresh secret stripped from browser JSON
    const json = (await res.json()) as Record<string, unknown>;
    expect(json.accessToken).toBe("jwt-access-1");
    expect(json.refreshToken).toBeUndefined();
    expect(json.staySignedIn).toBeUndefined();

    // First-party __Host- v2 cookie set cleanly with no Domain
    const cookie = responseCookie(res, RELAY_COOKIE_PROD);
    expect(cookie?.value).toBe("user|srv-refresh-tok-user");
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.secure).toBe(true);
    expect(cookie?.sameSite).toBe("lax");
    expect(cookie?.path).toBe("/");
    expect(cookie?.maxAge).toBe(3600);
    const setCookieHeader = res.headers.get("set-cookie") ?? "";
    expect(setCookieHeader).not.toMatch(/Domain=/i);
  });

  it.each([
    [LEGACY_RELAY_COOKIE_PROD, "user", "user", 401],
    [LEGACY_RELAY_COOKIE_PROD, "unsupported_principal", "user", 401],
    [RELAY_COOKIE_PROD, "unsupported_principal", "user", 401],
    [RELAY_COOKIE_PROD, "customer_account", "user", 502],
    [RELAY_COOKIE_PROD, "customer_account", "unsupported_principal", 502],
    [RELAY_COOKIE_PROD, "user", "customer_account", 502],
    [RELAY_COOKIE_PROD, "user", "unsupported_principal", 502],
    [RELAY_COOKIE_PROD, "customer_account", "", 502],
    [RELAY_COOKIE_PROD, "user", "", 502],
  ] as const)(
    "rejects legacy or inconsistent refresh cookie %s=%s → %s",
    async (cookieName, cookieType, nextType, expected) => {
      vi.stubEnv("NODE_ENV", "production");
      const upstream = vi.fn(
        async () =>
          new Response(JSON.stringify({ accessToken: "rejected", user: true }), {
            headers: {
              "x-scripe-relay-refresh-token": "rotated",
              ...(nextType ? { "x-scripe-relay-principal-type": nextType } : {}),
            },
          }),
      );
      vi.stubGlobal("fetch", upstream);
      const response = await refreshSession(
        new Request("https://portal.club.com/api/auth/session/refresh", {
          method: "POST",
          headers: {
            "x-forwarded-host": "portal.club.com",
            "x-forwarded-proto": "https",
            origin: "https://portal.club.com",
            cookie: `${cookieName}=${cookieType}|test-token`,
          },
        }),
      );
      expect(response.status).toBe(expected);
      expect(upstream).toHaveBeenCalledTimes(expected === 401 ? 0 : 1);
      expect(responseCookie(response, RELAY_COOKIE_PROD)?.maxAge).toBe(0);
      expect(responseCookie(response, LEGACY_RELAY_COOKIE_PROD)?.maxAge).toBe(0);
      expect(await response.text()).not.toContain("rejected");
    },
  );

  it.each([
    {
      label: "missing header and body principal",
      mode: "sso-handoff",
      body: { accessToken: "jwt-bad" },
      headerType: "",
      withNonce: true,
    },
    {
      label: "unsupported principal discriminator",
      mode: "sso-handoff",
      body: { accessToken: "jwt-bad", type: "unsupported_principal" },
      headerType: "unsupported_principal",
      withNonce: true,
    },
    {
      label: "case-mismatch User discriminator",
      mode: "sso-handoff",
      body: { accessToken: "jwt-bad", type: "User" },
      headerType: "User",
      withNonce: true,
    },
    {
      label: "body vs header conflict",
      mode: "sso-handoff",
      body: { accessToken: "jwt-bad", type: "customer_account" },
      headerType: "user",
      withNonce: true,
    },
    {
      label: "defaultPrincipalType mismatch on user-login",
      mode: "user-login",
      body: { accessToken: "jwt-bad", type: "customer_account" },
      headerType: "customer_account",
      withNonce: false,
    },
    {
      label: "defaultPrincipalType mismatch on customer-account-2fa",
      mode: "customer-account-2fa",
      body: { accessToken: "jwt-bad", type: "user" },
      headerType: "user",
      withNonce: false,
    },
  ])(
    "fails closed 502 on /establish when upstream returns $label",
    async ({ mode, body, headerType, withNonce }) => {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubGlobal(
        "fetch",
        vi.fn(
          async () =>
            new Response(JSON.stringify(body), {
              status: 200,
              headers: {
                "content-type": "application/json",
                "x-scripe-relay-refresh-token": "untrusted-rtok",
                ...(headerType ? { "x-scripe-relay-principal-type": headerType } : {}),
              },
            }),
        ),
      );

      const nonceVal = "B".repeat(43);
      const reqPayload =
        mode === "sso-handoff" ? { code: "c-bad", state: "s-bad" } : { mode, code: "123456" };
      const res = await establishSession(
        buildJsonPostRequest("https://portal.club.com/api/auth/session/establish", reqPayload, {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          ...(withNonce ? { cookie: `${SSO_BINDING_COOKIE_PROD}=${nonceVal}` } : {}),
        }),
      );
      expect(res.status).toBe(502);
      expect(await res.json()).toEqual({ error: "invalid_principal_type" });
      expect(responseCookie(res, RELAY_COOKIE_PROD)).toBeUndefined();
      if (withNonce) {
        expect(responseCookie(res, SSO_BINDING_COOKIE_PROD)?.maxAge).toBe(0);
      }
    },
  );

  it("dispatches /refresh for customer account and operational user principals accurately, rotates cookie, and clears on 401", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const calls: Array<{ url: string; body: string }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
        calls.push({ url: String(url), body: String(init?.body ?? "") });
        if (calls.length === 1) {
          return new Response(JSON.stringify({ accessToken: "new-user-jwt" }), {
            status: 200,
            headers: {
              "x-scripe-relay-refresh-token": "rotated-user-refresh",
              "x-scripe-relay-principal-type": "customer_account",
            },
          });
        }
        return new Response(JSON.stringify({ error: "invalid_refresh" }), { status: 401 });
      }),
    );

    const userReq = new Request("https://portal.club.com/api/auth/session/refresh", {
      method: "POST",
      headers: {
        "x-forwarded-host": "portal.club.com",
        "x-forwarded-proto": "https",
        origin: "https://portal.club.com",
        cookie: `${RELAY_COOKIE_PROD}=customer_account|initial-user-refresh`,
      },
    });
    const userRes = await refreshSession(userReq);
    expect(userRes.status).toBe(200);
    expect(calls[0].url).toBe("https://api.scripe.org/api/v1/auth/customer-account/refresh");
    expect(JSON.parse(calls[0].body)).toEqual({ refreshToken: "initial-user-refresh" });
    expect(responseCookie(userRes, RELAY_COOKIE_PROD)?.value).toBe(
      "customer_account|rotated-user-refresh",
    );

    // 401 expires __Host-scripe_refresh_v2 and legacy v1 cookie
    const expiredReq = new Request("https://portal.club.com/api/auth/session/refresh", {
      method: "POST",
      headers: {
        "x-forwarded-host": "portal.club.com",
        "x-forwarded-proto": "https",
        origin: "https://portal.club.com",
        cookie: `${RELAY_COOKIE_PROD}=user|revoked-tok`,
      },
    });
    const expiredRes = await refreshSession(expiredReq);
    expect(expiredRes.status).toBe(401);
    expect(calls[1].url).toBe("https://api.scripe.org/api/v1/auth/user/refresh");
    expect(responseCookie(expiredRes, RELAY_COOKIE_PROD)?.maxAge).toBe(0);
    expect(responseCookie(expiredRes, LEGACY_RELAY_COOKIE_PROD)?.maxAge).toBe(0);
  });

  it.each([
    {
      mode: "change-password",
      status: 401,
      errorCode: "PASSWORD_CHANGED_SIGN_IN_REQUIRED",
      clears: true,
    },
    {
      mode: "force-change-password",
      status: 401,
      errorCode: "PASSWORD_CHANGED_SIGN_IN_REQUIRED",
      clears: true,
    },
    { mode: "change-password", status: 401, errorCode: "INVALID_CURRENT_PASSWORD", clears: false },
    {
      mode: "force-change-password",
      status: 502,
      errorCode: "PASSWORD_CHANGED_SIGN_IN_REQUIRED",
      clears: false,
    },
    {
      mode: "user-login",
      status: 401,
      errorCode: "PASSWORD_CHANGED_SIGN_IN_REQUIRED",
      clears: false,
    },
  ])(
    "handles $mode cookie expiry for $status $errorCode",
    async ({ mode, status, errorCode, clears }) => {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => Response.json({ errorCode }, { status })),
      );

      const response = await establishSession(
        buildJsonPostRequest(
          "https://portal.club.com/api/auth/session/establish",
          { mode, userId: "fixture-user", currentPassword: "old", newPassword: "new" },
          {
            host: "portal.club.com",
            origin: "https://portal.club.com",
            authorization: "Bearer fixture-access",
            cookie: `${RELAY_COOKIE_PROD}=user|fixture-refresh`,
          },
        ),
      );

      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ errorCode });
      if (clears) {
        expect(responseCookie(response, RELAY_COOKIE_PROD)).toMatchObject({ value: "", maxAge: 0 });
        expect(responseCookie(response, LEGACY_RELAY_COOKIE_PROD)).toMatchObject({
          value: "",
          maxAge: 0,
        });
      } else {
        expect(response.headers.has("set-cookie")).toBe(false);
      }
    },
  );

  it("rotates only a customer cookie on the customer forced password route", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const dispatch = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json(
        { accessToken: "rotated" },
        {
          headers: {
            "x-scripe-relay-refresh-token": "next",
            "x-scripe-relay-principal-type": "customer_account",
          },
        },
      ),
    );
    vi.stubGlobal("fetch", dispatch);
    const call = (family: string) =>
      establishSession(
        buildJsonPostRequest(
          "https://portal.club.com/api/auth/session/establish",
          { mode: "customer-account-force-change-password", newPassword: "updated" },
          {
            host: "portal.club.com",
            origin: "https://portal.club.com",
            authorization: "Bearer fixture-access",
            cookie: RELAY_COOKIE_PROD + "=" + family + "|previous",
          },
        ),
      );
    expect((await call("user")).status).toBe(401);
    expect(dispatch).not.toHaveBeenCalled();
    const res = await call("customer_account");
    expect(res.status).toBe(200);
    expect(String(dispatch.mock.calls[0][0])).toBe(
      "https://api.scripe.org/api/v1/auth/customer-account/force-change-password",
    );
    expect(JSON.parse(String(dispatch.mock.calls[0][1].body))).toEqual({
      newPassword: "updated",
      refreshToken: "previous",
    });
    expect(new Headers(dispatch.mock.calls[0][1].headers).get("authorization")).toBe(
      "Bearer fixture-access",
    );
    expect(responseCookie(res, RELAY_COOKIE_PROD)?.value).toBe("customer_account|next");
    dispatch.mockResolvedValueOnce(
      Response.json({ errorCode: "PASSWORD_CHANGED_SIGN_IN_REQUIRED" }, { status: 401 }),
    );
    expect(responseCookie(await call("customer_account"), RELAY_COOKIE_PROD)?.maxAge).toBe(0);
  });

  it.each(["user", "customer_account"])(
    "expires the %s relay cookie when refresh requires a new sign-in",
    async (principalType) => {
      vi.stubEnv("NODE_ENV", "production");
      const errorCode = "SESSION_ROTATED_SIGN_IN_REQUIRED";
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => Response.json({ errorCode }, { status: 401 })),
      );

      const response = await refreshSession(
        buildJsonPostRequest(
          "https://portal.club.com/api/auth/session/refresh",
          {},
          {
            host: "portal.club.com",
            origin: "https://portal.club.com",
            cookie: `${RELAY_COOKIE_PROD}=${principalType}|fixture-refresh`,
          },
        ),
      );

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ errorCode });
      expect(responseCookie(response, RELAY_COOKIE_PROD)).toMatchObject({ value: "", maxAge: 0 });
    },
  );

  it("retains the relay cookie when refresh encounters a temporary failure", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const errorCode = "SERVICE_UNAVAILABLE";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ errorCode }, { status: 503 })),
    );

    const response = await refreshSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/refresh",
        {},
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          cookie: `${RELAY_COOKIE_PROD}=user|fixture-refresh`,
        },
      ),
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ errorCode });
    expect(response.headers.has("set-cookie")).toBe(false);
  });

  it("forwards logoutScope on /logout and allows dev HTTP v2 cookie fallback ONLY outside production", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const calls: Array<{ url: string; body: string }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
        calls.push({ url: String(url), body: String(init?.body ?? "") });
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }),
    );

    const devReq = new Request("http://portal.club.test/api/auth/session/logout", {
      method: "POST",
      headers: {
        host: "portal.club.test",
        origin: "http://portal.club.test",
        cookie: `${RELAY_COOKIE_DEV_HTTP}=user|dev-rtok`,
      },
      body: JSON.stringify({ logoutScope: "central" }),
    });
    const devRes = await logoutSession(devReq);
    expect(devRes.status).toBe(200);
    expect(calls[0].url).toBe("https://api.scripe.org/api/v1/auth/user/logout");
    expect(JSON.parse(calls[0].body)).toEqual({
      refreshToken: "dev-rtok",
      logoutScope: "central",
    });
    expect(responseCookie(devRes, RELAY_COOKIE_DEV_HTTP)?.maxAge).toBe(0);
    expect(responseCookie(devRes, LEGACY_RELAY_COOKIE_DEV_HTTP)?.maxAge).toBe(0);

    // Outside prod HTTP, legacy v1 dev cookie MUST be ignored -> /refresh returns 401 and expires both
    const legacyDevRes = await refreshSession(
      new Request("http://portal.club.test/api/auth/session/refresh", {
        method: "POST",
        headers: {
          host: "portal.club.test",
          origin: "http://portal.club.test",
          cookie: `${LEGACY_RELAY_COOKIE_DEV_HTTP}=user|legacy-dev-rtok`,
        },
      }),
    );
    expect(legacyDevRes.status).toBe(401);
    expect(responseCookie(legacyDevRes, RELAY_COOKIE_DEV_HTTP)?.maxAge).toBe(0);
    expect(responseCookie(legacyDevRes, LEGACY_RELAY_COOKIE_DEV_HTTP)?.maxAge).toBe(0);

    // Outside HTTP dev (Production), dev cookie MUST be ignored -> /refresh returns 401
    vi.stubEnv("NODE_ENV", "production");
    const prodWithDevCookie = new Request("https://portal.club.com/api/auth/session/refresh", {
      method: "POST",
      headers: {
        "x-forwarded-host": "portal.club.com",
        "x-forwarded-proto": "https",
        origin: "https://portal.club.com",
        cookie: `${RELAY_COOKIE_DEV_HTTP}=user|dev-rtok`,
      },
    });
    const rejectedRes = await refreshSession(prodWithDevCookie);
    expect(rejectedRes.status).toBe(401);
  });

  it("routes Bearer-only /logout by validated principal_type and fails closed on legacy/conflicting hints", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const calls: Array<{ url: string; auth: string }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
        const hdrs = (init?.headers ?? {}) as Record<string, string>;
        calls.push({ url: String(url), auth: hdrs.Authorization ?? "" });
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }),
    );

    const customerJwt = makeBearerJwt("customer_account");
    const userJwt = makeBearerJwt("user");
    const unsupportedJwt = makeBearerJwt("unsupported_principal");

    const custRes = await logoutSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/logout",
        { logoutScope: "app" },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          authorization: `Bearer ${customerJwt}`,
        },
      ),
    );
    expect(custRes.status).toBe(200);
    expect(calls[0]).toEqual({
      url: "https://api.scripe.org/api/v1/auth/customer-account/logout",
      auth: `Bearer ${customerJwt}`,
    });

    const userRes = await logoutSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/logout",
        { logoutScope: "central" },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          authorization: `Bearer ${userJwt}`,
        },
      ),
    );
    expect(userRes.status).toBe(200);
    expect(calls[1].url).toBe("https://api.scripe.org/api/v1/auth/user/logout");

    // Unsupported principal JWT, conflicting body/JWT principalType, and malformed token MUST NOT dispatch
    for (const [auth, body] of [
      [`Bearer ${unsupportedJwt}`, {}],
      [`Bearer ${customerJwt}`, { principalType: "user" }],
      ["Bearer not-a-jwt", {}],
      [`Bearer ${customerJwt}`, { principalType: "unsupported_principal" }],
    ] as const) {
      const failClosed = await logoutSession(
        buildJsonPostRequest("https://portal.club.com/api/auth/session/logout", body, {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          authorization: auth,
        }),
      );
      expect(failClosed.status).toBe(200);
      expect(responseCookie(failClosed, RELAY_COOKIE_PROD)?.maxAge).toBe(0);
      expect(responseCookie(failClosed, LEGACY_RELAY_COOKIE_PROD)?.maxAge).toBe(0);
    }
    expect(calls).toHaveLength(2);
  });

  it("enforces FE-RELAY-01..03 & #256/#258: non-spoofable IP/authority, placeholder secret guard, ephemeral cookie (maxAge=0), 502 missing refresh cookie, security headers, and manual redirect", async () => {
    // 1. Short (<32 chars) rejected even outside prod; dev placeholder rejected in prod (#256 #2, FE-RELAY-03)
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("SCRIPE_SESSION_RELAY_HMAC_SECRET", "short-secret-under-32-chars");
    const shortRes = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { code: "c1", state: "s1" },
        { host: "portal.club.com", origin: "https://portal.club.com" },
      ),
    );
    expect(shortRes.status).toBe(503);
    expect(shortRes.headers.get("x-content-type-options")).toBe("nosniff");
    expect(shortRes.headers.get("vary")).toBe("Origin, Sec-Fetch-Site");

    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv(
      "SCRIPE_SESSION_RELAY_HMAC_SECRET",
      "SCRIPE_DEV_SESSION_RELAY_HMAC_not_for_production",
    );
    const placeholderRes = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { code: "c1", state: "s1" },
        { host: "portal.club.com", origin: "https://portal.club.com" },
      ),
    );
    expect(placeholderRes.status).toBe(503);

    // 2. Host header takes precedence over spoofable X-Forwarded-Host (#256 #1)
    vi.stubEnv("SCRIPE_SESSION_RELAY_HMAC_SECRET", TEST_RELAY_SECRET);
    const spoofHostRes = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { code: "c1", state: "s1" },
        {
          host: "real.club.com",
          "x-forwarded-host": "portal.club.com",
          origin: "https://portal.club.com",
        },
      ),
    );
    expect(spoofHostRes.status).toBe(403);

    // 3. Fail closed 502 when accessToken returned without refresh cookie (FE-RELAY-01)
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ accessToken: "orphan-jwt", type: "user" }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
      ),
    );
    const missingCookieRes = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { code: "c1", state: "s1" },
        { host: "portal.club.com", origin: "https://portal.club.com" },
      ),
    );
    expect(missingCookieRes.status).toBe(502);

    // 4. Rightmost non-private IP in X-Forwarded-For, manual redirect + signal, and staySignedIn=false (maxAge=0 -> session cookie omitted maxAge) (#256 #1/#3, #258, FE-RELAY-02)
    let capturedClientIp = "";
    let capturedRedirect: RequestRedirect | undefined;
    let hasSignal = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
        const hdrs = (init?.headers ?? {}) as Record<string, string>;
        capturedClientIp = hdrs["X-Scripe-Session-Relay-Client-Ip"] ?? "";
        capturedRedirect = init?.redirect;
        hasSignal = Boolean(init?.signal);
        return new Response(JSON.stringify({ accessToken: "ephemeral-jwt", type: "user" }), {
          status: 200,
          headers: {
            "content-type": "application/json",
            "x-scripe-relay-refresh-token": "ephemeral-rtok",
            "x-scripe-relay-principal-type": "user",
            "x-scripe-relay-refresh-maxage": "0",
          },
        });
      }),
    );
    const ephemeralRes = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { code: "c2", state: "s2" },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          "x-forwarded-for": "198.51.100.99, 203.0.113.42, 10.0.0.5",
        },
      ),
    );
    expect(ephemeralRes.status).toBe(200);
    expect(capturedClientIp).toBe("203.0.113.42");
    expect(capturedRedirect).toBe("manual");
    expect(hasSignal).toBe(true);
    expect(responseCookie(ephemeralRes, RELAY_COOKIE_PROD)?.maxAge).toBeUndefined();
    expect(ephemeralRes.headers.get("set-cookie") ?? "").not.toMatch(/Max-Age=/i);
  });

  it("preserves __Host-scripe_sso_nonce when sso-handoff returns requires2FA/requiresWorkspaceSelection and clears it once finalized", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const bodies: string[] = [];
    let callIdx = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
        callIdx += 1;
        bodies.push(String(init?.body ?? ""));
        if (callIdx === 1) {
          return new Response(
            JSON.stringify({ requires2FA: true, twoFactorPendingToken: "tfa-1" }),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        }
        return new Response(JSON.stringify({ accessToken: "jwt-final", type: "user" }), {
          status: 200,
          headers: {
            "content-type": "application/json",
            "x-scripe-relay-refresh-token": "srv-rtok-final",
            "x-scripe-relay-principal-type": "user",
          },
        });
      }),
    );

    const nonceVal = "P".repeat(43);
    const pendingRes = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { code: "code-pending", state: "state-pending" },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          cookie: `${SSO_BINDING_COOKIE_PROD}=${nonceVal}`,
        },
      ),
    );
    expect(pendingRes.status).toBe(200);
    expect(responseCookie(pendingRes, SSO_BINDING_COOKIE_PROD)).toBeUndefined();

    const finalRes = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { code: "code-final", state: "state-final" },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          cookie: `${SSO_BINDING_COOKIE_PROD}=${nonceVal}`,
        },
      ),
    );
    expect(finalRes.status).toBe(200);
    expect(JSON.parse(bodies[1])).toEqual({
      code: "code-final",
      state: "state-final",
      browserBindingNonce: nonceVal,
    });
    expect(responseCookie(finalRes, SSO_BINDING_COOKIE_PROD)?.maxAge).toBe(0);
  });

  it("consumes and forwards __Host-scripe_sso_nonce on sso-handoff and expires the binding cookie", async () => {
    vi.stubEnv("NODE_ENV", "production");
    let capturedBody = "";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
        capturedBody = String(init?.body ?? "");
        return new Response(JSON.stringify({ accessToken: "jwt-sso", type: "user" }), {
          status: 200,
          headers: {
            "content-type": "application/json",
            "x-scripe-relay-refresh-token": "srv-rtok",
            "x-scripe-relay-principal-type": "user",
          },
        });
      }),
    );

    const nonceVal = "N".repeat(43);
    const res = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { code: "code-1", state: "state-1" },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          cookie: `${SSO_BINDING_COOKIE_PROD}=${nonceVal}`,
        },
      ),
    );
    expect(res.status).toBe(200);
    expect(JSON.parse(capturedBody)).toEqual({
      code: "code-1",
      state: "state-1",
      browserBindingNonce: nonceVal,
    });
    expect(responseCookie(res, SSO_BINDING_COOKIE_PROD)?.maxAge).toBe(0);
  });

  it("validates allowlisted establish modes, GET HMAC for qr-status, cookie injection, and Authorization/X-Sudo-Token forwarding", async () => {
    vi.stubEnv("NODE_ENV", "production");

    const invalidModeRes = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { mode: "arbitrary-upstream-path" },
        { host: "portal.club.com", origin: "https://portal.club.com" },
      ),
    );
    expect(invalidModeRes.status).toBe(400);

    const badTargetIdRes = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { mode: "impersonate", userId: "../etc/passwd" },
        { host: "portal.club.com", origin: "https://portal.club.com" },
      ),
    );
    expect(badTargetIdRes.status).toBe(400);

    const missingCookieForRotate = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { mode: "revoke-other-sessions" },
        { host: "portal.club.com", origin: "https://portal.club.com" },
      ),
    );
    expect(missingCookieForRotate.status).toBe(401);

    const requests: Array<{
      url: string;
      method: string;
      headers: Record<string, string>;
      body: string | undefined;
    }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
        const method = init?.method ?? "POST";
        const body = init?.body ? String(init.body) : undefined;
        requests.push({
          url: String(url),
          method,
          headers: (init?.headers ?? {}) as Record<string, string>,
          body,
        });
        if (String(url).includes("/qr-login/session/")) {
          return new Response(JSON.stringify({ status: "pending" }), { status: 200 });
        }
        if (String(url).includes("/customer-account/2fa/verify")) {
          return new Response(JSON.stringify({ accessToken: "user-jwt-1" }), {
            status: 200,
            headers: {
              "x-scripe-relay-refresh-token": "user-rtok-1",
              "x-scripe-relay-principal-type": "customer_account",
            },
          });
        }
        if (String(url).includes("/sessions/revoke-all")) {
          return new Response(JSON.stringify({ revokedCount: 2 }), { status: 200 });
        }
        return new Response(JSON.stringify({ accessToken: "rotated-jwt-1" }), {
          status: 200,
          headers: {
            "x-scripe-relay-refresh-token": "rotated-rtok-1",
            "x-scripe-relay-principal-type": "user",
          },
        });
      }),
    );

    // 1. qr-status pending uses signed GET with empty body hash & does not require refresh token
    const qrRes = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { mode: "qr-status", sessionId: "qr_session_123456" },
        { host: "portal.club.com", origin: "https://portal.club.com" },
      ),
    );
    expect(qrRes.status).toBe(200);
    expect(requests[0].method).toBe("GET");
    expect(requests[0].url).toBe(
      "https://api.scripe.org/api/v1/auth/qr-login/session/qr_session_123456/status",
    );
    const emptyBodyHash = createHash("sha256").update("", "utf8").digest("hex");
    const expectedQrSig = createHmac("sha256", TEST_RELAY_SECRET)
      .update(
        `GET\n/api/v1/auth/qr-login/session/qr_session_123456/status\n${emptyBodyHash}\n${requests[0].headers["X-Scripe-Session-Relay-Nonce"]}\n${requests[0].headers["X-Scripe-Session-Relay-Ts"]}\n${requests[0].headers["X-Scripe-Session-Relay-Client-Ip"]}`,
        "utf8",
      )
      .digest("hex");
    expect(requests[0].headers["X-Scripe-Session-Relay-Sig"]).toBe(expectedQrSig);

    // 2. customer-account-2fa requires explicit customer account identity
    const user2faRes = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { mode: "customer-account-2fa", twoFactorPendingToken: "tfa-tok", code: "123456" },
        { host: "portal.club.com", origin: "https://portal.club.com" },
      ),
    );
    expect(user2faRes.status).toBe(200);
    expect(responseCookie(user2faRes, RELAY_COOKIE_PROD)?.value).toBe(
      "customer_account|user-rtok-1",
    );

    // 3. change-password injects __Host-scripe_refresh_v2 (overriding client refreshToken) and forwards Authorization + X-Sudo-Token
    const chgRes = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        {
          mode: "change-password",
          userId: "enc_user_12345",
          currentPassword: "old",
          newPassword: "new",
          refreshToken: "attacker-spoofed",
        },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          authorization: "Bearer current-jwt-1",
          "x-sudo-token": "sudo-tok-1",
          cookie: `${RELAY_COOKIE_PROD}=user|cookie-rtok-1`,
        },
      ),
    );
    expect(chgRes.status).toBe(200);
    expect(requests[2].url).toBe(
      "https://api.scripe.org/api/v1/users/enc_user_12345/change-password",
    );
    expect(requests[2].headers.Authorization).toBe("Bearer current-jwt-1");
    expect(requests[2].headers["X-Sudo-Token"]).toBe("sudo-tok-1");
    expect(JSON.parse(requests[2].body!)).toEqual({
      currentPassword: "old",
      newPassword: "new",
      refreshToken: "cookie-rtok-1",
    });
    expect(responseCookie(chgRes, RELAY_COOKIE_PROD)?.value).toBe("user|rotated-rtok-1");

    // 4. revoke-other-sessions injects refreshToken, forwards X-Sudo-Token (FE-RELAY-SUDO-01), & returns 200 without requiring rotated refresh cookie
    const revokeRes = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { mode: "revoke-other-sessions" },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          authorization: "Bearer current-jwt-1",
          "x-sudo-token": "sudo-tok-revoke",
          cookie: `${RELAY_COOKIE_PROD}=user|cookie-rtok-1`,
        },
      ),
    );
    expect(revokeRes.status).toBe(200);
    expect(requests[3].url).toBe("https://api.scripe.org/api/v1/auth/user/sessions/revoke-all");
    expect(requests[3].headers["X-Sudo-Token"]).toBe("sudo-tok-revoke");
    expect(JSON.parse(requests[3].body!)).toEqual({ refreshToken: "cookie-rtok-1" });

    // 5. /logout forwards Authorization header for JTI blacklisting & Sudo eviction
    const logoutRes = await logoutSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/logout",
        { logoutScope: "app" },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          authorization: "Bearer current-jwt-1",
          "x-request-nonce": "untrusted-browser-value",
          "x-request-timestamp": "0",
          cookie: `${RELAY_COOKIE_PROD}=user|cookie-rtok-1`,
        },
      ),
    );
    expect(logoutRes.status).toBe(200);
    expect(requests[4].headers.Authorization).toBe("Bearer current-jwt-1");
    expect(requests[0].headers["X-Request-Nonce"]).toBeUndefined();
    const mutations = requests.slice(2, 5);
    for (const { headers } of mutations) {
      expect(headers["X-Request-Nonce"]).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
      const signedSeconds = Number(headers["X-Scripe-Session-Relay-Ts"]);
      expect(Math.floor(Number(headers["X-Request-Timestamp"]) / 1000)).toBe(signedSeconds);
    }
    expect(new Set(mutations.map(({ headers }) => headers["X-Request-Nonce"])).size).toBe(3);

    const customerLogout = await logoutSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/logout",
        { logoutScope: "app" },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          authorization: "Bearer current-customer",
          cookie: `${RELAY_COOKIE_PROD}=customer_account|customer-rt`,
        },
      ),
    );
    expect(customerLogout.status).toBe(200);
    expect(requests[5].url).toBe("https://api.scripe.org/api/v1/auth/customer-account/logout");
    expect(requests[5].headers["X-Request-Nonce"]).toBeTruthy();
    expect(requests[5].headers["X-Request-Timestamp"]).toMatch(/^\d{13}$/);
    expect(JSON.parse(requests[5].body!).refreshToken).toBe("customer-rt");
  });

  it("prioritizes x-vercel-forwarded-for and ignores spoofed cf-connecting-ip unless SCRIPE_TRUST_CF_CONNECTING_IP=true (BFF-IP-SPOOF-01)", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const capturedIps: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
        const hdrs = (init?.headers ?? {}) as Record<string, string>;
        capturedIps.push(hdrs["X-Scripe-Session-Relay-Client-Ip"] ?? "");
        return new Response(JSON.stringify({ accessToken: "jwt-ip", type: "user" }), {
          status: 200,
          headers: {
            "content-type": "application/json",
            "x-scripe-relay-refresh-token": "rtok-ip",
            "x-scripe-relay-principal-type": "user",
          },
        });
      }),
    );

    // 1. Untrusted cf-connecting-ip cannot override x-vercel-forwarded-for
    const res1 = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { code: "c1", state: "s1" },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          "cf-connecting-ip": "198.51.100.200",
          "x-vercel-forwarded-for": "203.0.113.10",
          "x-real-ip": "203.0.113.11",
          "x-forwarded-for": "203.0.113.12",
        },
      ),
    );
    expect(res1.status).toBe(200);
    expect(capturedIps[0]).toBe("203.0.113.10");

    // 2. Untrusted cf-connecting-ip alone is ignored and falls back to x-real-ip / x-forwarded-for / 127.0.0.1
    const res2 = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { code: "c2", state: "s2" },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          "cf-connecting-ip": "198.51.100.200",
          "x-real-ip": "203.0.113.11",
        },
      ),
    );
    expect(res2.status).toBe(200);
    expect(capturedIps[1]).toBe("203.0.113.11");

    const res3 = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { code: "c3", state: "s3" },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          "cf-connecting-ip": "198.51.100.200",
        },
      ),
    );
    expect(res3.status).toBe(200);
    expect(capturedIps[2]).toBe("127.0.0.1");

    // 3. Even when SCRIPE_TRUST_CF_CONNECTING_IP=true, x-vercel-forwarded-for still wins over cf-connecting-ip
    vi.stubEnv("SCRIPE_TRUST_CF_CONNECTING_IP", "true");
    const res4 = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { code: "c4", state: "s4" },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          "cf-connecting-ip": "198.51.100.200",
          "x-vercel-forwarded-for": "203.0.113.10",
        },
      ),
    );
    expect(res4.status).toBe(200);
    expect(capturedIps[3]).toBe("203.0.113.10");

    // 4. When SCRIPE_TRUST_CF_CONNECTING_IP=true and no x-vercel-forwarded-for/x-real-ip, cf-connecting-ip is honored
    const res5 = await establishSession(
      buildJsonPostRequest(
        "https://portal.club.com/api/auth/session/establish",
        { code: "c5", state: "s5" },
        {
          host: "portal.club.com",
          origin: "https://portal.club.com",
          "cf-connecting-ip": "198.51.100.200",
        },
      ),
    );
    expect(res5.status).toBe(200);
    expect(capturedIps[4]).toBe("198.51.100.200");
  });
});
