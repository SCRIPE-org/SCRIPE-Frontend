/**
 * Tenant Users Tab Component
 *
 * Manages operational users for a specific tenant using the shared UsersView widget from the Users module.
 *
 * @module tenants
 */
"use client";

import { useI18n } from "@core/providers/i18n-provider";
// Correct usage: Import public view from Identity Core public API
import { UsersView } from "@modules/identity/core";

interface TenantUsersTabProps {
  tenantId: string;
  tenantName: string;
}

/**
 * Presentation UI component rendering the tenant users tab.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*).
 */
export function TenantUsersTab({ tenantId, tenantName }: TenantUsersTabProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-nx-ink">{t("tenant.manageAdmins")}</h3>
          <p className="text-sm text-nx-ink-2">{t("tenant.adminsDescription", { tenantName })}</p>
        </div>
      </div>

      {/* Use the shared widget with explicit tenant context */}
      <div className="overflow-hidden rounded-nx-lg border border-nx-line">
        <UsersView tenantId={tenantId} />
      </div>
    </div>
  );
}
