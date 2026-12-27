"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useCoreImpersonation } from "@core/hooks/use-auth-bridge";
import { useUserContext } from "@core/hooks/useUserContext";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { useI18n } from "@core/providers/i18n-provider";
import { useWorkspace } from "@core/providers/workspace-provider";
import { useAppStore } from "@core/store/useAppStore";
import { hasPlatformSuperUserAccess, hasTenantSuperUserAccess } from "@core/common/types/permissions";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { toast } from "@core/ui/sileo-toast";
import {
  resolveAccountScopeLabel,
  resolveBrowserTimezone,
  resolveOptionalTenantContextHook,
  useSafeOptionalPermissions,
} from "../utils/preferences-context.utils";
import { useAccountContextSliceViewModel } from "../viewmodels/useSovereignAccountSlicesViewModel";
import { useStartupLandingCatalogViewModel } from "../viewmodels/useStartupLandingCatalogViewModel";
import { useWorkstationPreferencesViewModel } from "../viewmodels/useWorkstationPreferencesViewModel";
import { useWorkspaceStartPagesViewModel } from "../viewmodels/useWorkspaceStartPagesViewModel";
import { ErgonomicsLiveStage } from "../components/ErgonomicsLiveStage";
import { PreferencesPageSkeleton } from "../components/AccountSkeletons";
import { AccountSliceErrorState } from "../components/AccountSliceErrorState";
import { PreferencesSyncPill } from "../sections/preferences/PreferencesSyncPill";
import { AccountScopeBanner } from "../sections/preferences/AccountScopeBanner";
import { AppearancePreferencesSection } from "../sections/preferences/AppearancePreferencesSection";
import { DensityPrivacyPreferencesSection } from "../sections/preferences/DensityPrivacyPreferencesSection";
import { RegionalPreferencesSection } from "../sections/preferences/RegionalPreferencesSection";
import {
  DEFAULT_GLOBAL_RECORD_PREFERENCES,
  RecordDisplayPreferencesPanel,
} from "@core/record-experience";
import { StartupPreferencesSection } from "../sections/preferences/StartupPreferencesSection";
import { WorkspaceStartPagesSection } from "../sections/preferences/WorkspaceStartPagesSection";
import { isConcurrencyConflictError, resolveProfileSaveErrorMessage } from "../utils/concurrency";

const useSafeOptionalTenantContext = resolveOptionalTenantContextHook();

