"use client";

import { useCoreImpersonation } from "@core/hooks/use-auth-bridge";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { useI18n } from "@core/providers/i18n-provider";
import { useWorkspace } from "@core/providers/workspace-provider";
import { useAppStore } from "@core/store/useAppStore";
import { isPlatformSuperAdminUser, isTenantSuperAdminUser } from "@core/common/types/permissions";
import { Alert, AlertDescription } from "@core/ui/alert";
import { toast, resolveRtlPosition, type SileoPosition } from "@core/ui/sileo-toast";
import {
  resolveAccountScopeLabel,
  resolveBrowserTimezone,
  resolveLogicalToastPosition,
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
import {
  ToastViewportPreferencesSection,
  type LogicalToastPosition,
} from "../sections/preferences/ToastViewportPreferencesSection";
import { RegionalPreferencesSection } from "../sections/preferences/RegionalPreferencesSection";
import {
  DEFAULT_GLOBAL_RECORD_PREFERENCES,
  RecordDisplayPreferencesPanel,
} from "@core/record-experience";
import { StartupPreferencesSection } from "../sections/preferences/StartupPreferencesSection";
import { WorkspaceStartPagesSection } from "../sections/preferences/WorkspaceStartPagesSection";
import { isConcurrencyConflictError, resolveProfileSaveErrorMessage } from "../utils/concurrency";

const useSafeOptionalTenantContext = resolveOptionalTenantContextHook();

/** Ergonomics, theme, privacy blur, toast placement, and regional localization view (/account/preferences). */
export function AccountPreferencesView() {
  const { t, language, direction } = useI18n();
  const isRtl = direction === "rtl";
  const { isImpersonating } = useCoreImpersonation();
  const { isPlatform, activeTenantName } = useAdminContext();
  const tenantContext = useSafeOptionalTenantContext();
  const { accountContext } = useAccountContextSliceViewModel();
  const { workspaceGroups } = useWorkspace();
  const permissionCtx = useSafeOptionalPermissions();
  const storeUser = useAppStore((s) => s.user);
  const storePermissions = useAppStore((s) => s.permissions);
  const storeRoles = useAppStore((s) => s.roles);
  const cachedWorkspaces = useNavigationStore((s) => s.workspaces);
  const storeContextKey = useNavigationStore((s) => s.contextKey);
  const isSuperAdmin = Boolean(
    accountContext?.principalContext?.isSuperAdmin ||
    permissionCtx?.isPlatformSuperAdmin ||
    permissionCtx?.isTenantSuperAdmin ||
    isPlatformSuperAdminUser(storeUser, storePermissions, storeRoles) ||
    isTenantSuperAdminUser(storeUser, storeRoles),
  );
  const activeContextLabel = resolveAccountScopeLabel({
    t,
    isPlatform,
    activeTenantName,
    tenantContextName: tenantContext?.currentTenant?.name,
    accountContext,
  });
  const {
    theme,
    setTheme,
    accent,
    setAccent,
    availableAccents,
    density,
    setDensity,
    language: prefLanguage,
    setLanguage,
    privacyBlur,
    setPrivacyBlur,
    numeralSystem,
    setNumeralSystem,
    timezone,
    setTimezone,
    reducedMotion,
    setReducedMotion,
    toastPosition,
    setToastPosition,
    startupTarget,
    setStartupTarget,
    clearStartupTarget,
    activeContextKey,
    isStartupTargetEnforcedByRole,
    enforcingRoleName,
    startupTargetFallbackActive,
    startupTargetFallbackReason,
    syncStatus,
    pendingCount,
    persistError,
    isLoadingPreferences,
    isPreferencesError,
    preferencesError,
    refetchPreferences,
    preferences,
    patchRecordDisplayPreferences,
  } = useWorkstationPreferencesViewModel();

  const resolvedCatalogContextKey =
    activeContextKey ||
    storeContextKey ||
    (!isLoadingPreferences ? (isPlatform ? "platform" : "tenant") : "");

  const { catalog: landingTargetCatalog, isLoading: isLandingCatalogLoading } =
    useStartupLandingCatalogViewModel(
      resolvedCatalogContextKey,
      Boolean(resolvedCatalogContextKey),
    );

  const { mutatingWorkspaceKey, setWorkspaceStartPage, resetWorkspaceStartPage } =
    useWorkspaceStartPagesViewModel(activeContextKey || storeContextKey);

  if (isLoadingPreferences && !preferences && !isPreferencesError) {
    return <PreferencesPageSkeleton />;
  }

  if (isPreferencesError && !preferences) {
    return (
      <AccountSliceErrorState
        title={t("profile.preferences.title")}
        description={t("profile.preferences.description")}
        message={preferencesError}
        onRetry={() => void refetchPreferences?.()}
      />
    );
  }

  const currentLogicalPosition = resolveLogicalToastPosition(toastPosition);
  const currentScreenPosition: SileoPosition = resolveRtlPosition(
    currentLogicalPosition,
    isRtl ? "rtl" : "ltr",
    true,
  );

  const handleTriggerSmartTestToast = (targetScreenPos?: SileoPosition) => {
    const pos = targetScreenPos ?? currentScreenPosition;
    toast.rich({
      position: pos,
      title: t("profile.preferences.testToastTitle"),
      description: (
        <div className="space-y-1">
          <p>{t("profile.preferences.testToastDesc")}</p>
          <div className="flex items-center gap-1.5 text-[10px] text-nx-ink-2 font-mono">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-nx-accent" />
            <span>{t("profile.preferences.testToastRichTag")}</span>
            <span>&bull;</span>
            <span className="font-semibold">{pos}</span>
            <span>&bull;</span>
            <span>
              {isRtl
                ? t("profile.preferences.directionRtl")
                : t("profile.preferences.directionLtr")}
            </span>
          </div>
        </div>
      ),
      button: {
        title: t("profile.preferences.testToastAction"),
        onClick: () => {
          toast.success(t("profile.preferences.testToastActionDone"));
        },
      },
      duration: 5000,
    });
  };

  const handleSelectLogicalPosition = (posId: LogicalToastPosition) => {
    setToastPosition(posId);
    const screenPos = resolveRtlPosition(posId, isRtl ? "rtl" : "ltr", true);
    handleTriggerSmartTestToast(screenPos);
  };

  const browserTimezone = resolveBrowserTimezone();
  const quickTimezones = Array.from(
    new Set(["UTC", browserTimezone, timezone].filter(Boolean)),
  ).slice(0, 3);

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-nx-ink">
            {t("profile.preferences.title")}
          </h1>
          <p className="text-xs text-nx-ink-3 mt-1">{t("profile.preferences.description")}</p>
        </div>
        <PreferencesSyncPill t={t} syncStatus={syncStatus} pendingCount={pendingCount} />
      </div>

      <AccountScopeBanner
        t={t}
        activeContextLabel={activeContextLabel}
        isSuperAdmin={isSuperAdmin}
      />

      {persistError && (
        <Alert variant="destructive" data-testid="preferences-save-error-alert">
          <AlertDescription className="text-xs font-medium">{persistError}</AlertDescription>
        </Alert>
      )}

      <ErgonomicsLiveStage
        theme={theme}
        accentHue={accent}
        density={density}
        privacyBlur={privacyBlur}
      />

      <AppearancePreferencesSection
        t={t}
        theme={theme}
        accent={accent}
        availableAccents={availableAccents}
        onThemeChange={setTheme}
        onAccentChange={setAccent}
      />

      <DensityPrivacyPreferencesSection
        t={t}
        density={density}
        privacyBlur={privacyBlur}
        onDensityChange={setDensity}
        onPrivacyBlurChange={setPrivacyBlur}
      />

      <ToastViewportPreferencesSection
        t={t}
        isRtl={isRtl}
        currentLogicalPosition={currentLogicalPosition}
        onSelectPosition={handleSelectLogicalPosition}
        onTriggerTestToast={() => handleTriggerSmartTestToast()}
      />

      <RegionalPreferencesSection
        t={t}
        language={prefLanguage}
        numeralSystem={numeralSystem}
        timezone={timezone}
        quickTimezones={quickTimezones}
        reducedMotion={reducedMotion}
        onLanguageChange={setLanguage}
        onNumeralSystemChange={setNumeralSystem}
        onTimezoneChange={setTimezone}
        onReducedMotionChange={setReducedMotion}
      />

      <StartupPreferencesSection
        t={t}
        language={language}
        startupTarget={startupTarget}
        activeContextKey={activeContextKey || storeContextKey}
        activeContextLabel={activeContextLabel}
        isImpersonating={isImpersonating}
        isEnforcedByRole={isStartupTargetEnforcedByRole}
        enforcingRoleName={enforcingRoleName}
        fallbackActive={startupTargetFallbackActive}
        fallbackReason={startupTargetFallbackReason}
        workspaceGroups={workspaceGroups}
        cachedWorkspaces={cachedWorkspaces}
        landingTargetCatalog={landingTargetCatalog}
        isCatalogLoading={isLandingCatalogLoading}
        onStartupTargetChange={setStartupTarget}
        onResetStartupTarget={clearStartupTarget}
      />

      <WorkspaceStartPagesSection
        t={t}
        language={language}
        workspaceGroups={workspaceGroups}
        cachedWorkspaces={cachedWorkspaces}
        landingTargetCatalog={landingTargetCatalog}
        isCatalogLoading={isLandingCatalogLoading}
        isImpersonating={isImpersonating}
        isSuperAdmin={isSuperAdmin}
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
        globalPreferences={preferences?.recordDisplay?.global ?? DEFAULT_GLOBAL_RECORD_PREFERENCES}
        isImpersonating={isImpersonating}
        onApplyGlobal={async (next) => {
          if (isImpersonating) return false;
          try {
            await patchRecordDisplayPreferences({
              globalViewMode: next.viewMode,
              globalEditMode: next.editMode,
              rowVersion: preferences?.rowVersion ?? null,
            });
            return true;
          } catch (err) {
            if (isConcurrencyConflictError(err)) {
              toast.warning(t("recordExperience.conflictWarning"));
            } else {
              toast.error(resolveProfileSaveErrorMessage(err, t));
            }
            return false;
          }
        }}
        onResetGlobal={async () => {
          if (isImpersonating) return false;
          try {
            await patchRecordDisplayPreferences({
              resetGlobal: true,
              rowVersion: preferences?.rowVersion ?? null,
            });
            return true;
          } catch (err) {
            if (isConcurrencyConflictError(err)) {
              toast.warning(t("recordExperience.conflictWarning"));
            } else {
              toast.error(resolveProfileSaveErrorMessage(err, t));
            }
            return false;
          }
        }}
      />
    </div>
  );
}
