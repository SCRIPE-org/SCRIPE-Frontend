import { useCallback, useState, type ComponentProps, type ReactNode } from "react";
import { Plus, BarChart3, ChevronDown } from "lucide-react";
import { Button } from "@core/ui/button";
import { cn } from "@core/common/utils";
import type { CrudConfig } from "../crud-config";
import { CrudSummaryPanel, isStatGridItemsArray } from "./crud-summary-panel";
import { CrudViewSwitcher } from "./crud-view-switcher";
import { CrudSavedViewsMenu } from "./crud-saved-views-menu";
import { CrudStatusTabs } from "./crud-status-tabs";

type SummaryConfig = Pick<
  CrudConfig<unknown>,
  | "statusTabs"
  | "statusTabsVariant"
  | "savedViews"
  | "defaultSummaryCollapsed"
  | "defaultKpiCollapsed"
  | "onKpiCollapsedChange"
  | "kpiStyle"
  | "kpiCards"
  | "kpiCollapsible"
  | "onCreateSavedView"
  | "onManageSavedViews"
  | "activeStatusTab"
  | "onStatusTabChange"
>;

export function getCrudTabLayout(config?: SummaryConfig) {
  const hasSavedViews = Boolean(config?.savedViews?.length);
  const hasUnderlineTabsRow =
    config?.statusTabsVariant === "underline" &&
    Boolean(config.statusTabs?.length || hasSavedViews);
  return { hasSavedViews, hasUnderlineTabsRow };
}

// The parent retains this state while focus mode temporarily hides the summary.
export function useCrudSummaryState(config?: SummaryConfig, defaultSummaryCollapsed?: boolean) {
  const initialSummaryCollapsed =
    defaultSummaryCollapsed ??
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

  return { initialSummaryCollapsed, summaryCollapsed, handleSummaryCollapsedChange };
}

interface NavigationProps {
  config?: SummaryConfig;
  defaultSummaryCollapsed?: boolean;
  effectiveSummaryContent: ReactNode;
  summaryState: ReturnType<typeof useCrudSummaryState>;
  savedMenuProps: Omit<ComponentProps<typeof CrudSavedViewsMenu>, "placement">;
  switcherProps: ComponentProps<typeof CrudViewSwitcher>;
  selectById: (id: string) => void;
}

export function CrudSummaryNavigation({
  config,
  defaultSummaryCollapsed,
  effectiveSummaryContent,
  summaryState,
  savedMenuProps,
  switcherProps,
  selectById,
}: NavigationProps) {
  const { initialSummaryCollapsed, summaryCollapsed, handleSummaryCollapsedChange } = summaryState;
  const { activeSavedView, t, isInitialLoading } = savedMenuProps;
  const { hasUnderlineTabsRow } = switcherProps;
  const hasSavedViews = Boolean(savedMenuProps.views?.length);
  const renderSavedViewsAsTabs =
    hasUnderlineTabsRow && !config?.statusTabs?.length && hasSavedViews;
  const mobileViewSwitcherNode =
    switcherProps.availableViewModes.length > 1 ? (
      <CrudViewSwitcher {...switcherProps} mobile />
    ) : null;

  const hasCompactKpiStrip = Boolean(
    config?.kpiCards && config.kpiStyle === "compact" && isStatGridItemsArray(config.kpiCards),
  );
  const hasSummaryContent = Boolean(effectiveSummaryContent);
  const isSummaryCollapsible = Boolean(
    config?.kpiCollapsible ||
    config?.defaultSummaryCollapsed !== undefined ||
    defaultSummaryCollapsed !== undefined ||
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

  return (
    <>
      {/* Optional KPI summary strip or custom collapsible Summary panel */}
      {(hasSummaryContent || config?.kpiCards) && (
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
      {config?.statusTabs?.length ? (
        <CrudStatusTabs
          tabs={config.statusTabs}
          loading={isInitialLoading}
          activeKey={config.activeStatusTab ?? config.statusTabs[0].key}
          onChange={(key) => config.onStatusTabChange?.(key)}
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
      ) : renderSavedViewsAsTabs && activeSavedView && config?.savedViews ? (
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
    </>
  );
}
