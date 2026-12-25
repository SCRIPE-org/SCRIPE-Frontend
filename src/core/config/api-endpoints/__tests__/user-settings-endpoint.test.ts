import { describe, expect, it } from "vitest";

import { BRANDING_ENDPOINTS } from "@/modules/admin/customization/tenant-settings/src/data/services/branding.endpoints";
import { TENANTS_ENDPOINTS as IDENTITY_TENANTS_ENDPOINTS } from "@/modules/admin/identity/tenants/src/data/services/tenants.endpoints";

import { TENANTS_ENDPOINTS } from "../tenants.endpoints";

describe("user settings endpoint contract", () => {
  it.each([
    ["core tenants", TENANTS_ENDPOINTS.TENANTS.ADMIN_PREFERENCES],
    ["customization branding", BRANDING_ENDPOINTS.TENANTS.ADMIN_PREFERENCES],
    ["identity tenants", IDENTITY_TENANTS_ENDPOINTS.ADMIN_PREFERENCES],
  ])("uses the user settings route for %s", (_consumer, endpoint) => {
    expect(endpoint).toBe("/v1/customization/users/settings");
  });
});
