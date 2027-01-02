/**
 * Unit tests for transient (`429`/`5xx`/network/offline) vs terminal (`401`/`403`/revocation)
 * auth failure classification and clamped `Retry-After` parsing.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  classifyAuthSessionFailure,
  parseRetryAfterMs,
  toTransientAuthRefreshError,
} from "@core/auth/auth-failure-classifier";

describe("auth-failure-classifier", () => {
  afterEach(() => vi.restoreAllMocks());

  it("classifies 429 w/ Retry-After, 5xx, network, and offline errors as transient", () => {
    expect(
      classifyAuthSessionFailure({
        status: 429,
        response: { status: 429, headers: { "retry-after": "7" } },
      }),
    ).toMatchObject({ kind: "transient", reason: "rate_limited", status: 429, retryAfterMs: 7000 });
    expect(parseRetryAfterMs({ details: { retryAfterSeconds: 999 } })).toBe(120_000);

    for (const status of [408, 500, 501, 502, 503, 504, 507, 508, 511, 522, 599]) {
      expect(classifyAuthSessionFailure({ status })).toMatchObject({
        kind: "transient",
        reason: "server_error",
        status,
      });
    }

    expect(classifyAuthSessionFailure({ code: "ERR_NETWORK" })).toMatchObject({
      kind: "transient",
      reason: "network",
      code: "ERR_NETWORK",
    });
    expect(classifyAuthSessionFailure(new TypeError("Failed to fetch"))).toMatchObject({
      kind: "transient",
      reason: "network",
    });

    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    expect(classifyAuthSessionFailure(new Error("Socket closed"))).toMatchObject({
      kind: "transient",
      reason: "offline",
      isOffline: true,
    });
    expect(toTransientAuthRefreshError({ status: 429, retryAfterMs: 3500 })).toMatchObject({
      isTransientAuthError: true,
      status: 429,
      retryAfterMs: 3500,
    });
  });

  it("classifies 401, 403, and revocation codes as terminal_revoked", () => {
    expect(classifyAuthSessionFailure({ status: 401 })).toMatchObject({
      kind: "terminal_revoked",
      reason: "unauthorized",
      status: 401,
    });
    expect(classifyAuthSessionFailure({ status: 403 })).toMatchObject({
      kind: "terminal_revoked",
      reason: "revoked",
      status: 403,
    });
    for (const code of ["AUTH_INVALID_REFRESH_TOKEN", "SESSION_REVOKED", "REFRESH_TOKEN_REUSED"]) {
      expect(classifyAuthSessionFailure({ code })).toMatchObject({
        kind: "terminal_revoked",
        reason: "revoked",
        code,
      });
    }
  });

  it("classifies tenant context rejections and MFA enrollment gates as recoverable tenant_context_rejected", () => {
    for (const code of [
      "TENANT_CONTEXT_FORBIDDEN",
      "TENANT_CONTEXT_INVALID",
      "TENANT_CONTEXT_OUT_OF_SCOPE",
      "TENANT_CONTEXT_AUTH_METHOD_FORBIDDEN",
      "MFA_ENROLLMENT_REQUIRED",
    ]) {
      expect(classifyAuthSessionFailure({ status: 403, code })).toMatchObject({
        kind: "tenant_context_rejected",
        reason: "tenant_context_rejected",
        status: 403,
        code,
      });
    }
  });
});
