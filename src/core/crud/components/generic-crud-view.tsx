/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/exhaustive-deps, unused-imports/no-unused-vars */
/**
 * GenericCrudView - A fully generic, reusable CRUD component
 *
 * This component provides a complete CRUD interface with the following features:
 * - Automatic table generation with sorting and pagination
 * - Generic form handling for create/edit operations
 * - Flexible action system (individual, bulk, and custom actions)
 * - Confirmation dialogs with localization support
 * - Error handling and loading states
 * - Responsive design with mobile support
 * - Full accessibility compliance
 *
 * @author Seif
 * @version 2.0.0
 * @since 1.0.0
 */
"use client";

import { useCrudFormFields } from "../hooks/useCrudFormFields";
import { usePathname } from "@core/routing/navigation";
import { Button } from "@core/ui/button";
import { CrudSummaryPanel, isStatGridItemsArray } from "./crud-summary-panel";
import { Input } from "@core/ui/input";
import { crudImportRows } from "../crud-import";
import { downloadBlobFile } from "@core/common/file-download";
import { CrudOperationalInspector } from "../views/CrudOperationalInspector";
import { crudTableDefaults, crudTableRows } from "../crudTableOptions";
import { resolveCrudQuery, resolveCrudSorting } from "../resolveCrudQuery";
import { useCrudInspector } from "../hooks/useCrudInspector";
import { Alert, AlertDescription } from "@core/ui/alert";
import type { StatGridItem, StatGridProps } from "@core/ui/stat-card";
import { CrudViewSwitcher } from "./crud-view-switcher";
import { CrudSavedViewsMenu } from "./crud-saved-views-menu";
import {
  CrudStatusTabs,
  type CrudStatusTabItem,
  type CrudStatusTabTone,
  type CrudStatusTabVariant,
} from "./crud-status-tabs";
import { CrudDetailDrawer } from "./crud-detail-drawer";
import type {
  CrudColumnPriority,
  CrudColumnAlign,
  CrudTableDensity,
  CrudSavedView,
  CrudDetailDrawerHelpers,
  CrudSortDirection,
} from "../types";
import { CrudFormDialogs } from "./crud-form-dialogs";
import { DataExchangeToolbarActions } from "@core/data-exchange";
import { GenericForm } from "@core/ui/forms/generic-form";
import { LoadingRegion, QueryUiStateFrame } from "@core/ui/loading-region";
import { KanbanSkeleton } from "@core/ui/skeleton-composites";
import { ErrorMessage } from "@core/ui/error-message";
import { EmptyState } from "@core/ui/empty-state";
import { CrudPageHeader } from "./crud-page-header";

import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useCrudSavedViews } from "../hooks/useCrudSavedViews";
import { useCrudActions } from "../hooks/useCrudActions";
import { useCrudShortcuts, useCrudViewMode } from "../hooks/useCrudViewMode";
import { cn, resolveIntlLocale } from "@core/common/utils";
import { CrudWorkspaceToolbar, useCrudToolbarSearch } from "./crud-workspace-toolbar";
import type { CrudAction, CrudViewMode } from "../crud-columns-actions";
import type { GenericCrudViewProps } from "./generic-crud-view-props";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { useCallback, useMemo, memo, useState, useRef } from "react";
import {
  Plus,
  Inbox,
  Lock,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  BarChart3,
  Settings2,
} from "lucide-react";
import { submitCrudUpdate } from "../submitCrudForm";
import { useCrudAccess } from "../hooks/useCrudAccess";
import { useCrudColumns } from "../hooks/useCrudColumns";
import {
  GenericWorkflowKanban,
  type WorkflowKanbanConfig,
  type WorkflowKanbanStageConfig,
  type DropEvaluationResult,
  type DropState,
  type CardDensity,
  type SwimlaneMode,
} from "../kanban";
import {
  CrudCardGridSection,
  CrudSplitPaneSection,
  CrudCalendarSection,
  type CrudCalendarLayout,
} from "../views";
import {
  TanStackCrudTable,
  buildAuthorizedDataGridExport,
  isPresentationModeMenuAction,
  type DataGridBulkAction,
  type TanStackCrudTableProps,
  type TanStackCrudTablePagination,
} from "../table";
import {
  RecordDisplayPreferencesPanel,
  RecordExperienceHost,
  useSyncedRecordDisplayPreferences,
  type RecordEditMode,
  type RecordExperienceCapability,
  type RecordHostIntent,
  type RecordViewMode,
} from "@core/record-experience";

export { KpiCompactStrip, type KpiCompactStripProps } from "./kpi-compact-strip";
export type {
  WorkflowKanbanConfig,
  WorkflowKanbanStageConfig,
  DropEvaluationResult,
  DropState,
  CardDensity,
  SwimlaneMode,
  CrudCalendarLayout,
  CrudStatusTabItem,
  CrudStatusTabTone,
  CrudStatusTabVariant,
  CrudColumnPriority,
  CrudColumnAlign,
  CrudTableDensity,
  CrudSavedView,
  CrudDetailDrawerHelpers,
  CrudSortDirection,
  StatGridItem,
  StatGridProps,
  TanStackCrudTableProps,
  TanStackCrudTablePagination,
};
export {
  GenericWorkflowKanban,
  TanStackCrudTable,
  CrudStatusTabs,
  CrudDetailDrawer,
  CrudCardGridSection,
  CrudSplitPaneSection,
  CrudCalendarSection,
};

/**
 * Derives a stable DataGrid persistence identifier from explicit `tableId` or
 * the active route pathname and entity/title label.
 */
export function resolveCrudTableId(options: {
  tableId?: string;
  pathname?: string | null;
  entityName?: string;
  title?: string;
}): string {
  if (options.tableId) {
    return options.tableId;
  }
  const pathPart = options.pathname ?? "";
  const entityPart = options.entityName || options.title || "default";
  return `${pathPart}:${entityPart}`;
}

