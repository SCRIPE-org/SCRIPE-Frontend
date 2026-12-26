import { describe, expect, it } from "vitest";

import { BRANDING_ENDPOINTS } from "@/modules/admin/customization/tenant-settings/src/data/services/branding.endpoints";
import { TENANTS_ENDPOINTS as IDENTITY_TENANTS_ENDPOINTS } from "@/modules/admin/identity/tenants/src/data/services/tenants.endpoints";

import { IDENTITY_ENDPOINTS } from "../identity.endpoints";
import { TENANTS_ENDPOINTS } from "../tenants.endpoints";

describe("user settings endpoint contract", () => {
  it("exposes the typed account preferences route on IDENTITY_ENDPOINTS", () => {
    expect(IDENTITY_ENDPOINTS.ACCOUNT.PREFERENCES).toBe("/v1/account/preferences");
  });

  it("removes retired ADMIN_PREFERENCES and SYSTEM_SETTINGS endpoint aliases", () => {
    expect("ADMIN_PREFERENCES" in (TENANTS_ENDPOINTS.TENANTS as Record<string, unknown>)).toBe(
      false,
    );
    expect("SYSTEM_SETTINGS" in (TENANTS_ENDPOINTS.TENANTS as Record<string, unknown>)).toBe(false);
    expect("ADMIN_PREFERENCES" in (BRANDING_ENDPOINTS.TENANTS as Record<string, unknown>)).toBe(
      false,
    );
    expect("SYSTEM_SETTINGS" in (BRANDING_ENDPOINTS.TENANTS as Record<string, unknown>)).toBe(
      false,
    );
    expect("ADMIN_PREFERENCES" in (IDENTITY_TENANTS_ENDPOINTS as Record<string, unknown>)).toBe(
      false,
    );
    expect("SYSTEM_SETTINGS" in (IDENTITY_TENANTS_ENDPOINTS as Record<string, unknown>)).toBe(
      false,
    );
  });
});
