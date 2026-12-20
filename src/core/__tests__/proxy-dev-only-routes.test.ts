import { describe, it, expect, afterEach, vi } from "vitest";
import { proxy } from "../../proxy";
import { STORAGE_KEYS } from "../config/storage-keys";

function makeRequest(path: string, cookie?: string) {
  const headers = new Headers();
  if (cookie) {
    headers.set("cookie", cookie);
  }
  return new Request(new URL(path, "https://app.scripe.io"), { headers });
}

describe("proxy devOnly route containment", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns 404 for /sileo-playground in production when unauthenticated", () => {
    vi.stubEnv("NODE_ENV", "production");

    const response = proxy(makeRequest("/sileo-playground"));

    expect(response.status).toBe(404);
    expect(response.disabled).toBe(true);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("Content-Security-Policy")).toBeTruthy();
  });

  it("returns 404 for /sileo-playground in production even when authenticated", () => {
    vi.stubEnv("NODE_ENV", "production");

    const response = proxy(makeRequest("/sileo-playground", `${STORAGE_KEYS.scr_auth_state}=1`));

    expect(response.status).toBe(404);
    expect(response.disabled).toBe(true);
    expect(response.headers.get("location")).toBeNull();
  });

  it("permits authenticated access to /sileo-playground outside production", () => {
    vi.stubEnv("NODE_ENV", "development");

    const unauth = proxy(makeRequest("/sileo-playground"));
    expect(unauth.status).toBe(307);

    const authed = proxy(makeRequest("/sileo-playground", `${STORAGE_KEYS.scr_auth_state}=1`));
    expect(authed.status).toBe(200);
  });

  it("returns 404 for /skeleton-poc in production (832-NEG-01)", () => {
    vi.stubEnv("NODE_ENV", "production");

    const response = proxy(makeRequest("/skeleton-poc"));
    expect(response.status).toBe(404);
    expect(response.disabled).toBe(true);
    expect(response.headers.get("location")).toBeNull();
  });

  it("returns 404 with SPA recovery HTML enabled (disabled=false) for retired customization routes on direct GET/reload (832-NEG-02)", () => {
    vi.stubEnv("NODE_ENV", "development");
    const retiredRoutes = [
      "/customization/themes",
      "/customization/gallery",
      "/customization/menus",
    ];

    for (const route of retiredRoutes) {
      const unauth = proxy(makeRequest(route));
      expect(unauth.status, `Expected 404 for unauth retired route ${route}`).toBe(404);
      expect(unauth.disabled, `Expected disabled=false for unauth retired route ${route}`).toBe(
        false,
      );
      expect(unauth.headers.get("location")).toBeNull();

      const response = proxy(makeRequest(route, `${STORAGE_KEYS.scr_auth_state}=1`));
      expect(response.status, `Expected 404 for retired route ${route}`).toBe(404);
      expect(response.disabled, `Expected disabled=false for retired route ${route}`).toBe(false);
      expect(response.headers.get("location")).toBeNull();
    }
  });

  it("returns 404 for retired /customizer and preview routes and leaves unknown 404 paths renderable by SPA", () => {
    vi.stubEnv("NODE_ENV", "production");

    for (const retiredRoute of ["/customizer", "/dashboard-preview", "/studio-preview"]) {
      for (const res of [
        proxy(makeRequest(retiredRoute)),
        proxy(makeRequest(retiredRoute, `${STORAGE_KEYS.scr_auth_state}=1`)),
      ]) {
        expect(res.status, `Expected 404 for retired route ${retiredRoute}`).toBe(404);
        expect(res.disabled).toBe(false);
        expect(res.headers.get("location")).toBeNull();
      }
    }

    const unknown = proxy(makeRequest("/definitely-does-not-exist"));
    expect(unknown.status).toBe(404);
    expect(unknown.disabled).toBe(false);
    expect(unknown.headers.get("location")).toBeNull();
  });

  it("redirects unauthenticated deferred routes to /login and admits authenticated shell to render CapabilityUnavailableGate (832-NEG-03)", () => {
    vi.stubEnv("NODE_ENV", "production");
    const deferredRoutes = ["/media", "/customization/menus/customize", "/marketplace"];

    for (const route of deferredRoutes) {
      const unauth = proxy(makeRequest(route));
      expect(unauth.status, `Expected 307 for unauth deferred route ${route}`).toBe(307);

      const authed = proxy(makeRequest(route, `${STORAGE_KEYS.scr_auth_state}=1`));
      expect(authed.status, `Expected 200 for auth deferred route ${route}`).toBe(200);
    }
  });
});
