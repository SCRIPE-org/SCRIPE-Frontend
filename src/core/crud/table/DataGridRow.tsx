import { flexRender, type Row } from "@tanstack/react-table";
import { TableRow, TableCell } from "@core/ui/table";
import { Checkbox } from "@core/ui/checkbox";
import { Button } from "@core/ui/button";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@core/common/utils";
import type { useCrudI18n } from "../hooks/useCrudI18n";
import { resolveRowAccessibleName, type ResolvedPinLayout } from "./dataGridUtils";
import type { buildColumnLayouts } from "./dataGridColumnLayout";
import type { TanStackCrudTableProps } from "./types";
import { getRowInteraction } from "./dataGridRowInteraction";
import styles from "./datagrid.module.css";

export type DataGridRowLayout<T> = {
  layoutFor: ReturnType<typeof buildColumnLayouts<T>>;
  pinLayout: ResolvedPinLayout;
  cellDensityClass: string;
  cellCheckDensityClass: string;
  totalColSpan: number;
  getRowClasses: (selected: boolean, clickable: boolean) => string;
  stickyClasses: string;
};
type RowProps<T> = Pick<
  TanStackCrudTableProps<T>,
  | "getRowHref"
  | "onRowClick"
  | "getItemDisplayName"
  | "selectedRowId"
  | "isRowExpandable"
  | "renderExpandedRow"
  | "stickyActions"
> &
  Pick<ReturnType<typeof useCrudI18n>, "direction" | "t"> & {
    row: Row<T>;
    rowIndex: number;
    virtualIndex?: number;
    measureRow?: React.RefCallback<HTMLTableRowElement>;
    navigateRowHref: (href: string, newTab: boolean) => void;
    selection: {
      hasSelection: boolean;
      isRowChecked: (id: string) => boolean;
      handleToggleOne: (id: string, checked: boolean) => void;
    };
    expansion: {
      hasExpandableRows: boolean;
      effectiveExpandedIds: readonly string[];
      toggleExpandedRow: (id: string) => void;
    };
    layout: DataGridRowLayout<T>;
    actions?: (item: T) => React.ReactNode;
  };

