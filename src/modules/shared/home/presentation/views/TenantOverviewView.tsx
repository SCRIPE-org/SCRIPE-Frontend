"use client";

import React from "react";
import { AlertTriangle, WifiOff } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { QueryUiStateFrame } from "@core/ui/loading-region";
import { DashboardOverviewSkeleton } from "@core/ui/skeleton-composites";
import { useI18n } from "@core/providers/i18n-provider";
import { useTenantOverviewViewModel } from "../viewmodels/useTenantOverviewViewModel";
import { MinimalWelcome } from "../components/MinimalWelcome";
import { TenantCommandHeader, TenantDashboardGrid } from "../components/tenant-command-center";

/**
 * TenantOverviewView
 *
 * Dedicated Tenant Organization Control Center & Customizable Workspace.
 * Upgraded to a professional, responsive grid-based dashboard customization experience.
 *
 * Adheres strictly to:
 * - Clean Architecture (View -> ViewModel -> Repository -> Service -> IApiService)
 * - Mandatory `@core/ui/*` design system components
 * - RBAC / PBAC authorization boundaries and Tenant Isolation
 */
export function TenantOverviewView() {
  const { t } = useI18n();
  const vm = useTenantOverviewViewModel();

  if (!vm.hasDashboardPermission) {
    return <MinimalWelcome />;
  }

  const { data } = vm;

  return (
    <div className="mx-auto max-w-[1560px] space-y-4 pb-8">
      {/* 1. Command Header Bar with Customization Toolbar */}
      <TenantCommandHeader
        tenantName={data.tenantName}
        isImpersonating={vm.isImpersonating}
        onRefresh={vm.refetchAll}
        isRefreshing={vm.isRefreshing}
        canCustomize={vm.canCustomize}
        isEditing={vm.isEditing}
        hasUnsavedChanges={vm.hasUnsavedChanges}
        isSaving={vm.isSavingLayout}
        onEnterEditMode={vm.enterEditMode}
        onCancelEditMode={vm.cancelEditMode}
        onSaveLayout={vm.saveLayout}
        onRestoreDefault={vm.restoreDefaultLayout}
        onOpenLibrary={() => vm.setIsLibraryOpen(true)}
      />

      {vm.localSettingsRequired && (
        <Alert variant="warning">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>
            {t("tenantCommandCenter.customization.localSettingsRequiredTitle")}
          </AlertTitle>
          <AlertDescription>
            {t("tenantCommandCenter.customization.localSettingsRequiredDesc")}
          </AlertDescription>
        </Alert>
      )}

      {!vm.isScopeSwitching && vm.isLayoutFromOfflineCache && (
        <Alert variant="info" data-testid="overview-offline-cache-banner">
          <WifiOff className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>{t("tenantCommandCenter.customization.offlineCacheTitle")}</AlertTitle>
          <AlertDescription>
            {t("tenantCommandCenter.customization.offlineCacheDesc")}
          </AlertDescription>
        </Alert>
      )}

      {!vm.isScopeSwitching &&
        !vm.isLayoutFromOfflineCache &&
        vm.overviewLayoutUiState.hasStaleError && (
          <Alert variant="warning" data-testid="overview-stale-layout-banner">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <AlertTitle>{t("tenantCommandCenter.customization.layoutStaleTitle")}</AlertTitle>
            <AlertDescription>
              {t("tenantCommandCenter.customization.layoutStaleDesc")}
            </AlertDescription>
          </Alert>
        )}

      {/* 2. Responsive Configurable 12-Column Dashboard Grid */}
      {vm.isScopeSwitching ? (
        <QueryUiStateFrame
          state="scope-switch"
          skeleton={<DashboardOverviewSkeleton />}
          testId="tenant-overview-scope-switch"
        >
          {null}
        </QueryUiStateFrame>
      ) : (
        <TenantDashboardGrid
          layout={vm.activeLayout}
          data={data}
          loginActivity={vm.safeLoginActivity}
          isPresentationMode={vm.isPresentationMode}
          isEditing={vm.isEditing}
          onLayoutChange={vm.updateDraftLayout}
          isLibraryOpen={vm.isLibraryOpen}
          setIsLibraryOpen={vm.setIsLibraryOpen}
          widgetAccess={vm.widgetAccess}
          widgetUiStates={vm.widgetUiStates}
          onRetry={vm.refetchAll}
        />
      )}
    </div>
  );
}
