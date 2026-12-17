import { describe, it, expect, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "../../proxy";
import { STORAGE_KEYS } from "../config/storage-keys";

function makeRequest(path: string, cookie?: string) {
  const headers = new Headers();
  if (cookie) {
    headers.set("cookie", cookie);
  }
  return new NextRequest(new URL(path, "https://app.scripe.io"), { headers });
}

describe("proxy devOnly route containment", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns 404 for /sileo-playground in production when unauthenticated", () => {
    vi.stubEnv("NODE_ENV", "production");

    const response = proxy(makeRequest("/sileo-playground"));

    expect(response.status).toBe(404);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("Content-Security-Policy")).toBeTruthy();
  });

  it("returns 404 for /sileo-playground in production even when authenticated", () => {
    vi.stubEnv("NODE_ENV", "production");

    const response = proxy(makeRequest("/sileo-playground", `${STORAGE_KEYS.scr_auth_state}=1`));

    expect(response.status).toBe(404);
    expect(response.headers.get("location")).toBeNull();
  });

  it("permits authenticated access to /sileo-playground outside production", () => {
    vi.stubEnv("NODE_ENV", "development");

    const unauth = proxy(makeRequest("/sileo-playground"));
    expect(unauth.status).toBe(307);

    const authed = proxy(makeRequest("/sileo-playground", `${STORAGE_KEYS.scr_auth_state}=1`));
    expect(authed.status).toBe(200);
  });
});
