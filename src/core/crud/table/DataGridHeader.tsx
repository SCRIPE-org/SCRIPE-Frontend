"use client";
import { flexRender } from "@tanstack/react-table";
import { ChevronUp, ChevronsUpDown, MoreHorizontal } from "lucide-react";
import { TableHeader, TableRow, TableHead } from "@core/ui/table";
import { Checkbox } from "@core/ui/checkbox";
import type { useDataGridSorting } from "./useDataGridSorting";
import { useCrudI18n } from "../hooks/useCrudI18n";

import { cn } from "@core/common/utils";
import styles from "./datagrid.module.css";
import { DataGridColumnResizer, type useColumnSizing } from "./DataGridColumnResizer";
import type { DataGridDensity } from "./types";
import type { DataGridRowLayout } from "./DataGridRow";
import type { HeaderGroup } from "@tanstack/react-table";

type HeaderProps<T extends Record<string, unknown>> = {
  headerGroups: HeaderGroup<T>[];
  hasSelection: boolean;
  hasExpandableRows: boolean;
  hasVisibleActions: boolean;
  stickyActions: boolean;
  hasCustomActions: boolean;
  checked: boolean | "indeterminate";
  handleToggleAll: (checked: boolean) => void;
  sortColumn?: string;
  resolvedActiveSortColumn?: string;
  resolvedActiveSortDirection?: "asc" | "desc";
  triggerColumnSort: ReturnType<typeof useDataGridSorting<T>>["triggerColumnSort"];
  enableColumnResizing: boolean;
  headerCellRefs: React.RefObject<Record<string, HTMLTableCellElement | null>>;
  sizing: ReturnType<typeof useColumnSizing<T>>;
  measuredWidths: Record<string, number>;
  layout: DataGridRowLayout<T>;
  effectiveDensity: DataGridDensity;
  stickyHeaderClasses: string;
};
export function DataGridHeader<T extends Record<string, unknown>>({
  headerGroups,
  hasSelection,
  hasExpandableRows,
  hasVisibleActions,
  stickyActions,
  hasCustomActions,
  checked,
  handleToggleAll,
  sortColumn,
  resolvedActiveSortColumn,
  resolvedActiveSortDirection,
  triggerColumnSort,
  enableColumnResizing,
  headerCellRefs,
  sizing,
  measuredWidths,
  layout,
  effectiveDensity,
  stickyHeaderClasses,
}: HeaderProps<T>) {
  const { t } = useCrudI18n();
  const { pinLayout, layoutFor } = layout;
  const headDensityClass =
    effectiveDensity === "compact"
      ? "h-9 px-2.5"
      : effectiveDensity === "default"
        ? "h-10 px-2.5"
        : "h-11 px-4";
  const headCheckDensityClass =
    effectiveDensity === "compact" ? "h-9" : effectiveDensity === "default" ? "h-10" : "h-11";
  return (
    // z-20 places <thead> above sticky body cells (z-raised = 10) so pinned columns
    // and row action icons scroll underneath the sticky header instead of overlapping it.
    <TableHeader
      sticky
      className="sticky top-0 z-20 border-b border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))] [&_th]:bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))]"
    >
      {headerGroups.map((headerGroup) => {
        let headColIdx = 1;
        return (
          <TableRow
            key={headerGroup.id}
            aria-rowindex={1}
            className="border-b border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))] hover:bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))]"
          >
            {hasSelection && (
              <TableHead
                aria-colindex={headColIdx++}
                style={
                  pinLayout.selectionStartOffset !== undefined
                    ? { insetInlineStart: `${pinLayout.selectionStartOffset}px` }
                    : undefined
                }
                className={cn(
                  "w-12 text-center text-[13px] font-medium text-nx-ink-2",
                  headCheckDensityClass,
                  pinLayout.selectionStartOffset !== undefined &&
                    "sticky start-0 z-20 border-e border-nx-line bg-nx-header",
                )}
              >
                <span className={styles.touchCheckboxWrap}>
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(checked) => handleToggleAll(Boolean(checked))}
                    aria-label={t("table.selectAll", {
                      defaultValue: "Select all rows",
                    })}
                  />
                </span>
              </TableHead>
            )}

            {hasExpandableRows && (
              <TableHead
                aria-colindex={headColIdx++}
                style={
                  pinLayout.expandStartOffset !== undefined
                    ? { insetInlineStart: `${pinLayout.expandStartOffset}px` }
                    : undefined
                }
                className={cn(
                  "w-10 text-center text-[13px] font-medium text-nx-ink-2",
                  headDensityClass,
                  pinLayout.expandStartOffset !== undefined &&
                    "sticky z-20 border-e border-nx-line bg-nx-header",
                )}
              >
                <span className="sr-only">{t("common.details", { defaultValue: "Details" })}</span>
              </TableHead>
            )}

            {headerGroup.headers.map((header) => {
              const thisHeadColIdx = headColIdx++;
              const canSort = header.column.getCanSort();
              const isSorted =
                sortColumn !== undefined
                  ? resolvedActiveSortColumn === header.column.id
                    ? (resolvedActiveSortDirection ?? "asc")
                    : false
                  : header.column.getIsSorted();
              const {
                column: colCfg,
                numeric: isNumeric,
                alignClass,
                minimum: effectiveHeadMinWidth,
                style: headerStyle,
                headerPin,
              } = layoutFor(header.column.id);
              const isResizable = enableColumnResizing && colCfg?.resizable !== false;

              const ariaSortValue = canSort
                ? isSorted === "asc"
                  ? "ascending"
                  : isSorted === "desc"
                    ? "descending"
                    : "none"
                : undefined;
              const toggleHandler = header.column.getToggleSortingHandler();
              const headerContent = flexRender(header.column.columnDef.header, header.getContext());

              return (
                <TableHead
                  key={header.id}
                  ref={(el) => {
                    if (!colCfg) return;
                    if (el) headerCellRefs.current[colCfg.key] = el;
                    else delete headerCellRefs.current[colCfg.key];
                  }}
                  aria-colindex={thisHeadColIdx}
                  variant={isNumeric ? "numeric" : "default"}
                  sortable={false}
                  sortDirection={isSorted || null}
                  aria-sort={ariaSortValue}
                  style={headerStyle}
                  onClick={
                    canSort
                      ? (e) => {
                          if ((e.target as HTMLElement | null)?.closest("[role='separator']")) {
                            return;
                          }
                          triggerColumnSort(header.column.id, toggleHandler, e);
                        }
                      : undefined
                  }
                  className={cn(
                    "relative whitespace-nowrap text-xs font-medium text-nx-ink-3",
                    headDensityClass,
                    alignClass,
                    canSort && "group",
                    isSorted && "text-nx-ink",
                    colCfg?.className,
                    headerPin,
                  )}
                >
                  {canSort ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerColumnSort(header.column.id, toggleHandler, e);
                      }}
                      className={cn(
                        "inline-flex min-h-8 w-full cursor-pointer select-none items-center gap-1.5 rounded-nx-sm text-start font-medium text-inherit transition-colors duration-nx-micro ease-nx-enter hover:text-nx-ink focus-visible:outline-none focus-visible:shadow-nx-focus motion-reduce:transition-none",
                        isNumeric && "justify-end text-end",
                      )}
                    >
                      <span>{headerContent}</span>
                      {isSorted ? (
                        <ChevronUp
                          aria-hidden="true"
                          className={cn(
                            "h-3.5 w-3.5 shrink-0 text-nx-accent transition-transform duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                            isSorted === "desc" && "rotate-180",
                          )}
                        />
                      ) : (
                        <ChevronsUpDown
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-nx-ink-3 opacity-0 transition-opacity duration-nx-micro ease-nx-enter group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:transition-none"
                        />
                      )}
                    </button>
                  ) : (
                    headerContent
                  )}

                  {isResizable && colCfg && (
                    <DataGridColumnResizer
                      column={colCfg}
                      sizing={sizing}
                      measuredWidth={measuredWidths[colCfg.key]}
                      effectiveHeadMinWidth={effectiveHeadMinWidth}
                    />
                  )}
                </TableHead>
              );
            })}

            {hasVisibleActions && (
              <TableHead
                aria-colindex={headColIdx++}
                style={
                  stickyActions
                    ? { insetInlineEnd: `${pinLayout.actionsEndOffset ?? 0}px` }
                    : undefined
                }
                className={cn(
                  "whitespace-nowrap text-end text-xs font-medium text-nx-ink-3",
                  headDensityClass,
                  hasCustomActions ? "w-12" : "w-11",
                  stickyActions && stickyHeaderClasses,
                )}
              >
                <span className="inline-flex w-full items-center justify-end">
                  <MoreHorizontal className="h-4 w-4 text-nx-ink-3" aria-hidden="true" />
                  <span className="sr-only">{t("table.actions", { defaultValue: "Actions" })}</span>
                </span>
              </TableHead>
            )}
          </TableRow>
        );
      })}
    </TableHeader>
  );
}
