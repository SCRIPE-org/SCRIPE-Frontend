"use client";

import React from "react";
import type { Row } from "@tanstack/react-table";
import { Checkbox } from "@core/ui/checkbox";
import { Skeleton } from "@core/ui/skeleton";
import { sanitizeHttpUrl } from "@core/common/sanitize";
import { cn } from "@core/common/utils";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { Calendar } from "lucide-react";
import { formatCellValue, isInteractiveEventTarget } from "./dataGridUtils";
import styles from "./datagrid.module.css";
import type { CrudAction } from "../crud-columns-actions";
import type { DataGridColumn } from "./types";

export interface DataGridMobileListProps<TItem extends Record<string, any>> {
  rows: Row<TItem>[];
  mobileColumns: DataGridColumn<TItem>[];
  loading: boolean;
  hasSelection: boolean;
  effectiveSelectedIds: string[];
  selectedRowId?: string | null;
  onToggleOne: (rowId: string, checked: boolean) => void;
  onRowClick?: (item: TItem) => void;
  getRowHref?: (item: TItem) => string | null | undefined;
  getItemDisplayName?: (item: TItem) => string;
  onNavigateRow?: (href: string, openInNewTab: boolean) => void;
  actions?: CrudAction<TItem>[];
  hasCustomActionRenderer: boolean;
  renderRowActionControl: (item: TItem, visibleActions?: CrudAction<TItem>[]) => React.ReactNode;
  renderMobileCard?: (item: TItem, actions?: CrudAction<TItem>[]) => React.ReactNode;
  resolvedEmptyNode: React.ReactNode;
}

const STATUS_KEY_RE = /status|stage|state|phase|tier|level|priority/i;
const DATE_KEY_RE = /(?:date|due|close|time|deadline|created|updated|scheduled|expir)/i;
const DATE_AT_SUFFIX_RE = /(?:[a-z0-9]At$|_at$)/;
const PROGRESS_KEY_RE = /probability|percent|progress/i;

function isDateColumnKey(key: string): boolean {
  return !STATUS_KEY_RE.test(key) && (DATE_KEY_RE.test(key) || DATE_AT_SUFFIX_RE.test(key));
}

function partitionMobileColumns<TItem>(columns: DataGridColumn<TItem>[]): {
  primaryCol?: DataGridColumn<TItem>;
  metricCol?: DataGridColumn<TItem>;
  subtitleCol?: DataGridColumn<TItem>;
  statusCol?: DataGridColumn<TItem>;
  dateCol?: DataGridColumn<TItem>;
} {
  if (columns.length === 0) return {};
  const primaryCol = columns[0];
  const remaining = columns.slice(1);
  const metricCol = remaining.find((col) => col.numeric);
  const pool = remaining.filter((col) => col !== metricCol);

  const statusCol = pool.find((col) => STATUS_KEY_RE.test(col.key));
  const dateCol = pool.find((col) => col !== statusCol && isDateColumnKey(col.key));
  const subtitleCol =
    pool.find(
      (col) =>
        col !== statusCol &&
        col !== dateCol &&
        !STATUS_KEY_RE.test(col.key) &&
        !PROGRESS_KEY_RE.test(col.key),
    ) ?? pool.find((col) => col !== statusCol && col !== dateCol && !STATUS_KEY_RE.test(col.key));

  return { primaryCol, metricCol, subtitleCol, statusCol, dateCol };
}

/**
 * Sleek 3-line mobile row card renderer for `< md` viewports (`390px`):
 * - Line 1: Optional Checkbox + Bold primary title + Right-aligned primary metric
 * - Line 2: Muted subtitle + subtle `...` actions menu
 * - Line 3: Colored dot status pill + compact date/meta
 */
