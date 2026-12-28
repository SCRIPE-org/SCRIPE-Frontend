import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * Documentation for module export
 */
export const TENANT_SETTINGS_ENDPOINTS = {
  CURRENT_SETTINGS: `${V1}/customization/settings`,
  OVERVIEW_LAYOUT: `${V1}/tenant-settings/overview-layout`,
  SECURITY_POLICY: `${V1}/tenant-settings/security-policy`,
  TENANT_SECURITY_POLICY: (tenantId: string) => `${V1}/tenants/${tenantId}/security-policy`,
} as const;
