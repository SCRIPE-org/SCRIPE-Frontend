"use client";

import React from "react";
import type { CrudConfig } from "@core/crud";
import { GenericCrudView } from "@core/crud";
import { Sparkles } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { DataExchangeTenantRequiredCard } from "@core/data-exchange";
import {
  DataTransferEmptyState,
  DataTransferErrorBanner,
} from "../../../../entities/src/presentation/components/DataTransferStateFeedback";
import type { DataExchangePreset } from "../../domain/entities/DataExchangePreset";
import { usePresetsViewModel } from "../viewmodels/usePresetsViewModel";
import { PresetsKpiHeader } from "../components/PresetsKpiHeader";
import { MappingPresetCard } from "../components/MappingPresetCard";
import { PresetsFilterToolbar } from "../components/PresetsFilterToolbar";
import { PresetsWorkspaceDialogs } from "../components/PresetsWorkspaceDialogs";
import { createPresetsActions, createPresetsColumns } from "../components/PresetsColumns";
import { PresetsSplitDetail, PresetsSplitListItem } from "../components/PresetsSplitDetail";

/**
 * Primary user view for inspecting and managing saved column mapping presets.
 */
export function PresetsView(): React.ReactElement {
  const { t, language } = useI18n();
  const isAr = language === "ar";
  const vm = usePresetsViewModel();

  const columns = createPresetsColumns({ t, isAr, resolveEntityName: vm.resolveEntityName });
  const errorMessage =
    !vm.isTenantRequired && vm.isError
      ? (vm.error as Error)?.message || t("userDataTransferPresets.error.description")
      : null;

  const handleRetry = () => {
    void vm.refetch();
  };

  const headerContent = vm.isTenantRequired ? (
    <DataExchangeTenantRequiredCard
      title={t("userDataTransferPresets.tenantRequired.title")}
      description={t("userDataTransferPresets.tenantRequired.description")}
      switchHint={t("userDataTransferPresets.tenantRequired.switchHint")}
      goToTenantsLabel={t("userDataTransferPresets.tenantRequired.goToTenants")}
      retryLabel={t("userDataTransferPresets.tenantRequired.retry")}
      onRetry={handleRetry}
    />
  ) : (
    <div className="mb-4 space-y-3">
      <PresetsKpiHeader kpis={vm.kpis} />
      {errorMessage && (
        <DataTransferErrorBanner
          title={t("userDataTransferPresets.error.title")}
          message={errorMessage}
          onRetry={handleRetry}
          testIdPrefix="presets"
        />
      )}
      <PresetsFilterToolbar
        entityFilter={vm.entityFilter}
        options={vm.entityFilterOptions}
        onEntityFilterChange={vm.setEntityFilter}
        hasActiveFilters={vm.hasActiveFilters}
        onResetFilters={vm.resetFilters}
      />
    </div>
  );

  const config: CrudConfig<DataExchangePreset> = {
    titleKey: "userDataTransferPresets.title",
    subtitleKey: "userDataTransferPresets.subtitle",
    columns,
    integratedToolbar: true,
    viewModes: ["Table", "CardGrid", "SplitPane"],
    defaultView: "Table",
    stickyActions: true,
    hideAddButton: true,
    customActions: vm.isTenantRequired
      ? []
      : [
          {
            label: t("userDataTransferPresets.actions.createInStudio"),
            icon: <Sparkles className="h-4 w-4" />,
            disabled: !vm.isCatalogLoading && vm.importableEntities.length === 0,
            tooltip:
              !vm.isCatalogLoading && vm.importableEntities.length === 0
                ? t("userDataTransferPresets.studioPicker.noImportableActionTooltip")
                : undefined,
            onClick: async () => {
              vm.openCreateStudioPicker();
            },
          },
        ],
    customHeaderContent: headerContent,
    getItemDisplayName: (preset: DataExchangePreset) => preset.name,
    getActions: (_v, tFn) =>
      createPresetsActions({
        tFn,
        isSettingDefault: vm.isSettingDefault,
        isDeleting: vm.isDeleting,
        onUseInStudio: (preset) => vm.setActiveStudioPreset(preset),
        onSetDefault: (preset) => vm.setDefaultPreset(preset),
        onDeletePreset: vm.promptDeletePreset,
      }),
    renderCardGridItem: (preset: DataExchangePreset) => (
      <MappingPresetCard
        preset={preset}
        entitySummary={vm.getCatalogEntry(preset.entityKey)}
        onDeletePreset={vm.promptDeletePreset}
        onUseInStudio={(p) => vm.setActiveStudioPreset(p)}
        onSetDefault={(p) => vm.setDefaultPreset(p)}
        isDeleting={vm.isDeleting}
        isSettingDefault={vm.isSettingDefault}
      />
    ),
    renderSplitListItem: (preset: DataExchangePreset) => (
      <PresetsSplitListItem
        preset={preset}
        entityDisplayName={vm.resolveEntityName(preset.entityKey)}
      />
    ),
    renderSplitDetail: (preset: DataExchangePreset, actions: React.ReactNode) => (
      <PresetsSplitDetail
        preset={preset}
        entityDisplayName={vm.resolveEntityName(preset.entityKey)}
        actions={actions}
      />
    ),
  };

  const crudViewModel = {
    items: vm.presets,
    loading: vm.isLoading,
    error: null,
    refreshItems: vm.refetch,
    refetch: vm.refetch,
    pagination: vm.pagination,
    changePage: vm.setPage,
    changePageSize: vm.setPageSize,
  };

  return (
    <>
      <GenericCrudView<DataExchangePreset>
        config={config}
        viewModel={crudViewModel}
        emptyState={
          <DataTransferEmptyState
            isTenantRequired={vm.isTenantRequired}
            errorMessage={errorMessage}
            hasActiveFilters={vm.hasActiveFilters}
            tenantTitle={t("userDataTransferPresets.tenantRequired.title")}
            tenantDescription={t("userDataTransferPresets.tenantRequired.switchHint")}
            errorTitle={t("userDataTransferPresets.error.title")}
            filteredTitle={t("userDataTransferPresets.empty.title")}
            filteredDescription={t("userDataTransferPresets.empty.description")}
            unfilteredTitle={t("userDataTransferPresets.empty.unfilteredTitle")}
            unfilteredDescription={t("userDataTransferPresets.empty.unfilteredDescription")}
            onRetry={handleRetry}
            onResetFilters={vm.resetFilters}
            testIdPrefix="presets"
          />
        }
        pagination={{
          ...vm.pagination,
          onPageChange: vm.setPage,
          onPageSizeChange: vm.setPageSize,
        }}
        search={{
          value: vm.search,
          onChange: vm.setSearch,
          placeholder: t("userDataTransferPresets.searchPlaceholder"),
        }}
      />
      <PresetsWorkspaceDialogs
        presetToDelete={vm.presetToDelete}
        resolveEntityName={vm.resolveEntityName}
        isDeleteDialogOpen={vm.isDeleteDialogOpen}
        closeDeleteDialog={vm.closeDeleteDialog}
        confirmDeletePreset={vm.confirmDeletePreset}
        isDeleting={vm.isDeleting}
        isCreatePickerOpen={vm.isCreatePickerOpen}
        setIsCreatePickerOpen={vm.setIsCreatePickerOpen}
        importableEntities={vm.importableEntities}
        isCatalogLoading={vm.isCatalogLoading}
        entityFilter={vm.entityFilter}
        launchCreateStudio={vm.launchCreateStudio}
        activeStudioPreset={vm.activeStudioPreset}
        setActiveStudioPreset={vm.setActiveStudioPreset}
        createStudioEntityKey={vm.createStudioEntityKey}
        setCreateStudioEntityKey={vm.setCreateStudioEntityKey}
        onRefresh={vm.refetch}
      />
    </>
  );
}
