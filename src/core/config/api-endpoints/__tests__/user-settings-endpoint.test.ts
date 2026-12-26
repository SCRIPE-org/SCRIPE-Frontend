import { describe, expect, it } from "vitest";

import { BRANDING_ENDPOINTS } from "@/modules/admin/customization/tenant-settings/src/data/services/branding.endpoints";
import { TENANTS_ENDPOINTS as IDENTITY_TENANTS_ENDPOINTS } from "@/modules/admin/identity/tenants/src/data/services/tenants.endpoints";

import { IDENTITY_ENDPOINTS } from "../identity.endpoints";
import { TENANTS_ENDPOINTS } from "../tenants.endpoints";

describe("user settings endpoint contract", () => {
  it("exposes the typed account preferences route on IDENTITY_ENDPOINTS", () => {
    expect(IDENTITY_ENDPOINTS.ACCOUNT.PREFERENCES).toBe("/v1/account/preferences");
  });

  it.each([
    ["core tenants", TENANTS_ENDPOINTS.TENANTS],
    ["customization branding", BRANDING_ENDPOINTS.TENANTS],
    ["identity tenants", IDENTITY_TENANTS_ENDPOINTS],
  ])("omits retired settings aliases from %s", (_consumer, endpoints) => {
    expect(endpoints).not.toHaveProperty("ADMIN_PREFERENCES");
    expect(endpoints).not.toHaveProperty("USER_PREFERENCES");
    expect(endpoints).not.toHaveProperty("SYSTEM_SETTINGS");
  });
});
