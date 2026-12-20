import { describe, it, expect, vi } from "vitest";
import { emptyRetry, registerSupersededAttempt } from "./session-retry";

const session = vi.hoisted(() => ({ token: null as string | null, origin: null as string | null }));
vi.mock("@core/common/secure-token-service", () => ({
  secureTokenService: { getAccessToken: () => session.token },
}));
vi.mock("@core/common/broadcast-auth", () => ({
  authBroadcast: { readOriginSessionInstanceId: () => session.origin },
}));

describe("route guard recovery retries", () => {
  it("bounds unchanged retries and starts fresh for a new tenant, token or sibling instance", () => {
    const ref = { current: emptyRetry() };
    const attempt = (scope = "a:user:1") => registerSupersededAttempt(ref, scope);
    expect(attempt()).toBe(1);
    expect(attempt()).toBe(2);
    session.token = "token-a";
    expect(attempt()).toBe(1);
    expect(attempt()).toBe(2);
    session.origin = "sibling";
    expect(attempt()).toBe(1);
    expect(attempt()).toBe(2);
    expect(attempt("b:user:1")).toBe(1);
    expect(attempt("b:user:1")).toBe(2);
    session.token = null;
    expect(attempt("b:user:1")).toBe(1);
    ref.current = emptyRetry();
    expect(attempt("b:user:1")).toBe(1);
  });
});
