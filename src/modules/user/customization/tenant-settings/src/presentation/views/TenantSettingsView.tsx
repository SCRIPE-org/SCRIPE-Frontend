"use client";

import { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import {
  useTenantSettingsViewModel,
  type SecurityPolicyConflictState,
} from "../viewmodels/useTenantSettingsViewModel";
import { QuotasSection } from "../components/QuotasSection";
import { SecuritySection } from "../components/SecuritySection";
import { BrandingSection } from "../components/BrandingSection";
import { CustomizationSection } from "../components/CustomizationSection";
import { Button } from "@core/ui/button";
import { Checkbox } from "@core/ui/checkbox";
import { Label } from "@core/ui/label";
import { Skeleton } from "@core/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { PageHeader } from "@core/ui/page-header";
import { Card } from "@core/ui/card";
import { AlertCircle, Save, Building2, Globe, ExternalLink } from "lucide-react";
import Link from "@core/routing/link";
import { useModuleLocales } from "@core/hooks/use-module-locales";

/**
 * TenantSettingsView - Pure UI component for Settings page
 *
 * Follows SOLID View/ViewModel pattern:
 * - View is ~60 lines max (pure composition)
 * - All logic lives in viewmodel
 * - Section components handle specific concerns
 *
 * Modes (backend-driven):
 * - "my"     → Tenant admin editing own settings
 * - "system" → System admin editing platform defaults
 * - "tenant" → System admin drilldown into a tenant
 */
export function TenantSettingsView() {
  useModuleLocales(() => import("../../../locales"), "tenant-settings");

  const vm = useTenantSettingsViewModel();

  // Loading state
  if (vm.isLoading) {
    return (
      <div className="flex flex-col" style={{ gap: "calc(var(--spacing-unit) * 1.5)" }}>
        <SettingsPageHeader mode={vm.mode} />
        <div className="flex flex-col" style={{ gap: "calc(var(--spacing-unit) * 1.5)" }}>
          <Skeleton className="h-[200px] w-full" />
          <Skeleton className="h-[300px] w-full" />
          <Skeleton className="h-[200px] w-full" />
        </div>
      </div>
    );
  }

  // Error state
  if (vm.isError) {
    return (
      <div className="flex flex-col" style={{ gap: "calc(var(--spacing-unit) * 1.5)" }}>
        <SettingsPageHeader mode={vm.mode} />
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>{vm.t("common.error")}</AlertTitle>
          <AlertDescription>
            {vm.t("tenantSettings.loadError")}: {vm.error?.message}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="flex flex-col" style={{ gap: "calc(var(--spacing-unit) * 1.5)" }}>
      {/* System Defaults Banner */}
      {vm.mode === "system" && (
        <div className="flex items-center gap-2 rounded-nx-md bg-nx-accent-fill px-4 py-2.5 text-sm font-medium text-nx-on-fill">
          <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{vm.t("tenantSettings.systemBanner")}</span>
        </div>
      )}

      <SettingsPageHeader mode={vm.mode} />

      {/* Show Quotas & Security only for tenant contexts, not system defaults */}
      {vm.mode !== "system" && (
        <>
          <QuotasSection
            settings={vm.settings}
            updateField={vm.updateField}
            readOnly={vm.mode === "my"}
          />
          <SecuritySection
            settings={vm.settings}
            updateField={vm.updateField}
            canUpdate={vm.canUpdateSecurityPolicy}
          />
          <Card className="border-nx-line bg-nx-surface p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-nx-accent-wash flex h-10 w-10 shrink-0 items-center justify-center rounded-nx-md text-nx-accent">
                  <Globe className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h4 className="font-semibold text-nx-ink">{vm.t("tenant.domainsTitle")}</h4>
                  <p className="text-sm text-nx-ink-2">{vm.t("tenant.domainsNoCustomHint")}</p>
                </div>
              </div>
              <Button asChild variant="outline" size="sm" className="gap-2">
                <Link href="/domains">
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  {vm.t("tenant.domainsTitle")}
                </Link>
              </Button>
            </div>
          </Card>
        </>
      )}
      <BrandingSection settings={vm.settings} updateField={vm.updateField} />
      <CustomizationSection settings={vm.settings} />
      {vm.unverifiedGeneralSave && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>{vm.t("tenantSettings.unverifiedGeneralSaveTitle")}</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>{vm.t("tenantSettings.unverifiedGeneralSaveDesc")}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={vm.isVerifying}
                onClick={() => void vm.verifyAndReconcileSettings()}
              >
                {vm.t("tenantSettings.verifyServerSettings")}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void vm.reloadFromServer()}
              >
                {vm.t("tenantSettings.reconcileReloadServer")}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}
      {vm.securityConflict && (
        <SecurityPolicyConflictAlert
          key={`${vm.securityConflict.serverRowVersion ?? ""}:${vm.securityConflict.divergedKeys.join(",")}:${vm.securityConflict.diffs.map((d) => `${d.field}=${String(d.draftValue)}`).join("|")}`}
          conflict={vm.securityConflict}
          onReload={() => void vm.reloadFromServer()}
          onUseServerField={vm.useServerSecurityField}
          onAcknowledge={vm.acknowledgeSecurityConflict}
          t={vm.t}
        />
      )}
      <SaveActions vm={vm} />
    </div>
  );
}

const SECURITY_POLICY_LABEL_KEYS: Record<string, string> = {
  passwordMinLength: "tenantSettings.passwordMinLength",
  passwordRequireUppercase: "tenantSettings.passwordRequireUppercase",
  passwordRequireLowercase: "tenantSettings.passwordRequireLowercase",
  passwordRequireNumber: "tenantSettings.passwordRequireNumber",
  passwordRequireSpecial: "tenantSettings.passwordRequireSpecial",
  passwordHistoryCount: "tenantSettings.passwordHistoryCount",
  checkBreachedPasswords: "tenantSettings.checkBreachedPasswords",
  passwordExpiryDays: "tenantSettings.passwordExpiryDays",
  loginLockoutThreshold: "tenantSettings.loginLockoutThreshold",
  loginLockoutMinutes: "tenantSettings.loginLockoutMinutes",
  require2FA: "tenantSettings.require2FA",
  identityProviderMode: "tenantSettings.identityProviderMode",
  authenticationMode: "tenantSettings.authenticationMode",
  allowOwnerBreakGlassLocalLogin: "tenantSettings.allowOwnerBreakGlassLocalLogin",
};

export function SecurityPolicyConflictAlert({
  conflict,
  onReload,
  onUseServerField,
  onAcknowledge,
  t,
}: {
  conflict: SecurityPolicyConflictState;
  onReload: () => void;
  onUseServerField: (field: string) => void;
  onAcknowledge: () => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  const [reviewed, setReviewed] = useState(false);

  return (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" aria-hidden="true" />
      <AlertTitle>{t("tenantSettings.securityPolicyConflictTitle")}</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>{t("tenantSettings.securityPolicyConflict")}</p>
        {conflict.diffs.length > 0 && (
          <ul className="space-y-2 rounded-nx-md border border-nx-line bg-nx-surface p-3 text-xs text-nx-ink">
            {conflict.diffs.map((diff) => {
              const labelKey = SECURITY_POLICY_LABEL_KEYS[diff.field];
              return (
                <li
                  key={diff.field}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-nx-line pb-2 last:border-b-0 last:pb-0"
                >
                  <div className="space-y-0.5">
                    <div className="font-medium">{labelKey ? t(labelKey) : diff.field}</div>
                    <div className="text-nx-ink-2">
                      {t("tenantSettings.securityPolicyConflictPrevious")}:{" "}
                      <code>{String(diff.previousValue ?? "—")}</code> ·{" "}
                      {t("tenantSettings.securityPolicyConflictServer")}:{" "}
                      <code>{String(diff.serverValue ?? "—")}</code> ·{" "}
                      {t("tenantSettings.securityPolicyConflictYours")}:{" "}
                      <code>{String(diff.draftValue ?? "—")}</code>
                    </div>
                  </div>
                  {diff.draftValue !== diff.serverValue && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onUseServerField(diff.field)}
                    >
                      {t("tenantSettings.securityPolicyConflictUseServer")}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <div className="flex items-center gap-2">
          <Checkbox
            id="confirm-security-conflict-review"
            checked={reviewed}
            onCheckedChange={(checked) => setReviewed(checked === true)}
          />
          <Label htmlFor="confirm-security-conflict-review" className="text-xs font-medium">
            {t("tenantSettings.securityPolicyConflictConfirmLabel")}
          </Label>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onReload}>
            {t("tenantSettings.reconcileReloadServer")}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={!reviewed}
            onClick={onAcknowledge}
          >
            {t("tenantSettings.reconcileKeepMine")}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}

// Small helper components to keep main view clean

function SettingsPageHeader({ mode }: { mode: "my" | "system" | "tenant" }) {
  const { t } = useI18n();
  const title = mode === "system" ? t("tenantSettings.systemTitle") : t("tenantSettings.title");
  const description =
    mode === "system" ? t("tenantSettings.systemDescription") : t("tenantSettings.description");

  return <PageHeader className="mb-0" title={title} description={description} />;
}

function SaveActions({ vm }: { vm: ReturnType<typeof useTenantSettingsViewModel> }) {
  const saveBlockedByConflict =
    vm.unverifiedGeneralSave || (Boolean(vm.securityConflict) && vm.hasSecurityChanges);
  return (
    <div className="flex justify-end gap-4">
      {vm.hasChanges && (
        <Button variant="outline" onClick={vm.resetForm}>
          {vm.t("common.cancel")}
        </Button>
      )}
      <Button
        onClick={vm.saveSettings}
        disabled={!vm.hasChanges || saveBlockedByConflict}
        loading={vm.isSaving}
      >
        {!vm.isSaving && <Save className="me-2 h-4 w-4" aria-hidden="true" />}
        {vm.isSaving ? vm.t("tenantSettings.saving") : vm.t("tenantSettings.saveSettings")}
      </Button>
    </div>
  );
}