export function DataGridRow<T extends Record<string, unknown>>({
  row,
  rowIndex,
  virtualIndex,
  measureRow,
  navigateRowHref,
  getRowHref,
  onRowClick,
  getItemDisplayName,
  selectedRowId,
  isRowExpandable,
  renderExpandedRow,
  stickyActions,
  t,
  direction,
  selection: { hasSelection, isRowChecked, handleToggleOne },
  expansion: { hasExpandableRows, effectiveExpandedIds, toggleExpandedRow },
  layout: {
    layoutFor,
    pinLayout,
    cellDensityClass,
    cellCheckDensityClass,
    totalColSpan,
    getRowClasses,
    stickyClasses,
  },
  actions: renderRowActionControl,
}: RowProps<T>) {
  const rowItem = row.original;
  const rowId = String(rowItem.id ?? row.id);
  const rowAccessibleName = resolveRowAccessibleName(rowItem, row.index, getItemDisplayName);
  const isCheckboxSelected = hasSelection && isRowChecked(rowId);
  const isRowSelected =
    isCheckboxSelected || (selectedRowId != null && rowId === String(selectedRowId));
  const canExpand = hasExpandableRows && (!isRowExpandable || isRowExpandable(rowItem));
  const isExpanded = canExpand && effectiveExpandedIds.includes(rowId);

  const {
    safeHref,
    isClickable: isRowClickable,
    handlers,
  } = getRowInteraction(rowItem, { onRowClick, getRowHref, onNavigateRow: navigateRowHref });
  const firstRailClass = isRowSelected
    ? "relative before:pointer-events-none before:absolute before:inset-y-0 before:start-0 before:w-0.5 before:bg-nx-accent before:content-['']"
    : undefined;

  const visibleCells = row.getVisibleCells();
  const firstDataIndex = 1 + Number(hasSelection) + Number(hasExpandableRows);
  return (
    <>
      <TableRow
        ref={measureRow}
        data-index={virtualIndex}
        selected={isRowSelected}
        clickable={isRowClickable}
        aria-rowindex={rowIndex}
        data-row-href={safeHref ?? undefined}
        {...handlers}
        className={getRowClasses(isRowSelected, isRowClickable)}
      >
        {hasSelection && (
          <TableCell
            aria-colindex={1}
            style={
              pinLayout.selectionStartOffset !== undefined
                ? { insetInlineStart: `${pinLayout.selectionStartOffset}px` }
                : undefined
            }
            className={cn(
              "w-12 text-center",
              cellCheckDensityClass,
              firstRailClass,
              pinLayout.selectionStartOffset !== undefined &&
                "sticky start-0 z-raised border-e border-nx-line bg-nx-surface",
            )}
          >
            <span className={styles.touchCheckboxWrap}>
              <Checkbox
                checked={isCheckboxSelected}
                onCheckedChange={(checked) => handleToggleOne(rowId, Boolean(checked))}
                aria-label={t("table.selectRow", {
                  id: rowAccessibleName,
                  defaultValue: `Select row ${rowAccessibleName}`,
                })}
              />
            </span>
          </TableCell>
        )}

        {hasExpandableRows && (
          <TableCell
            aria-colindex={hasSelection ? 2 : 1}
            style={
              pinLayout.expandStartOffset !== undefined
                ? { insetInlineStart: `${pinLayout.expandStartOffset}px` }
                : undefined
            }
            className={cn(
              "w-10 text-center",
              cellDensityClass,
              !hasSelection && firstRailClass,
              pinLayout.expandStartOffset !== undefined &&
                "sticky z-raised border-e border-nx-line bg-nx-surface",
            )}
          >
            {canExpand && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-expanded={isExpanded}
                aria-label={t(isExpanded ? "common.collapse" : "common.expand", {
                  defaultValue: isExpanded ? "Collapse" : "Expand",
                })}
                onClick={() => toggleExpandedRow(rowId)}
                className={cn(
                  "h-7 min-h-0 w-7 p-0 text-nx-ink-3 hover:text-nx-ink",
                  styles.touchTarget,
                )}
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                ) : direction === "rtl" ? (
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            )}
          </TableCell>
        )}

        {visibleCells.map((cell, index) => {
          const cellColIdx = firstDataIndex + index;
          const {
            column: colCfg,
            numeric: isNumeric,
            alignClass,
            constrained: isConstrainedPrimary,
            style: cellStyle,
            cellPin,
          } = layoutFor(cell.column.id);
          const rawValue = cell.getValue();
          return (
            <TableCell
              key={cell.id}
              aria-colindex={cellColIdx}
              variant={isNumeric ? "numeric" : "default"}
              style={cellStyle}
              className={cn(
                "text-sm text-nx-ink",
                cellDensityClass,
                alignClass,
                isConstrainedPrimary &&
                  "min-w-0 max-w-[240px] overflow-hidden [&>*]:min-w-0! [&>*]:max-w-full!",
                (isNumeric || typeof rawValue === "number") && "tabular-nums",
                cellColIdx === 1 && firstRailClass,
                colCfg?.className,
                cellPin,
              )}
            >
              {flexRender(cell.column.columnDef.cell, cell.getContext())}
            </TableCell>
          );
        })}

        {renderRowActionControl && (
          <TableCell
            aria-colindex={firstDataIndex + visibleCells.length}
            style={
              stickyActions ? { insetInlineEnd: `${pinLayout.actionsEndOffset ?? 0}px` } : undefined
            }
            className={cn("text-end", cellDensityClass, stickyActions && stickyClasses)}
          >
            <div data-stop-row-click="true" className="inline-flex justify-end">
              {renderRowActionControl(rowItem)}
            </div>
          </TableCell>
        )}
      </TableRow>

      {isExpanded && renderExpandedRow && (
        <TableRow
          data-testid={`expanded-row-${rowId}`}
          className="border-b border-nx-line bg-nx-ground hover:bg-nx-ground"
        >
          <TableCell colSpan={totalColSpan} className="px-4 py-3 text-sm text-nx-ink">
            {renderExpandedRow(rowItem)}
          </TableCell>
        </TableRow>
      )}
    </>
  );
}