export function DataGridMobileList<TItem extends Record<string, any>>({
  rows,
  mobileColumns,
  loading,
  hasSelection,
  effectiveSelectedIds,
  selectedRowId,
  onToggleOne,
  onRowClick,
  getRowHref,
  getItemDisplayName,
  onNavigateRow,
  actions,
  hasCustomActionRenderer,
  renderRowActionControl,
  renderMobileCard,
  resolvedEmptyNode,
}: DataGridMobileListProps<TItem>) {
  const { t } = useCrudI18n();

  if (loading) {
    return (
      <div className="block md:hidden">
        {[0, 1, 2].map((i) => (
          <div
            key={`mobile-skeleton-${i}`}
            className="space-y-2 border-b border-nx-line px-3.5 py-3 last:border-b-0"
          >
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-4 w-16" />
            </div>
            <Skeleton className="h-3.5 w-32" />
            <div className="flex items-center gap-3">
              <Skeleton className="h-4 w-20 rounded-full" />
              <Skeleton className="h-3.5 w-20" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="block px-4 py-10 text-center text-nx-ink-3 md:hidden">
        {resolvedEmptyNode}
      </div>
    );
  }

  const { primaryCol, metricCol, subtitleCol, statusCol, dateCol } =
    partitionMobileColumns(mobileColumns);

  return (
    <div data-testid="datagrid-mobile-list" className="block md:hidden">
      {rows.map((row) => {
        const rowItem = row.original;
        const rowId = String(rowItem.id ?? row.id);
        const isCheckboxSelected = hasSelection && effectiveSelectedIds.includes(rowId);
        const isRowSelected =
          isCheckboxSelected || (selectedRowId != null && rowId === String(selectedRowId));
        const visibleRowActions = actions?.filter((a) => !a.show || a.show(rowItem)) ?? [];
        const hasMobileActions = hasCustomActionRenderer || visibleRowActions.length > 0;

        const rawHref = getRowHref ? getRowHref(rowItem) : null;
        const safeHref = rawHref ? sanitizeHttpUrl(rawHref, { allowRelative: true }) : null;
        const isClickable = Boolean(onRowClick) || Boolean(safeHref);

        const activateCard = (openInNewTab: boolean) => {
          if (openInNewTab && safeHref) {
            onNavigateRow?.(safeHref, true);
            return;
          }
          if (onRowClick) {
            onRowClick(rowItem);
            return;
          }
          if (safeHref) {
            onNavigateRow?.(safeHref, false);
          }
        };

        const cardInteractionProps = isClickable
          ? {
              tabIndex: 0,
              onClick: (e: React.MouseEvent<HTMLDivElement>) => {
                if (isInteractiveEventTarget(e.target, e.currentTarget)) return;
                activateCard(e.ctrlKey || e.metaKey);
              },
              onAuxClick: (e: React.MouseEvent<HTMLDivElement>) => {
                if (e.button !== 1 || !safeHref) return;
                if (isInteractiveEventTarget(e.target, e.currentTarget)) return;
                e.preventDefault();
                activateCard(true);
              },
              onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                if (isInteractiveEventTarget(e.target, e.currentTarget)) return;
                e.preventDefault();
                activateCard(e.ctrlKey || e.metaKey);
              },
            }
          : {};

        if (renderMobileCard) {
          return (
            <div
              key={rowId}
              data-testid={`mobile-row-card-${rowId}`}
              data-state={isRowSelected ? "selected" : undefined}
              data-row-href={safeHref ?? undefined}
              {...cardInteractionProps}
              className={cn(
                "border-b border-nx-line p-3 transition-colors duration-nx-micro ease-nx-enter last:border-b-0 motion-reduce:transition-none",
                isRowSelected ? "bg-nx-accent-wash" : "bg-nx-surface",
                isClickable &&
                  "cursor-pointer hover:bg-nx-hover focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-nx-accent",
              )}
            >
              {renderMobileCard(rowItem, visibleRowActions)}
            </div>
          );
        }

        const hasLine2 = Boolean(subtitleCol);
        const hasLine3 = Boolean(statusCol) || Boolean(dateCol);
        const showInlineLine1Actions = hasMobileActions && !hasLine2 && !hasLine3;
        const showLine2Actions = hasMobileActions && hasLine2;
        const showLine3Actions = hasMobileActions && !hasLine2 && hasLine3;

        return (
          <div
            key={rowId}
            data-testid={`mobile-row-card-${rowId}`}
            data-state={isRowSelected ? "selected" : undefined}
            data-row-href={safeHref ?? undefined}
            {...cardInteractionProps}
            className={cn(
              "border-b border-nx-line px-3.5 py-3 transition-colors duration-nx-micro ease-nx-enter last:border-b-0 motion-reduce:transition-none",
              isRowSelected ? "bg-nx-accent-wash" : "bg-nx-surface",
              isClickable &&
                "cursor-pointer hover:bg-nx-hover focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-nx-accent",
            )}
          >
            {/* Line 1: Optional Checkbox + Wrappable primary title + Right-aligned metric */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                {hasSelection && (
                  <div className={cn("pt-0.5", styles.touchCheckboxWrap)}>
                    <Checkbox
                      aria-label={t("table.selectRow", {
                        id: getItemDisplayName?.(rowItem) || rowId,
                        defaultValue: `Select row ${getItemDisplayName?.(rowItem) || rowId}`,
                      })}
                      checked={isCheckboxSelected}
                      onCheckedChange={(checked) => onToggleOne(rowId, Boolean(checked))}
                    />
                  </div>
                )}
                {primaryCol && (
                  <div
                    className={cn(
                      "min-w-0 flex-1 break-words text-sm font-semibold text-nx-ink [&>*]:min-w-0! [&>*]:max-w-full! [&_a]:whitespace-normal! [&_a]:break-words! [&_a]:text-start! [&_a]:line-clamp-2 [&_button]:h-auto! [&_button]:whitespace-normal! [&_button]:break-words! [&_button]:text-start! [&_button]:line-clamp-2 [&_span.truncate]:whitespace-normal! [&_span.truncate]:break-words!",
                      !primaryCol.render && "line-clamp-2",
                    )}
                  >
                    {primaryCol.render
                      ? primaryCol.render(rowItem[primaryCol.key], rowItem, row.index)
                      : formatCellValue(rowItem[primaryCol.key])}
                  </div>
                )}
              </div>

              {metricCol && (
                <div className="shrink-0 text-end text-sm font-semibold text-nx-ink tabular-nums">
                  {metricCol.render
                    ? metricCol.render(rowItem[metricCol.key], rowItem, row.index)
                    : formatCellValue(rowItem[metricCol.key])}
                </div>
              )}

              {showInlineLine1Actions && (
                <div data-stop-row-click="true" className="shrink-0">
                  {renderRowActionControl(rowItem, visibleRowActions)}
                </div>
              )}
            </div>

            {/* Line 2: Muted subtitle + subtle `...` actions button (omitted if no distinct subtitle) */}
            {hasLine2 && subtitleCol && (
              <div
                className={cn(
                  "mt-1 flex items-center justify-between gap-2",
                  hasSelection && "ps-6",
                )}
              >
                <div
                  className={cn(
                    "min-w-0 flex-1 truncate text-xs text-nx-ink-3",
                    (subtitleCol.numeric || typeof rowItem[subtitleCol.key] === "number") &&
                      "tabular-nums",
                  )}
                >
                  {subtitleCol.render
                    ? subtitleCol.render(rowItem[subtitleCol.key], rowItem, row.index)
                    : formatCellValue(rowItem[subtitleCol.key])}
                </div>
                {showLine2Actions && (
                  <div data-stop-row-click="true" className="shrink-0">
                    {renderRowActionControl(rowItem, visibleRowActions)}
                  </div>
                )}
              </div>
            )}

            {/* Line 3: Colored dot status pill + compact date/meta */}
            {hasLine3 && (
              <div
                className={cn(
                  "mt-1.5 flex flex-wrap items-center gap-2.5 text-xs text-nx-ink-3",
                  hasSelection && "ps-6",
                )}
              >
                {statusCol && (
                  <div className="shrink-0">
                    {statusCol.render ? (
                      statusCol.render(rowItem[statusCol.key], rowItem, row.index)
                    ) : (
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-nx-line bg-nx-raised px-2 py-0.5 text-xs font-medium text-nx-ink-2">
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full bg-nx-accent"
                          aria-hidden="true"
                        />
                        <span>{formatCellValue(rowItem[statusCol.key])}</span>
                      </span>
                    )}
                  </div>
                )}

                {dateCol && (
                  <div className="inline-flex min-w-0 items-center gap-1 text-xs text-nx-ink-3 tabular-nums">
                    {dateCol.render ? (
                      dateCol.render(rowItem[dateCol.key], rowItem, row.index)
                    ) : (
                      <>
                        <Calendar className="size-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{formatCellValue(rowItem[dateCol.key])}</span>
                      </>
                    )}
                  </div>
                )}

                {showLine3Actions && (
                  <div data-stop-row-click="true" className="ms-auto shrink-0">
                    {renderRowActionControl(rowItem, visibleRowActions)}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