/** Display, accessibility, density, regional localization, startup, and reset view (/account/preferences). */
export function AccountPreferencesView() {
  const { t, language } = useI18n();
  const { isImpersonating } = useCoreImpersonation();
  const { isPlatform, activeTenantName } = useUserContext();
  const tenantContext = useSafeOptionalTenantContext();
  const { accountContext } = useAccountContextSliceViewModel();
  const { workspaceGroups } = useWorkspace();
  const permissionCtx = useSafeOptionalPermissions();
  const storeUser = useAppStore((s) => s.user);
  const storePermissions = useAppStore((s) => s.permissions);
  const storeRoles = useAppStore((s) => s.roles);
  const cachedWorkspaces = useNavigationStore((s) => s.workspaces);
  const storeContextKey = useNavigationStore((s) => s.contextKey);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [isResettingDefaults, setIsResettingDefaults] = useState(false);

  // A restricted session must take precedence over cached home-account context.
  const isSuperUser = permissionCtx
    ? permissionCtx.isPlatformSuperUser || permissionCtx.isTenantSuperUser
    : storeUser
      ? hasPlatformSuperUserAccess(storeUser, storePermissions, storeRoles) ||
        hasTenantSuperUserAccess(storeUser, storeRoles)
      : accountContext?.principalContext?.isSuperUser === true;
  const activeContextLabel = resolveAccountScopeLabel({
    t,
    isPlatform,
    activeTenantName,
    tenantContextName: tenantContext?.currentTenant?.name,
    accountContext,
  });
  const vm = useWorkstationPreferencesViewModel();

  const resolvedCatalogContextKey =
    vm.activeContextKey ||
    storeContextKey ||
    (!vm.isLoadingPreferences ? (isPlatform ? "platform" : "tenant") : "");

  const { catalog: landingTargetCatalog, isLoading: isLandingCatalogLoading } =
    useStartupLandingCatalogViewModel(
      resolvedCatalogContextKey,
      Boolean(resolvedCatalogContextKey),
    );

  const { mutatingWorkspaceKey, setWorkspaceStartPage, resetWorkspaceStartPage } =
    useWorkspaceStartPagesViewModel(vm.activeContextKey || storeContextKey);

  if (vm.isLoadingPreferences && !vm.preferences && !vm.isPreferencesError) {
    return <PreferencesPageSkeleton />;
  }

  if (vm.isPreferencesError && !vm.preferences) {
    return (
      <AccountSliceErrorState
        title={t("profile.preferences.title")}
        description={t("profile.preferences.description")}
        message={vm.preferencesError}
        onRetry={() => void vm.refetchPreferences?.()}
      />
    );
  }

  const browserTimezone = resolveBrowserTimezone();
  const quickTimezones = Array.from(
    new Set(["UTC", browserTimezone, vm.timezone].filter(Boolean)),
  ).slice(0, 3);

  const handleConfirmResetDefaults = async () => {
    setIsResettingDefaults(true);
    try {
      if (await vm.resetPreferencesToDefaults()) setResetDialogOpen(false);
    } finally {
      setIsResettingDefaults(false);
    }
  };

  const runRecordDisplayMutation = async (operation: () => Promise<unknown>) => {
    if (isImpersonating) return false;
    try {
      await operation();
      return true;
    } catch (err) {
      if (isConcurrencyConflictError(err)) toast.warning(t("recordExperience.conflictWarning"));
      else toast.error(resolveProfileSaveErrorMessage(err, t));
      return false;
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-nx-ink">
            {t("profile.preferences.title")}
          </h1>
          <p className="text-xs text-nx-ink-3 mt-1">{t("profile.preferences.description")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isImpersonating && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setResetDialogOpen(true)}
              disabled={isResettingDefaults}
              data-testid="reset-preferences-defaults-btn"
              className="min-h-9 gap-1.5 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("profile.preferences.resetDefaultsButton")}</span>
            </Button>
          )}
          <PreferencesSyncPill t={t} syncStatus={vm.syncStatus} pendingCount={vm.pendingCount} />
        </div>
      </div>

      <AccountScopeBanner
        t={t}
        activeContextLabel={activeContextLabel}
        isSuperUser={isSuperUser}
      />

      {vm.persistError && (
        <Alert variant="destructive" data-testid="preferences-save-error-alert">
          <AlertDescription className="text-xs font-medium">{vm.persistError}</AlertDescription>
        </Alert>
      )}

      <ErgonomicsLiveStage
        theme={vm.theme}
        density={vm.density}
        highContrast={vm.highContrast}
        fontSizeScale={vm.fontSizeScale}
      />

      <AppearancePreferencesSection
        t={t}
        theme={vm.theme}
        highContrast={vm.highContrast}
        fontSizeScale={vm.fontSizeScale}
        onThemeChange={vm.setTheme}
        onHighContrastChange={vm.setHighContrast}
        onFontSizeScaleChange={vm.setFontSizeScale}
      />

      <DensityPrivacyPreferencesSection
        t={t}
        density={vm.density}
        onDensityChange={vm.setDensity}
      />

      <RegionalPreferencesSection
        t={t}
        language={vm.language}
        timezone={vm.timezone}
        quickTimezones={quickTimezones}
        reducedMotion={vm.reducedMotion}
        onLanguageChange={vm.setLanguage}
        onTimezoneChange={vm.setTimezone}
        onReducedMotionChange={vm.setReducedMotion}
      />

      <StartupPreferencesSection
        t={t}
        language={language}
        startupTarget={vm.startupTarget}
        activeContextKey={vm.activeContextKey || storeContextKey}
        activeContextLabel={activeContextLabel}
        isImpersonating={isImpersonating}
        isEnforcedByRole={vm.isStartupTargetEnforcedByRole}
        enforcingRoleName={vm.enforcingRoleName}
        fallbackActive={vm.startupTargetFallbackActive}
        fallbackReason={vm.startupTargetFallbackReason}
        workspaceGroups={workspaceGroups}
        cachedWorkspaces={cachedWorkspaces}
        landingTargetCatalog={landingTargetCatalog}
        isCatalogLoading={isLandingCatalogLoading}
        onStartupTargetChange={vm.setStartupTarget}
        onResetStartupTarget={vm.clearStartupTarget}
      />

      <WorkspaceStartPagesSection
        t={t}
        language={language}
        workspaceGroups={workspaceGroups}
        cachedWorkspaces={cachedWorkspaces}
        landingTargetCatalog={landingTargetCatalog}
        isCatalogLoading={isLandingCatalogLoading}
        isImpersonating={isImpersonating}
        isSuperUser={isSuperUser}
        mutatingWorkspaceKey={mutatingWorkspaceKey}
        onSetWorkspaceStartPage={(wsKey, wsLabel, target) => {
          void setWorkspaceStartPage(wsKey, wsLabel, target);
        }}
        onResetWorkspaceStartPage={(wsKey, wsLabel) => {
          void resetWorkspaceStartPage(wsKey, wsLabel);
        }}
      />

      <RecordDisplayPreferencesPanel
        scope="global"
        globalPreferences={
          vm.preferences?.recordDisplay?.global ?? DEFAULT_GLOBAL_RECORD_PREFERENCES
        }
        isImpersonating={isImpersonating}
        onApplyGlobal={(next) =>
          runRecordDisplayMutation(() =>
            vm.patchRecordDisplayPreferences({
              globalViewMode: next.viewMode,
              globalEditMode: next.editMode,
              rowVersion: vm.preferences?.rowVersion ?? null,
            }),
          )
        }
        onResetGlobal={() =>
          runRecordDisplayMutation(() =>
            vm.patchRecordDisplayPreferences({
              resetGlobal: true,
              rowVersion: vm.preferences?.rowVersion ?? null,
            }),
          )
        }
      />

      <ConfirmationDialog
        open={resetDialogOpen}
        onOpenChange={setResetDialogOpen}
        variant="warning"
        preventAutoClose
        isLoading={isResettingDefaults}
        title={t("profile.preferences.resetDefaultsTitle")}
        description={t("profile.preferences.resetDefaultsDesc")}
        confirmText={t("profile.preferences.resetDefaultsConfirm")}
        cancelText={t("common.cancel")}
        onConfirm={handleConfirmResetDefaults}
        data-testid="reset-preferences-confirm-dialog"
      />
    </div>
  );
}
