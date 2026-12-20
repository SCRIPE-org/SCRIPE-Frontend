"use client";
import React from "react";
import { Button } from "@core/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@core/ui/sheet";
import { cn } from "@core/common/utils";
import { useCrudI18n } from "../../hooks/useCrudI18n";
import {
  ArrowUpDown,
  Bookmark,
  Check,
  ChevronRight,
  ClipboardCopy,
  Columns3,
  Download,
  Layers,
  Maximize2,
  Minimize2,
  RefreshCw,
  Rows3,
} from "lucide-react";
import { DataGridColumnsPanel } from "../DataGridColumnsPanel";
import { DataGridFilterBuilder } from "../DataGridFilterBuilder";
import type { DataGridToolbarProps } from "../DataGridToolbar";
export type MobileWorkbenchSheet =
  | "closed"
  | "options"
  | "sort"
  | "columns"
  | "group"
  | "density"
  | "filters"
  | "savedViews";

export function MobileToolbarSheet<TItem>({
  toolbarFilters,
  filterFields,
  filterGroup,
  onApplyFilterGroup,
  toolbarLeading,
  orderedColumns,
  defaultColumns,
  effectiveVisibility,
  persistedVisibility,
  effectivePinning,
  columnsPanelDraftMode = false,
  onApplyColumnDraft,
  showSortButton,
  groupableColumns,
  groupBy,
  onGroupByChange,
  showColumnToggle,
  onToggleColumnVisibility,
  onReorderColumns,
  onToggleColumnPin,
  onResetColumns,
  density,
  onDensityChange,
  enableFocusMode = false,
  focusMode = false,
  onFocusModeChange,
  onExport,
  onCopyToClipboard,
  onRefresh,
  onOpenSavedViews,
  mobileSheet,
  setMobileSheet,
  hasInlineSavedViewsManager,
  showGroupMenu,
  showDensityOption,
  densityDisplayLabel,
  hasFilterBuilder,
  renderSavedViewsPanel,
  renderSortOptionsList,
}: Pick<
  DataGridToolbarProps<TItem>,
  | "toolbarFilters"
  | "filterFields"
  | "filterGroup"
  | "onApplyFilterGroup"
  | "toolbarLeading"
  | "orderedColumns"
  | "defaultColumns"
  | "effectiveVisibility"
  | "persistedVisibility"
  | "effectivePinning"
  | "columnsPanelDraftMode"
  | "onApplyColumnDraft"
  | "showSortButton"
  | "groupableColumns"
  | "groupBy"
  | "onGroupByChange"
  | "showColumnToggle"
  | "onToggleColumnVisibility"
  | "onReorderColumns"
  | "onToggleColumnPin"
  | "onResetColumns"
  | "density"
  | "onDensityChange"
  | "enableFocusMode"
  | "focusMode"
  | "onFocusModeChange"
  | "onExport"
  | "onCopyToClipboard"
  | "onRefresh"
  | "onOpenSavedViews"
> & {
  mobileSheet: MobileWorkbenchSheet;
  setMobileSheet: (sheet: MobileWorkbenchSheet) => void;
  hasInlineSavedViewsManager: boolean;
  showGroupMenu: boolean;
  showDensityOption: boolean;
  densityDisplayLabel: string;
  hasFilterBuilder: boolean;
  renderSavedViewsPanel: (close: () => void) => React.ReactNode;
  renderSortOptionsList: (close: () => void) => React.ReactNode;
}) {
  const { t } = useCrudI18n();
  return (
    <Sheet
      open={mobileSheet !== "closed"}
      onOpenChange={(open) => {
        if (!open) setMobileSheet("closed");
      }}
    >
      <SheetContent side="bottom" className="p-4">
        {mobileSheet === "options" && (
          <>
            <SheetHeader className="pb-2">
              <SheetTitle className="text-base">
                {t("crud.table.viewOptions", { defaultValue: "View options" })}
              </SheetTitle>
              <SheetDescription className="sr-only">
                {t("crud.table.viewOptions", { defaultValue: "View options" })}
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-1">
              {showSortButton && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setMobileSheet("sort")}
                  className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                >
                  <ArrowUpDown className="size-4 text-nx-ink-3" aria-hidden="true" />
                  <span className="flex-1 text-start">
                    {t("crud.table.sortBy", { defaultValue: "Sort by" })}
                  </span>
                  <ChevronRight
                    className="size-4 text-nx-ink-3 rtl:rotate-180"
                    aria-hidden="true"
                  />
                </Button>
              )}

              {showGroupMenu && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setMobileSheet("group")}
                  className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                >
                  <Layers className="size-4 text-nx-ink-3" aria-hidden="true" />
                  <span className="flex-1 text-start">
                    {t("crud.table.groupBy", { defaultValue: "Group by" })}
                  </span>
                  <ChevronRight
                    className="size-4 text-nx-ink-3 rtl:rotate-180"
                    aria-hidden="true"
                  />
                </Button>
              )}

              {(onOpenSavedViews || hasInlineSavedViewsManager) && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    if (hasInlineSavedViewsManager) {
                      setMobileSheet("savedViews");
                    } else {
                      setMobileSheet("closed");
                      onOpenSavedViews?.();
                    }
                  }}
                  className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                >
                  <Bookmark className="size-4 text-nx-ink-3" aria-hidden="true" />
                  <span className="flex-1 text-start">
                    {t("crud.savedViews.title", { defaultValue: "Saved views" })}
                  </span>
                  <ChevronRight
                    className="size-4 text-nx-ink-3 rtl:rotate-180"
                    aria-hidden="true"
                  />
                </Button>
              )}

              {showColumnToggle && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setMobileSheet("columns")}
                  className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                >
                  <Columns3 className="size-4 text-nx-ink-3" aria-hidden="true" />
                  <span className="flex-1 text-start">
                    {t("crud.table.manageColumns", { defaultValue: "Manage columns" })}
                  </span>
                  <ChevronRight
                    className="size-4 text-nx-ink-3 rtl:rotate-180"
                    aria-hidden="true"
                  />
                </Button>
              )}

              {showDensityOption && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setMobileSheet("density")}
                  className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                >
                  <Rows3 className="size-4 text-nx-ink-3" aria-hidden="true" />
                  <span className="flex-1 text-start">
                    {t("crud.table.tableDensity", { defaultValue: "Table density" })}
                  </span>
                  <span className="text-xs text-nx-ink-3">{densityDisplayLabel}</span>
                  <ChevronRight
                    className="size-4 text-nx-ink-3 rtl:rotate-180"
                    aria-hidden="true"
                  />
                </Button>
              )}

              {enableFocusMode && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setMobileSheet("closed");
                    onFocusModeChange?.(!focusMode);
                  }}
                  className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                >
                  {focusMode ? (
                    <Minimize2 className="size-4 text-nx-accent" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="size-4 text-nx-ink-3" aria-hidden="true" />
                  )}
                  <span className="flex-1 text-start">
                    {focusMode
                      ? t("crud.table.exitFocusMode", { defaultValue: "Exit focus" })
                      : t("crud.table.focusTable", { defaultValue: "Focus table" })}
                  </span>
                </Button>
              )}

              {(onExport || onCopyToClipboard || onRefresh) && (
                <div className="my-2 border-t border-nx-line pt-2">
                  {onExport && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setMobileSheet("closed");
                        onExport();
                      }}
                      className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                    >
                      <Download className="size-4 text-nx-ink-3" aria-hidden="true" />
                      <span className="flex-1 text-start">
                        {t("crud.table.exportResults", { defaultValue: "Export results" })}
                      </span>
                      <ChevronRight
                        className="size-4 text-nx-ink-3 rtl:rotate-180"
                        aria-hidden="true"
                      />
                    </Button>
                  )}

                  {onCopyToClipboard && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setMobileSheet("closed");
                        onCopyToClipboard();
                      }}
                      className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                    >
                      <ClipboardCopy className="size-4 text-nx-ink-3" aria-hidden="true" />
                      <span className="flex-1 text-start">
                        {t("crud.table.copyToClipboard", { defaultValue: "Copy to clipboard" })}
                      </span>
                    </Button>
                  )}

                  {onRefresh && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setMobileSheet("closed");
                        onRefresh();
                      }}
                      className="h-11 w-full justify-start gap-3 px-2 text-sm text-nx-ink"
                    >
                      <RefreshCw className="size-4 text-nx-ink-3" aria-hidden="true" />
                      <span className="flex-1 text-start">
                        {t("common.refresh", { defaultValue: "Refresh" })}
                      </span>
                    </Button>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {mobileSheet === "sort" && (
          <>
            <SheetHeader className="pb-2">
              <SheetTitle className="text-base">
                {t("crud.table.sortRecords", { defaultValue: "Sort records" })}
              </SheetTitle>
              <SheetDescription className="sr-only">
                {t("crud.table.sortBy", { defaultValue: "Sort by" })}
              </SheetDescription>
            </SheetHeader>
            {renderSortOptionsList(() => setMobileSheet("closed"))}
          </>
        )}

        {mobileSheet === "columns" && (
          <>
            <SheetHeader className="pb-2">
              <SheetTitle className="text-base">
                {t("crud.table.columns", { defaultValue: "Columns" })}
              </SheetTitle>
              <SheetDescription className="sr-only">
                {t("crud.table.manageColumns", { defaultValue: "Manage columns" })}
              </SheetDescription>
            </SheetHeader>
            <DataGridColumnsPanel
              columns={orderedColumns}
              defaultColumns={defaultColumns}
              effectiveVisibility={effectiveVisibility}
              persistedVisibility={persistedVisibility}
              effectivePinning={effectivePinning}
              onToggleColumnVisibility={onToggleColumnVisibility}
              onReorderColumns={onReorderColumns}
              onToggleColumnPin={onToggleColumnPin}
              onResetColumns={onResetColumns}
              draftMode={columnsPanelDraftMode}
              onApplyDraft={onApplyColumnDraft}
              onClose={() => setMobileSheet("closed")}
              showHeader={false}
            />
          </>
        )}

        {mobileSheet === "savedViews" && (
          <>
            <SheetHeader className="pb-2">
              <SheetTitle className="text-base">
                {t("crud.savedViews.title", { defaultValue: "Saved views" })}
              </SheetTitle>
              <SheetDescription className="sr-only">
                {t("crud.savedViews.title", { defaultValue: "Saved views" })}
              </SheetDescription>
            </SheetHeader>
            {renderSavedViewsPanel(() => setMobileSheet("closed"))}
          </>
        )}

        {mobileSheet === "group" && (
          <>
            <SheetHeader className="pb-2">
              <SheetTitle className="text-base">
                {t("crud.table.groupBy", { defaultValue: "Group by" })}
              </SheetTitle>
              <SheetDescription className="sr-only">
                {t("crud.table.groupBy", { defaultValue: "Group by" })}
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-1">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  onGroupByChange?.(null);
                  setMobileSheet("closed");
                }}
                className={cn(
                  "h-11 w-full justify-start px-2 text-sm",
                  !groupBy && "bg-nx-accent-wash text-nx-accent",
                )}
              >
                <span>{t("crud.table.noGroup", { defaultValue: "None" })}</span>
                {!groupBy && <Check className="ms-auto size-4" aria-hidden="true" />}
              </Button>
              {groupableColumns.map((col) => {
                const isActive = groupBy === col.key;
                return (
                  <Button
                    key={col.key}
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      onGroupByChange?.(col.key);
                      setMobileSheet("closed");
                    }}
                    className={cn(
                      "h-11 w-full justify-start px-2 text-sm",
                      isActive && "bg-nx-accent-wash text-nx-accent",
                    )}
                  >
                    <span>{col.label}</span>
                    {isActive && <Check className="ms-auto size-4" aria-hidden="true" />}
                  </Button>
                );
              })}
            </div>
          </>
        )}

        {mobileSheet === "density" && (
          <>
            <SheetHeader className="pb-2">
              <SheetTitle className="text-base">
                {t("crud.table.tableDensity", { defaultValue: "Table density" })}
              </SheetTitle>
              <SheetDescription className="sr-only">
                {t("crud.table.tableDensity", { defaultValue: "Table density" })}
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-1">
              {(["compact", "default", "comfortable"] as const).map((option) => {
                const isActive = density === option;
                const label =
                  option === "compact"
                    ? t("crud.table.densityCompact", { defaultValue: "Compact" })
                    : option === "default"
                      ? t("crud.table.densityDefault", { defaultValue: "Default" })
                      : t("crud.table.densityComfortable", { defaultValue: "Comfortable" });
                return (
                  <Button
                    key={option}
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      onDensityChange(option);
                      setMobileSheet("closed");
                    }}
                    className={cn(
                      "h-11 w-full justify-start px-2 text-sm",
                      isActive && "bg-nx-accent-wash text-nx-accent",
                    )}
                  >
                    <span>{label}</span>
                    {isActive && <Check className="ms-auto size-4" aria-hidden="true" />}
                  </Button>
                );
              })}
            </div>
          </>
        )}

        {mobileSheet === "filters" && (
          <>
            <SheetHeader className="pb-2">
              <SheetTitle className="text-base">
                {t("crud.table.filters", { defaultValue: "Filters" })}
              </SheetTitle>
              <SheetDescription className="sr-only">
                {t("crud.table.filters", { defaultValue: "Filters" })}
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-3">
              {hasFilterBuilder && (
                <DataGridFilterBuilder
                  fields={filterFields!}
                  value={filterGroup}
                  onApply={(next) => onApplyFilterGroup?.(next)}
                  onClose={() => setMobileSheet("closed")}
                  showHeader={false}
                />
              )}
              {(toolbarFilters || toolbarLeading) && (
                <div className="flex flex-wrap items-center gap-2">
                  {toolbarFilters}
                  {toolbarLeading}
                </div>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
