import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * Documentation for module export
 */
export const BRANDING_ENDPOINTS = {
  TENANTS: {
    CURRENT_BRANDING: `${V1}/customization/branding`,
    CURRENT_SETTINGS: `${V1}/customization/settings`,
    PUBLISH_BRANDING: `${V1}/customization/settings/publish`,
    DISCARD_DRAFT: `${V1}/customization/settings/draft`,
    ROLLBACK: (targetVersion: number) => `${V1}/customization/settings/rollback/${targetVersion}`,
    RESET_BRANDING: `${V1}/customization/settings/reset`,
    SETTINGS: (id: string) => `${V1}/Tenants/${id}/settings`,
    SYSTEM_SETTINGS: `${V1}/customization/system/settings`,
    AUDIT_LOG: `${V1}/customization/settings/audit-log`,
    ADMIN_PREFERENCES: `${V1}/customization/admins/settings`,
  },
} as const;
