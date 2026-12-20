"use client";
import { Button } from "@core/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@core/ui/dropdown-menu";
import { cn } from "@core/common/utils";
import { useCrudI18n } from "../../hooks/useCrudI18n";
import {
  ArrowUpDown,
  Bookmark,
  ClipboardCopy,
  Columns3,
  Download,
  Layers,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  RefreshCw,
  Rows3,
} from "lucide-react";
import styles from "../datagrid.module.css";
import type { DataGridDensity } from "../types";
import type { DataGridToolbarProps } from "../DataGridToolbar";
export function ToolbarMoreMenu<TItem>({
  showSortButton,
  groupableColumns,
  groupBy,
  onGroupByChange,
  showColumnToggle,
  density,
  onDensityChange,
  enableFocusMode = false,
  focusMode = false,
  onFocusModeChange,
  onExport,
  onCopyToClipboard,
  onRefresh,
  onOpenSavedViews,
  setIsSortOpen,
  setIsColumnsOpen,
  setIsSavedViewsOpen,
  hasInlineSavedViewsManager,
  showGroupMenu,
  showDensityOption,
  densityDisplayLabel,
}: Pick<
  DataGridToolbarProps<TItem>,
  | "showSortButton"
  | "groupableColumns"
  | "groupBy"
  | "onGroupByChange"
  | "showColumnToggle"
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
  setIsSortOpen: (open: boolean) => void;
  setIsColumnsOpen: (open: boolean) => void;
  setIsSavedViewsOpen: (open: boolean) => void;
  hasInlineSavedViewsManager: boolean;
  showGroupMenu: boolean;
  showDensityOption: boolean;
  densityDisplayLabel: string;
}) {
  const { t } = useCrudI18n();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t("crud.table.viewOptions", { defaultValue: "View options" })}
          data-testid="datagrid-more-trigger"
          className={cn(
            "h-8 w-8 shrink-0 border-nx-line p-0 text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink",
            styles.touchTarget,
          )}
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-xs font-semibold text-nx-ink-2">
          {t("crud.table.viewOptions", { defaultValue: "View options" })}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {showSortButton && (
          <DropdownMenuItem
            onClick={() => {
              setIsSortOpen(true);
            }}
            className="text-xs"
          >
            <ArrowUpDown className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.table.sortBy", { defaultValue: "Sort by" })}</span>
          </DropdownMenuItem>
        )}

        {showGroupMenu && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="text-xs">
              <Layers className="size-3.5 text-nx-ink-3" aria-hidden="true" />
              <span>{t("crud.table.groupBy", { defaultValue: "Group by" })}</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-48">
              <DropdownMenuRadioGroup
                value={groupBy ?? "__none__"}
                onValueChange={(val) => onGroupByChange?.(val === "__none__" ? null : val)}
              >
                <DropdownMenuRadioItem value="__none__" className="text-xs">
                  {t("crud.table.noGroup", { defaultValue: "None" })}
                </DropdownMenuRadioItem>
                {groupableColumns.map((col) => (
                  <DropdownMenuRadioItem key={col.key} value={col.key} className="text-xs">
                    {col.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}

        {(onOpenSavedViews || hasInlineSavedViewsManager) && (
          <DropdownMenuItem
            onClick={() => {
              if (hasInlineSavedViewsManager) {
                setIsSavedViewsOpen(true);
              } else {
                onOpenSavedViews?.();
              }
            }}
            className="text-xs"
          >
            <Bookmark className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.savedViews.title", { defaultValue: "Saved views" })}</span>
          </DropdownMenuItem>
        )}

        {showColumnToggle && (
          <DropdownMenuItem
            onClick={() => {
              setIsColumnsOpen(true);
            }}
            className="text-xs"
          >
            <Columns3 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.table.manageColumns", { defaultValue: "Manage columns" })}</span>
          </DropdownMenuItem>
        )}

        {showDensityOption && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="text-xs">
              <Rows3 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
              <span>{t("crud.table.tableDensity", { defaultValue: "Table density" })}</span>
              <span className="ms-auto pe-1 text-[11px] text-nx-ink-3">{densityDisplayLabel}</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-44">
              <DropdownMenuRadioGroup
                value={density}
                onValueChange={(value) => onDensityChange(value as DataGridDensity)}
              >
                <DropdownMenuRadioItem value="compact" className="text-xs">
                  {t("crud.table.densityCompact", { defaultValue: "Compact" })}
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="default" className="text-xs">
                  {t("crud.table.densityDefault", { defaultValue: "Default" })}
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="comfortable" className="text-xs">
                  {t("crud.table.densityComfortable", { defaultValue: "Comfortable" })}
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}

        {enableFocusMode && (
          <DropdownMenuItem onClick={() => onFocusModeChange?.(!focusMode)} className="text-xs">
            {focusMode ? (
              <Minimize2 className="size-3.5 text-nx-accent" aria-hidden="true" />
            ) : (
              <Maximize2 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            )}
            <span>
              {focusMode
                ? t("crud.table.exitFocusMode", { defaultValue: "Exit focus" })
                : t("crud.table.focusTable", { defaultValue: "Focus table" })}
            </span>
          </DropdownMenuItem>
        )}

        {(onExport || onCopyToClipboard || onRefresh) && <DropdownMenuSeparator />}

        {onExport && (
          <DropdownMenuItem onClick={onExport} className="text-xs">
            <Download className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.table.exportResults", { defaultValue: "Export results" })}</span>
          </DropdownMenuItem>
        )}

        {onCopyToClipboard && (
          <DropdownMenuItem onClick={onCopyToClipboard} className="text-xs">
            <ClipboardCopy className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.table.copyToClipboard", { defaultValue: "Copy to clipboard" })}</span>
          </DropdownMenuItem>
        )}

        {onRefresh && (
          <DropdownMenuItem onClick={onRefresh} className="text-xs">
            <RefreshCw className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>{t("common.refresh", { defaultValue: "Refresh" })}</span>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