// Preserve the existing component and @core/crud import paths.
export type {
  CrudViewMode,
  CrudFormSurface,
  CrudLayoutPreset,
  CrudColumn,
  CrudAction,
  BulkAction,
  CustomAction,
  CrudPermissions,
  SearchConfig,
  PaginationConfig,
  KanbanColumnConfig,
} from "../crud-columns-actions";
export type { CrudRecordExperienceConfig, CrudConfig, GenericCrudConfig } from "../crud-config";

function GenericCrudViewInner<T>(props: GenericCrudViewProps<T>) {
  const {
    title: propTitle,
    subtitle: propSubtitle,
    columns: propColumns,
    actions: propActions,
    createFields: propCreateFields,
    editFields: propEditFields,
    viewModel,
    config,
    onCreateClick,
    emptyState,
  } = props;
  const pathname = usePathname();
  const { t, language } = useCrudI18n();
  const intlLocale = resolveIntlLocale(language ?? "en");

  const feedback = useEnhancedToast();
  const { operationSuccess, operationError } = feedback;
  const {
    actionConfirmation,
    handleDelete,
    handleBulkAction,
    handleCustomAction,
    handleIndividualAction,
    handleCreateClick,
  } = useCrudActions<T>({ viewModel, config, onCreateClick, feedback, t });

  // Use config if provided, otherwise use direct props (backward compatibility)
  const title = (config?.titleKey ? t(config.titleKey) : propTitle) || "";
  const subtitle =
    config?.customSubtitle || (config?.subtitleKey ? t(config.subtitleKey) : propSubtitle) || "";
  // The modal copy names ONE record, so it prefers the singular item type a
  // module declares and only falls back to the (usually plural) page title.
  const entity = config?.itemTypeKey ? t(config.itemTypeKey) : title;
  const { columns, isFieldRestricted, effectiveIsFieldRestricted } = useCrudColumns<T>(
    config,
    propColumns,
    viewModel.items,
  );

  // Wrap actions to use the generic individual action handler
  const rawActions = config?.getActions
    ? config.getActions(viewModel, t, handleDelete)
    : propActions;

  const recordExperienceConfig = config?.recordExperience;
  const [detailDrawerItem, setDetailDrawerItem] = useState<T | null>(null);
  const [recordPrefsOpen, setRecordPrefsOpen] = useState(false);
  const [recordHostIntent, setRecordHostIntent] = useState<RecordHostIntent>("view");
  const lastActivatedTriggerRef = useRef<HTMLElement | null>(null);
  const activeDetailDrawerItem = useMemo(() => {
    if (!detailDrawerItem) return null;
    const targetId = (detailDrawerItem as any)?.id;
    if (targetId == null) return detailDrawerItem;
    return (
      (viewModel.items || []).find((row: any) => String(row?.id) === String(targetId)) ??
      detailDrawerItem
    );
  }, [detailDrawerItem, viewModel.items]);
  const closeDetailDrawer = useCallback(() => {
    setDetailDrawerItem(null);
    setRecordHostIntent("view");
  }, []);
  const { dialogFields, resolveHostFields, canDefineEditFields } = useCrudFormFields<T>({
    config,
    propCreateFields,
    propEditFields,
    model: viewModel,
    hostRecord: recordExperienceConfig ? activeDetailDrawerItem : null,
    intent: recordHostIntent,
    isFieldRestricted,
    effectiveIsFieldRestricted,
  });
  const { customFieldsForEdit } = dialogFields;

  const { pagination, search } = resolveCrudQuery(props, viewModel);

  const {
    effectivePermissions,
    showAddButton,
    permittedRowActions,
    permittedBulkActions,
    permittedCustomActions,
  } = useCrudAccess<T>(config, rawActions, handleDelete);
  const actions = permittedRowActions?.map((action) => ({
    ...action,
    onClick:
      action.onClick === handleDelete
        ? handleDelete
        : (item: T) => handleIndividualAction(action, item),
  }));

  const wrappedTableBulkActions: DataGridBulkAction[] = permittedBulkActions.map((action) => ({
    ...action,
    confirmationHandledByHost: true,
    onClick: (selectedIds: string[]) => handleBulkAction(action, selectedIds),
  }));

  const fallbackSearchInputRef = useRef<HTMLInputElement | null>(null);
  const activeSearchInputRef = search?.inputRef ?? fallbackSearchInputRef;
  const {
    tableDensityOverride,
    setTableDensityOverride,
    activeSavedView,
    handleSelectSavedView,
    selectById,
    isClientSideSorting,
  } = useCrudSavedViews(config, viewModel);
  const {
    activeViewMode,
    setActiveViewMode,
    isTableViewMode,
    isTableFocusMode,
    setIsTableFocusMode,
    availableViewModes,
    isIntegratedToolbar,
    effectiveViewSwitchPosition,
    showToolbarViewSwitcher,
  } = useCrudViewMode(config);
  const toolbarSearch = useCrudToolbarSearch(
    search,
    isIntegratedToolbar && effectivePermissions.canView,
    config?.searchConfig?.debounceMs,
  );

  const recordExperienceRowHref = props.getRowHref ?? config?.getRowHref;
  const hasFullPageRecordTarget = Boolean(
    recordExperienceConfig?.onNavigateFullPage ||
    recordExperienceRowHref ||
    recordExperienceConfig?.capability?.getCanonicalHref,
  );
  const resolvedRecordCapability = useMemo<RecordExperienceCapability>(() => {
    const defaultViewModes: RecordViewMode[] = hasFullPageRecordTarget
      ? ["side_sheet", "split_view", "dialog", "expanded_row", "full_page"]
      : ["side_sheet", "split_view", "dialog", "expanded_row"];
    const defaultEditModes: RecordEditMode[] = hasFullPageRecordTarget
      ? ["side_sheet", "dialog", "full_page"]
      : ["side_sheet", "dialog"];
    return {
      registryKey: recordExperienceConfig?.registryKey ?? config?.resource ?? "generic.crud",
      allowedViewModes: defaultViewModes,
      allowedEditModes: defaultEditModes,
      domainDefaultView: "side_sheet",
      domainDefaultEdit: "dialog",
      ...(recordExperienceRowHref
        ? {
            getCanonicalHref: (recordId: string) =>
              recordExperienceRowHref({ id: recordId } as unknown as T) ?? "",
          }
        : {}),
      ...(recordExperienceConfig?.capability ?? {}),
    };
  }, [
    config?.resource,
    hasFullPageRecordTarget,
    recordExperienceConfig?.capability,
    recordExperienceConfig?.registryKey,
    recordExperienceRowHref,
  ]);
  const syncedRecordPrefs = useSyncedRecordDisplayPreferences({
    capability: resolvedRecordCapability,
    containerWidth: recordExperienceConfig?.containerWidthOverride ?? 1280,
    enabled: Boolean(recordExperienceConfig),
  });
  const openRecordForView = useCallback((row: T) => {
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      lastActivatedTriggerRef.current = document.activeElement;
    }
    setRecordHostIntent("view");
    setDetailDrawerItem(row);
  }, []);

  const initialSummaryCollapsed =
    props.defaultSummaryCollapsed ??
    config?.defaultSummaryCollapsed ??
    config?.defaultKpiCollapsed ??
    false;
  const [summaryCollapsed, setSummaryCollapsed] = useState<boolean>(
    Boolean(initialSummaryCollapsed),
  );
  const onKpiCollapsedChange = config?.onKpiCollapsedChange;
  const handleSummaryCollapsedChange = useCallback(
    (nextCollapsed: boolean) => {
      setSummaryCollapsed(nextCollapsed);
      onKpiCollapsedChange?.(nextCollapsed);
    },
    [onKpiCollapsedChange],
  );

  const isEmbeddedSurface = Boolean(config?.embedded);
  const [isDataExchangeOpen, setIsDataExchangeOpen] = useState(false);
  const anyModalOpen =
    viewModel.isCreateModalOpen ||
    viewModel.isEditModalOpen ||
    viewModel.viewModalOpen ||
    Boolean(activeDetailDrawerItem) ||
    isDataExchangeOpen;

  const refresh = useCallback(() => viewModel.refresh(), [viewModel]);
  useCrudShortcuts({
    enabled: effectivePermissions.canView && !isEmbeddedSurface && !anyModalOpen,
    canAdd: showAddButton,
    searchRef: activeSearchInputRef,
    onCreate: handleCreateClick,
    onRefresh: refresh,
  });
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const {
    splitSelectedId,
    setSplitSelectedId,
    isBelowLg,
    isOperationalSplit,
    handleOperationalRowClick,
    handleClearOperationalSelection,
    explicitSelectedSplitItem,
    desktopInspectorItem,
    selectedRowId,
  } = useCrudInspector<T>(config, viewModel.items);

  const resourceName = config?.resource;
  const handleCsvExport = useCallback(() => {
    const items: any[] = viewModel.items || [];
    const { csvBlob } = buildAuthorizedDataGridExport({
      rows: items,
      columns,
      isRestricted: effectiveIsFieldRestricted,
      selectedIds: viewModel.selectedItems,
    });
    downloadBlobFile(csvBlob, `${resourceName || "records"}-export.csv`);
  }, [viewModel.items, viewModel.selectedItems, columns, effectiveIsFieldRestricted, resourceName]);

  const handleCsvImportFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !viewModel.createItem) return;
      try {
        const text = await file.text();
        let imported = false;
        for (const payload of crudImportRows(text, columns)) {
          await viewModel.createItem(payload);
          imported = true;
        }
        if (!imported) return;
        await viewModel.refreshItems?.();
        operationSuccess?.(t("common.success") || "CSV imported");
      } catch (err: any) {
        operationError?.(err?.message || "CSV import failed");
      } finally {
        e.target.value = "";
      }
    },
    [columns, viewModel, operationSuccess, operationError, t],
  );

  // `canView` is documented as "if false, entire view is hidden" but was
  // computed and never read, so a module that declared it got no enforcement
  // at all. It is enforced here, above every other branch — a user without
  // read permission must not see the list, its count, or its empty state.
  if (!effectivePermissions.canView) {
    return (
      <EmptyState
        icon={Lock}
        title={t("notAuthorized.title")}
        description={t("notAuthorized.description")}
      />
    );
  }

  // These two early returns replace the ENTIRE view — including any open
  // modal, which is then unmounted mid-edit. That is reachable: a tenant whose
  // list is empty (exactly the person clicking "Add") hits `items.length === 0`
  // the moment a refetch starts with no cached previous data, and the create
  // form vanishes while they are typing in it. Suppressing them while a dialog
  // is open keeps the dialog mounted; the list underneath is not what the user
  // is looking at anyway.
  //
  // Still outstanding: both branches discard the page header, search and
  // pagination rather than rendering a skeleton in place. That is a layout
  // change too large to make safely here and is tracked separately.
  const resolvedTableId = resolveCrudTableId({
    tableId: props.tableId ?? config?.tableId,
    pathname: pathname ?? (typeof window !== "undefined" ? window.location.pathname : ""),
    entityName: config?.entityName,
    title,
  });

  const effectiveSummaryContent = props.summaryContent ?? config?.summaryContent;

  const isInitialLoading = Boolean(viewModel.loading && (viewModel.items?.length ?? 0) === 0);
  const isBackgroundRefreshing = Boolean(viewModel.loading && (viewModel.items?.length ?? 0) > 0);

  if (viewModel.error && viewModel.items.length === 0 && !anyModalOpen) {
    return <ErrorMessage message={viewModel.error} onRetry={viewModel.refresh} />;
  }

  const hasStatusTabs = Boolean(config?.statusTabs && config.statusTabs.length > 0);
  const hasSavedViews = Boolean(config?.savedViews && config.savedViews.length > 0);
  const renderSavedViewsAsTabs =
    !hasStatusTabs && hasSavedViews && config?.statusTabsVariant === "underline";
  const hasUnderlineTabsRow = hasStatusTabs
    ? (config?.statusTabsVariant ?? "pills") === "underline"
    : renderSavedViewsAsTabs;

  const switcherProps = {
    availableViewModes,
    activeViewMode,
    setActiveViewMode,
    hasUnderlineTabsRow,
    isIntegratedToolbar,
    t,
  };
  const mobileViewSwitcherNode =
    availableViewModes.length > 1 ? <CrudViewSwitcher {...switcherProps} mobile /> : null;

  const effectiveDataExchange =
    config?.dataExchange ??
    (config?.entityTypeKey ? { entityKey: config.entityTypeKey } : undefined);

  const dataExchangeActions = effectiveDataExchange ? (
    <DataExchangeToolbarActions
      entityKey={effectiveDataExchange.entityKey}
      enableMultiSheetMigration={effectiveDataExchange.enableMultiSheetMigration}
      multiSheetEntityKeys={effectiveDataExchange.multiSheetEntityKeys}
      activeSearch={effectiveDataExchange.activeSearch ?? viewModel.searchValue}
      activeFilters={effectiveDataExchange.activeFilters}
      onImportComplete={() => viewModel.refresh()}
      onOverlayOpenChange={setIsDataExchangeOpen}
    />
  ) : null;

  const hasCompactKpiStrip = Boolean(
    config?.kpiCards && config.kpiStyle === "compact" && isStatGridItemsArray(config.kpiCards),
  );
  const hasSummaryContent = Boolean(effectiveSummaryContent);
  const isSummaryCollapsible = Boolean(
    config?.kpiCollapsible ||
    config?.defaultSummaryCollapsed !== undefined ||
    props.defaultSummaryCollapsed !== undefined ||
    hasSummaryContent,
  );
  const hostSummaryToggleInTabs =
    (hasCompactKpiStrip || hasSummaryContent) && isSummaryCollapsible && hasUnderlineTabsRow;

  const createSavedViewButton = config?.onCreateSavedView ? (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={config.onCreateSavedView}
      aria-label={t("crud.savedViews.create", { defaultValue: "Save current view" })}
      title={t("crud.savedViews.create", { defaultValue: "Save current view" })}
      data-testid="crud-create-saved-view"
      className="h-7 w-7 shrink-0 text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
    >
      <Plus className="size-3.5" aria-hidden="true" />
    </Button>
  ) : undefined;

  const savedMenuProps = {
    views: config?.savedViews,
    onCreate: config?.onCreateSavedView,
    onManage: config?.onManageSavedViews,
    activeSavedView,
    handleSelectSavedView,
    t,
    isInitialLoading,
    intlLocale,
  };

  const savedViewsUnderlineMenuNode =
    hasUnderlineTabsRow &&
    !renderSavedViewsAsTabs &&
    (hasSavedViews || Boolean(config?.onCreateSavedView) || Boolean(config?.onManageSavedViews)) ? (
      <CrudSavedViewsMenu {...savedMenuProps} placement="tabs" />
    ) : null;

  const underlineTrailingAction = (() => {
    const showSummaryToggle = hostSummaryToggleInTabs && summaryCollapsed;
    const trailingSavedViews =
      savedViewsUnderlineMenuNode ?? (renderSavedViewsAsTabs ? createSavedViewButton : undefined);
    if (!showSummaryToggle && !trailingSavedViews) return undefined;
    return (
      <div className="flex items-center gap-1">
        {showSummaryToggle && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="crud-summary-toggle"
            aria-expanded={false}
            onClick={() => handleSummaryCollapsedChange(false)}
            className="h-7 gap-1.5 px-2 text-xs font-medium text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
          >
            <BarChart3 className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.kpi.summary", { defaultValue: "Summary" })}</span>
            <ChevronDown className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
          </Button>
        )}
        {trailingSavedViews}
      </div>
    );
  })();

  const underlineMobileTrailingAction = (() => {
    const showMobileSummary = hostSummaryToggleInTabs;
    if (!showMobileSummary && !mobileViewSwitcherNode) return undefined;
    return (
      <>
        {showMobileSummary && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="crud-mobile-summary-toggle"
            aria-expanded={!summaryCollapsed}
            aria-label={t("crud.kpi.summary", { defaultValue: "Summary" })}
            onClick={() => handleSummaryCollapsedChange(!summaryCollapsed)}
            className={cn(
              "h-9 w-9 shrink-0 p-0 border-nx-line bg-nx-surface text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink",
              !summaryCollapsed && "border-nx-accent bg-nx-accent-wash text-nx-accent",
            )}
          >
            <BarChart3 className="size-4" aria-hidden="true" />
          </Button>
        )}
        {mobileViewSwitcherNode}
      </>
    );
  })();

  const savedViewSelectorNode =
    hasSavedViews && !hasUnderlineTabsRow ? (
      <CrudSavedViewsMenu {...savedMenuProps} placement="toolbar" />
    ) : null;

  const ownsBulkBarInTable = isIntegratedToolbar && isTableViewMode;

  const showToolbarDataExchange = Boolean(
    config?.hidePageHeader && effectiveDataExchange && !effectiveDataExchange.hideToolbarActions,
  );
  const renderRowActionButtons = (row: any) => {
    if (config?.renderActions) {
      return config.renderActions(row as T);
    }
    if (!actions || actions.length === 0) return null;
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {actions
          .filter((a) => !a.show || a.show(row))
          .map((action, idx) => (
            <Button
              key={idx}
              variant={action.variant === "destructive" ? "destructive" : "outline"}
              size="sm"
              disabled={action.loading || action.disabled?.(row)}
              onClick={() => action.onClick?.(row)}
            >
              {action.label}
            </Button>
          ))}
      </div>
    );
  };

  return (
    // The settings-driven rhythm rides the ONE --spacing-unit the applicator
    // writes — the per-size space-y switch collapsed into it.
    <div
      className="flex min-w-0 flex-col"
      style={{
        gap:
          isIntegratedToolbar || config?.kpiStyle === "compact"
            ? "calc(var(--spacing-unit) * 1.25)"
            : "calc(var(--spacing-unit) * 1.5)",
      }}
    >
      {/* Hidden CSV file input when CSV import is enabled */}
      {config?.bulkOptions?.enableCsvImport && effectivePermissions.canCreate && (
        <Input
          ref={csvInputRef}
          type="file"
          accept=".csv,text/csv"
          tabIndex={-1}
          aria-label={t("common.importCsv", { defaultValue: "Import CSV" })}
          className="hidden"
          onChange={handleCsvImportFile}
        />
      )}

      {!config?.hidePageHeader && !isEmbeddedSurface && !isTableFocusMode && (
        <CrudPageHeader
          title={title}
          subtitle={subtitle}
          config={config}
          viewModel={viewModel}
          ownsBulkBarInTable={ownsBulkBarInTable}
          canCreate={effectivePermissions.canCreate}
          showAddButton={showAddButton}
          permittedCustomActions={permittedCustomActions}
          permittedBulkActions={permittedBulkActions}
          handleBulkAction={handleBulkAction}
          handleCustomAction={handleCustomAction}
          handleCreateClick={handleCreateClick}
          handleCsvExport={handleCsvExport}
          onImport={() => csvInputRef.current?.click()}
        >
          {(effectiveViewSwitchPosition === "header" || effectiveViewSwitchPosition === "both") && (
            <CrudViewSwitcher {...switcherProps} />
          )}
          {effectiveDataExchange &&
            !effectiveDataExchange.hideToolbarActions &&
            dataExchangeActions}
        </CrudPageHeader>
      )}

      {/* Legacy View Switcher & Toolbar (preserved when integratedToolbar is not active) */}
      {!isIntegratedToolbar &&
        ((config?.hidePageHeader &&
          (availableViewModes.length > 1 ||
            (effectiveDataExchange && !effectiveDataExchange.hideToolbarActions))) ||
          config?.toolbarContent ||
          savedViewSelectorNode ||
          effectiveViewSwitchPosition === "toolbar" ||
          effectiveViewSwitchPosition === "both") && (
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0 basis-full sm:basis-auto sm:flex-1">
              {savedViewSelectorNode}
              {config?.toolbarContent}
            </div>
            {showToolbarDataExchange && (
              <div className="flex items-center gap-2 sm:ms-auto">{dataExchangeActions}</div>
            )}
            {(effectiveViewSwitchPosition === "toolbar" ||
              effectiveViewSwitchPosition === "both") && (
              <CrudViewSwitcher {...switcherProps} className="max-w-full sm:ms-auto" />
            )}
          </div>
        )}

      {/* Custom header content */}
      {config?.customHeaderContent && !isTableFocusMode && (
        <div className={isIntegratedToolbar ? undefined : "mb-6"}>{config.customHeaderContent}</div>
      )}

      {/* Optional KPI summary strip or custom collapsible Summary panel */}
      {(hasSummaryContent || config?.kpiCards) && !isTableFocusMode && (
        <CrudSummaryPanel
          content={effectiveSummaryContent}
          kpiCards={config?.kpiCards}
          kpiStyle={config?.kpiStyle}
          loading={isInitialLoading}
          collapsible={isSummaryCollapsible}
          defaultCollapsed={initialSummaryCollapsed}
          collapsed={summaryCollapsed}
          onCollapsedChange={handleSummaryCollapsedChange}
          hostToggleInTabs={hostSummaryToggleInTabs}
          t={t}
        />
      )}

      {/* Optional counted status filter tabs or underline saved views */}
      {!isTableFocusMode && hasStatusTabs ? (
        <CrudStatusTabs
          tabs={config!.statusTabs!}
          loading={isInitialLoading}
          activeKey={config!.activeStatusTab ?? config!.statusTabs![0].key}
          onChange={(key) => config!.onStatusTabChange?.(key)}
          variant={config?.statusTabsVariant ?? "pills"}
          trailingAction={
            hasUnderlineTabsRow
              ? underlineTrailingAction
              : !hasSavedViews
                ? createSavedViewButton
                : undefined
          }
          mobileTrailingAction={hasUnderlineTabsRow ? underlineMobileTrailingAction : undefined}
          onCreateSavedView={config?.onCreateSavedView}
          onManageSavedViews={config?.onManageSavedViews}
        />
      ) : !isTableFocusMode && renderSavedViewsAsTabs && activeSavedView && config?.savedViews ? (
        <CrudStatusTabs
          tabs={config.savedViews.map((view) => ({
            key: view.id,
            label: view.label,
            count: view.count,
          }))}
          loading={isInitialLoading}
          activeKey={activeSavedView.id}
          onChange={selectById}
          variant="underline"
          trailingAction={underlineTrailingAction}
          mobileTrailingAction={underlineMobileTrailingAction}
          onCreateSavedView={config?.onCreateSavedView}
          onManageSavedViews={config?.onManageSavedViews}
        />
      ) : null}

      {isIntegratedToolbar && !isTableViewMode && (
        <CrudWorkspaceToolbar
          search={toolbarSearch}
          activeSearchInputRef={activeSearchInputRef}
          savedViewSelectorNode={savedViewSelectorNode}
          content={config?.toolbarContent}
          exchange={showToolbarDataExchange ? dataExchangeActions : null}
          switcher={
            showToolbarViewSwitcher ? (
              <CrudViewSwitcher {...switcherProps} className="max-w-full" />
            ) : null
          }
        />
      )}

      {/* Non-destructive error banner when background refresh fails while existing items remain visible */}
      {viewModel.error && viewModel.items.length > 0 && (
        <Alert variant="destructive" className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <AlertDescription className="text-sm">{viewModel.error}</AlertDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={viewModel.refresh}
            className="shrink-0"
          >
            <RefreshCw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {t("common.retry", { defaultValue: "Retry" })}
          </Button>
        </Alert>
      )}

      {(() => {
        const activeViewBody =
          activeViewMode === "CardGrid" ? (
            <CrudCardGridSection<T>
              items={viewModel.items || []}
              columns={columns}
              loading={isInitialLoading}
              renderCardGridItem={config?.renderCardGridItem}
              renderRowActionButtons={renderRowActionButtons}
              cardGridClassName={config?.cardGridClassName}
              getCardClassName={config?.getCardClassName}
              emptyState={emptyState}
              emptyLabel={t("common.noData")}
            />
          ) : activeViewMode === "Kanban" ? (
            config?.customKanbanContent ? (
              isInitialLoading ? (
                <LoadingRegion loading={true} testId="crud-kanban-loading">
                  <KanbanSkeleton />
                </LoadingRegion>
              ) : (
                <>{config.customKanbanContent}</>
              )
            ) : config?.workflowKanbanConfig ? (
              <GenericWorkflowKanban
                config={
                  isIntegratedToolbar
                    ? {
                        ...config.workflowKanbanConfig,
                        hideToolbar: true,
                      }
                    : config.workflowKanbanConfig
                }
                items={viewModel.items || []}
                loading={isInitialLoading}
                renderRowActionButtons={renderRowActionButtons}
                columns={columns}
                emptyState={emptyState}
                emptyLabel={t("common.noData")}
              />
            ) : (
              (() => {
                const groupKey =
                  config?.kanbanGroupField ||
                  columns.find((c) => /status|state|stage|phase|category|type/i.test(c.key))?.key ||
                  columns[0]?.key ||
                  "status";

                const legacyStages: WorkflowKanbanStageConfig[] =
                  config?.kanbanColumns && config.kanbanColumns.length > 0
                    ? config.kanbanColumns.map((col) => ({
                        stageKey: col.value,
                        label: col.label,
                        colorClass: col.colorClass,
                        swatchClass: col.dotClass,
                        headerClass: col.headerClass,
                        columnClass: col.columnClass,
                        icon: col.icon,
                        headerSummary: col.summary as any,
                      }))
                    : Array.from(
                        new Set(
                          (viewModel.items || []).map((item: any) => {
                            const raw = item?.[groupKey];
                            return raw === null || raw === undefined || raw === ""
                              ? "Unassigned"
                              : String(raw);
                          }),
                        ),
                      ).map((key) => ({
                        stageKey: String(key),
                        label: String(key),
                      }));

                const legacyKanbanConfig: WorkflowKanbanConfig<any> = {
                  stages:
                    legacyStages.length > 0 ? legacyStages : [{ stageKey: "All", label: "All" }],
                  stageField: groupKey,
                  onMoveItem: (item: any, targetStageKey: string) => {
                    if (config?.onKanbanItemMove) {
                      config.onKanbanItemMove(item, targetStageKey);
                    }
                  },
                  renderCard: config?.renderKanbanCard as any,
                  getItemDisplayName: config?.getItemDisplayName as any,
                  ...(isIntegratedToolbar ? { hideToolbar: true } : {}),
                };

                return (
                  <GenericWorkflowKanban
                    config={legacyKanbanConfig}
                    items={viewModel.items || []}
                    loading={isInitialLoading}
                    renderRowActionButtons={renderRowActionButtons}
                    columns={columns}
                    emptyState={emptyState}
                    emptyLabel={t("common.noData")}
                  />
                );
              })()
            )
          ) : activeViewMode === "Calendar" ? (
            <CrudCalendarSection<T>
              items={viewModel.items || []}
              columns={columns}
              loading={isInitialLoading}
              calendarDateField={config?.calendarDateField}
              calendarGroupFormatter={config?.calendarGroupFormatter}
              renderCalendarItem={config?.renderCalendarItem}
              renderRowActionButtons={renderRowActionButtons}
              emptyState={emptyState}
              emptyLabel={t("common.noData")}
              calendarLayout={config?.calendarLayout}
              calendarMonth={config?.calendarMonth}
              onCalendarMonthChange={config?.onCalendarMonthChange}
              timeZone={config?.calendarTimeZone}
            />
          ) : activeViewMode === "SplitPane" ? (
            <CrudSplitPaneSection
              items={viewModel.items || []}
              columns={columns}
              selectedId={splitSelectedId}
              onSelectId={setSplitSelectedId}
              loading={isInitialLoading}
              renderSplitListItem={config?.renderSplitListItem as any}
              renderSplitDetail={config?.renderSplitDetail as any}
              renderRowActionButtons={renderRowActionButtons}
              getItemDisplayName={config?.getItemDisplayName as any}
              defaultTitle={title}
              emptyState={emptyState}
              emptyLabel={t("common.noData")}
            />
          ) : (
            (() => {
              const tableColumns =
                isOperationalSplit && !isBelowLg
                  ? columns.filter((col) => !col.hideWhenSplit)
                  : columns;

              const hasPriorityTiers = columns.some(
                (col) => Boolean(col.priority) || Boolean(col.defaultHidden),
              );
              const integratedLeadingNode =
                isIntegratedToolbar && (savedViewSelectorNode || config?.toolbarContent) ? (
                  <>
                    {savedViewSelectorNode}
                    {config?.toolbarContent}
                  </>
                ) : undefined;
              const integratedTrailingNode =
                isIntegratedToolbar &&
                (showToolbarDataExchange || showToolbarViewSwitcher || recordExperienceConfig) ? (
                  <>
                    {showToolbarDataExchange && dataExchangeActions}
                    {recordExperienceConfig && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        data-testid="crud-record-display-trigger"
                        onClick={() => setRecordPrefsOpen(true)}
                        className="h-8 gap-1.5 text-xs"
                      >
                        <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {t("recordExperience.toolbarTrigger", { defaultValue: "Record display" })}
                        </span>
                      </Button>
                    )}
                    {showToolbarViewSwitcher && (
                      <CrudViewSwitcher {...switcherProps} className="max-w-full" />
                    )}
                  </>
                ) : undefined;

              const customTableProps = config?.customTableProps;
              const integratedTableProps = crudTableDefaults<T>({
                props,
                model: viewModel,
                leading: integratedLeadingNode,
                trailing: integratedTrailingNode,
                density: tableDensityOverride,
                onDensityChange: setTableDensityOverride,
                focusMode: isTableFocusMode,
                onFocusModeChange: setIsTableFocusMode,
                onExport: handleCsvExport,
                hasPriorityTiers,
                ownsBulkBar: ownsBulkBarInTable,
                bulkActions: wrappedTableBulkActions,
              });
              const { activate, ...rowOptions } = crudTableRows<T>({
                props,
                selectedRowId,
                drawerItem: activeDetailDrawerItem,
              });

              const tableElement = (
                <TanStackCrudTable
                  data={viewModel.items}
                  columns={tableColumns}
                  resource={config?.resource}
                  actions={
                    recordExperienceConfig
                      ? [
                          ...(actions ?? []).filter(
                            (action) => !isPresentationModeMenuAction(action),
                          ),
                          ...((actions ?? []).some(
                            (action) => action.label === "View details" || action.isView,
                          )
                            ? []
                            : [
                                {
                                  label: t("recordExperience.actions.viewDetails", {
                                    defaultValue: "View details",
                                  }),
                                  onClick: (row: T) => openRecordForView(row),
                                  show: () => true,
                                },
                              ]),
                        ]
                      : actions
                  }
                  loading={isInitialLoading}
                  refreshing={isBackgroundRefreshing}
                  embeddedInLoadingRegion
                  selectable={config?.enableBulkActions === true}
                  selectedItems={viewModel.selectedItems}
                  onSelectionChange={
                    config?.enableBulkActions === true ? viewModel.setSelectedItems : undefined
                  }
                  pagination={pagination}
                  onSearch={search?.onChange}
                  searchValue={search?.value}
                  searchInputRef={search?.inputRef ?? activeSearchInputRef}
                  searchPlaceholder={search?.placeholder}
                  searchDebounceMs={config?.searchConfig?.debounceMs}
                  emptyMessage={
                    emptyState || <EmptyState bare icon={Inbox} title={t("common.noData")} />
                  }
                  stickyActions={config?.stickyActions}
                  renderActions={
                    config?.renderActions ? (row) => config.renderActions?.(row as T) : undefined
                  }
                  renderMobileCard={
                    config?.renderMobileCard
                      ? (row, rowActions) =>
                          config.renderMobileCard?.(
                            row as T,
                            rowActions as CrudAction<T>[] | undefined,
                          )
                      : undefined
                  }
                  {...integratedTableProps}
                  {...(customTableProps || {})}
                  tableId={customTableProps?.tableId ?? resolvedTableId}
                  {...rowOptions}
                  onRowClick={
                    activate
                      ? (row) =>
                          activate(row, {
                            selectRow: handleOperationalRowClick,
                            openRecord: openRecordForView,
                            openDrawer: setDetailDrawerItem,
                          })
                      : undefined
                  }
                  {...resolveCrudSorting(isClientSideSorting, customTableProps, viewModel)}
                />
              );

              if (!isOperationalSplit || (!viewModel.items?.length && !viewModel.loading)) {
                return tableElement;
              }

              return (
                <CrudOperationalInspector<T>
                  config={config}
                  title={title}
                  columns={columns}
                  desktopInspectorItem={desktopInspectorItem}
                  explicitSelectedSplitItem={explicitSelectedSplitItem}
                  isBelowLg={isBelowLg}
                  loading={viewModel.loading}
                  onClear={handleClearOperationalSelection}
                  renderRowActionButtons={renderRowActionButtons}
                >
                  {tableElement}
                </CrudOperationalInspector>
              );
            })()
          );

        const wrappedActiveViewBody = recordExperienceConfig ? (
          <RecordExperienceHost<T>
            collection={activeViewBody}
            activeRecord={activeDetailDrawerItem}
            activeRecordId={
              activeDetailDrawerItem ? String((activeDetailDrawerItem as any)?.id ?? "") : null
            }
            activeRecordTitle={
              activeDetailDrawerItem
                ? ((props.detailDrawerTitle ?? config?.detailDrawerTitle)?.(
                    activeDetailDrawerItem,
                  ) ??
                  config?.getItemDisplayName?.(activeDetailDrawerItem) ??
                  String(
                    (activeDetailDrawerItem as any)?.name ??
                      (activeDetailDrawerItem as any)?.title ??
                      (activeDetailDrawerItem as any)?.id ??
                      title,
                  ))
                : title
            }
            intent={recordHostIntent}
            capability={resolvedRecordCapability}
            preferences={syncedRecordPrefs.preferences}
            containerWidthOverride={recordExperienceConfig.containerWidthOverride}
            onRequestClose={closeDetailDrawer}
            onNavigateFullPage={recordExperienceConfig.onNavigateFullPage}
            returnFocusRef={lastActivatedTriggerRef}
            renderRecordContent={({ record, intent }) => {
              const effectiveRenderer = props.renderDetailDrawer ?? config?.renderDetailDrawer;
              const editAction = actions?.find((a) => a.isEdit);
              const canEditFromHost = Boolean(
                editAction ||
                (effectivePermissions.canUpdate &&
                  typeof viewModel?.updateItem === "function" &&
                  canDefineEditFields),
              );
              const handleHostEdit = canEditFromHost
                ? () => {
                    if (editAction?.onClick) {
                      closeDetailDrawer();
                      void editAction.onClick(record);
                    } else {
                      setRecordHostIntent("edit");
                    }
                  }
                : undefined;
              if (intent === "view" && effectiveRenderer) {
                return effectiveRenderer(record, {
                  close: closeDetailDrawer,
                  onEdit: handleHostEdit,
                });
              }
              const hostFields = resolveHostFields(record, intent);
              return (
                <GenericForm
                  fields={hostFields}
                  submitDisabled={Boolean(
                    intent === "edit" &&
                    config?.entityTypeKey &&
                    (!customFieldsForEdit.isReady || customFieldsForEdit.error),
                  )}
                  initialValues={
                    config?.editInitialValues
                      ? config.editInitialValues(record)
                      : (record as Record<string, any>)
                  }
                  onSubmit={async (data) => {
                    if (intent !== "edit") return;
                    const recordId = (record as any)?.id;
                    if (!recordId || typeof viewModel?.updateItem !== "function") return;
                    if (
                      config?.entityTypeKey &&
                      (!customFieldsForEdit.isReady || customFieldsForEdit.error)
                    ) {
                      return;
                    }
                    await submitCrudUpdate(viewModel, {
                      recordId,
                      data,
                      discovery: customFieldsForEdit,
                      entityTypeKey: config?.entityTypeKey,
                      isRestricted: (key) =>
                        effectiveIsFieldRestricted(key) || isFieldRestricted(key),
                      closeHost: closeDetailDrawer,
                    });
                  }}
                  onCancel={closeDetailDrawer}
                  readOnly={intent === "view"}
                />
              );
            }}
          />
        ) : (
          activeViewBody
        );

        if (isBackgroundRefreshing) {
          return (
            <QueryUiStateFrame
              state="background-refresh"
              skeleton={null}
              refreshingLabel={t("common.refreshing", { defaultValue: "Refreshing..." })}
            >
              {wrappedActiveViewBody}
            </QueryUiStateFrame>
          );
        }

        return wrappedActiveViewBody;
      })()}

      {/* Custom footer content */}
      {config?.customFooterContent && <div className="mt-6">{config.customFooterContent}</div>}

      <CrudFormDialogs<T>
        config={config}
        viewModel={viewModel}
        entity={entity}
        title={title}
        {...dialogFields}
        isFieldRestricted={isFieldRestricted}
      />

      {/* Right-Side Detail Inspector Drawer (desktop sm:max-w-lg / full-height < md) */}
      {(() => {
        if (recordExperienceConfig) return null;
        const effectiveRenderDetailDrawer = props.renderDetailDrawer ?? config?.renderDetailDrawer;
        if (!effectiveRenderDetailDrawer) return null;
        const effectiveDetailDrawerTitle = props.detailDrawerTitle ?? config?.detailDrawerTitle;
        const drawerItem = activeDetailDrawerItem;
        const drawerTitle = drawerItem
          ? (effectiveDetailDrawerTitle?.(drawerItem) ??
            config?.getItemDisplayName?.(drawerItem) ??
            String(
              (drawerItem as any)?.name ??
                (drawerItem as any)?.title ??
                (drawerItem as any)?.id ??
                title,
            ))
          : title;
        const drawerSubtitle =
          drawerItem && config?.detailDrawerSubtitle
            ? config.detailDrawerSubtitle(drawerItem)
            : undefined;
        const editAction = actions?.find((a) => a.isEdit);
        const canEditFromDrawer = Boolean(
          editAction ||
          (effectivePermissions.canUpdate &&
            typeof viewModel?.openEditModal === "function" &&
            canDefineEditFields),
        );
        const handleDrawerEdit =
          drawerItem && canEditFromDrawer
            ? () => {
                closeDetailDrawer();
                if (editAction?.onClick) {
                  void editAction.onClick(drawerItem);
                } else {
                  viewModel.openEditModal?.(drawerItem);
                }
              }
            : undefined;
        const drawerActions = actions?.filter((a) => !a.isEdit);

        return (
          <CrudDetailDrawer<T>
            open={Boolean(drawerItem)}
            onOpenChange={(nextOpen) => {
              if (!nextOpen) {
                closeDetailDrawer();
              }
            }}
            item={drawerItem}
            title={drawerTitle}
            subtitle={drawerSubtitle}
            actions={drawerActions}
            onEdit={handleDrawerEdit}
          >
            {drawerItem
              ? effectiveRenderDetailDrawer(drawerItem, {
                  close: closeDetailDrawer,
                  onEdit: handleDrawerEdit,
                })
              : null}
          </CrudDetailDrawer>
        );
      })()}

      {/* Scoped Table Preferences: Record display sheet (`SCRIPE-821` / `Amendment A`) */}
      {recordExperienceConfig && (
        <RecordDisplayPreferencesPanel
          scope="registry"
          asSheet
          open={recordPrefsOpen}
          onOpenChange={setRecordPrefsOpen}
          registryLabel={recordExperienceConfig.registryLabel ?? title}
          capability={resolvedRecordCapability}
          globalPreferences={syncedRecordPrefs.preferences.global}
          registryOverride={syncedRecordPrefs.registryOverride}
          onApplyRegistry={syncedRecordPrefs.applyRegistryOverride}
          onResetOverride={syncedRecordPrefs.resetOverride}
          isImpersonating={syncedRecordPrefs.isImpersonating}
        />
      )}

      {/* Professional confirmation dialog for delete and confirmed action operations */}
      <ConfirmationDialog
        open={actionConfirmation.isOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            actionConfirmation.cancel();
          }
        }}
        title={actionConfirmation.options.title || t("common.confirmAction")}
        description={actionConfirmation.options.description || t("common.deleteWarning")}
        confirmText={
          actionConfirmation.options.confirmButtonText ||
          (actionConfirmation.options.variant === "destructive"
            ? t("common.delete")
            : t("common.confirm"))
        }
        cancelText={t("common.cancel")}
        onConfirm={actionConfirmation.execute}
        onCancel={actionConfirmation.cancel}
        variant={actionConfirmation.options.variant || "default"}
        isLoading={actionConfirmation.isPending}
        preventAutoClose={true}
      />
    </div>
  );
}

// P1.4: Memoize to prevent re-renders when parent state changes
export const GenericCrudView = memo(GenericCrudViewInner) as typeof GenericCrudViewInner;
