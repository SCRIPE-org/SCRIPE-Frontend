"use client";
import { useCallback, useRef } from "react";

import { type Row } from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { TableBody, TableRow, TableCell } from "@core/ui/table";
import { Skeleton } from "@core/ui/skeleton";

import { DataGridGroupedRows } from "./DataGridGroupedRows";
import { cn } from "@core/common/utils";
import type { DataGridDensity } from "./types";
import type { DataGridRowLayout } from "./DataGridRow";

type BodyProps<T extends Record<string, unknown>> = {
  rows: Row<T>[];
  visibleLeafColumns: { id: string }[];
  layout: DataGridRowLayout<T>;
  loading: boolean;
  hasSelection: boolean;
  hasExpandableRows: boolean;
  hasVisibleActions: boolean;
  stickyActions: boolean;
  resolvedEmptyNode: React.ReactNode;
  activeGroupBy: string | null;
  groupLabel?: string;
  collapsedGroups: ReadonlySet<string>;
  toggleGroup: (key: string) => void;
  renderDataRow: (
    row: Row<T>,
    displayIndex: number,
    measureRow?: React.RefCallback<HTMLTableRowElement>,
  ) => React.ReactNode;
  hasExpandedDetails: boolean;
  enableVirtualization: boolean;
  virtualizationThreshold: number;
  effectiveDensity: DataGridDensity;
};
export function DataGridBody<T extends Record<string, unknown>>({
  rows,
  visibleLeafColumns,
  layout,
  loading,
  hasSelection,
  hasExpandableRows,
  hasVisibleActions,
  stickyActions,
  resolvedEmptyNode,
  activeGroupBy,
  groupLabel,
  collapsedGroups,
  toggleGroup,
  renderDataRow,
  enableVirtualization,
  hasExpandedDetails,
  virtualizationThreshold,
  effectiveDensity,
}: BodyProps<T>) {
  const { layoutFor, pinLayout, cellDensityClass, totalColSpan, stickyClasses } = layout;
  // Expanded details render another row that cannot share the main row measurement.
  const shouldVirtualize =
    enableVirtualization &&
    !loading &&
    !activeGroupBy &&
    !hasExpandedDetails &&
    rows.length > virtualizationThreshold;
  if (shouldVirtualize)
    return (
      <VirtualBody
        rows={rows}
        totalColSpan={totalColSpan}
        renderDataRow={renderDataRow}
        effectiveDensity={effectiveDensity}
      />
    );
  return (
    <TableBody>
      {loading ? (
        Array.from({ length: 5 }).map((_, rIdx) => (
          <TableRow
            key={`skeleton-${rIdx}`}
            className="relative border-b border-nx-line transition-none hover:bg-transparent"
          >
            {hasSelection && (
              <TableCell className={cn("w-12 text-center", cellDensityClass)}>
                <Skeleton className="mx-auto size-4 rounded-nx-sm" />
              </TableCell>
            )}
            {hasExpandableRows && (
              <TableCell className={cn("w-10 text-center", cellDensityClass)}>
                <Skeleton className="mx-auto size-4 rounded-nx-sm" />
              </TableCell>
            )}
            {visibleLeafColumns.map((col) => {
              const { column: colCfg, style, cellPin } = layoutFor(col.id);
              return (
                <TableCell
                  key={col.id}
                  style={style}
                  className={cn(cellDensityClass, colCfg?.className, cellPin)}
                >
                  <Skeleton className="h-4 w-full max-w-[160px] rounded-nx-sm" />
                </TableCell>
              );
            })}
            {hasVisibleActions && (
              <TableCell
                style={
                  stickyActions
                    ? { insetInlineEnd: `${pinLayout.actionsEndOffset ?? 0}px` }
                    : undefined
                }
                className={cn("text-end", cellDensityClass, stickyActions && stickyClasses)}
              >
                <Skeleton className="ms-auto h-7 w-7 rounded-nx-md" />
              </TableCell>
            )}
          </TableRow>
        ))
      ) : rows.length === 0 ? (
        <TableRow>
          <TableCell colSpan={totalColSpan} className="h-32 text-center text-nx-ink-3">
            {resolvedEmptyNode}
          </TableCell>
        </TableRow>
      ) : activeGroupBy ? (
        <DataGridGroupedRows
          rows={rows}
          groupBy={activeGroupBy}
          groupLabel={groupLabel}
          collapsedGroups={collapsedGroups}
          toggleGroup={toggleGroup}
          totalColSpan={totalColSpan}
          renderDataRow={renderDataRow}
        />
      ) : (
        rows.map((row, index) => renderDataRow(row, index))
      )}
    </TableBody>
  );
}

function VirtualBody<T extends Record<string, unknown>>({
  rows,
  totalColSpan,
  renderDataRow,
  effectiveDensity,
}: Pick<BodyProps<T>, "rows" | "renderDataRow" | "effectiveDensity"> & { totalColSpan: number }) {
  // TanStack's virtualizer exposes mutable measurements. Read them on every virtual render.
  "use no memo";
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const getRowKey = useCallback((index: number) => rows[index].id, [rows]);
  // oxlint-disable-next-line react/incompatible-library -- Compiler opt-out is limited to this virtual body.
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => bodyRef.current?.closest("table")?.parentElement ?? null,
    getItemKey: getRowKey,
    estimateSize: () =>
      effectiveDensity === "compact" ? 36 : effectiveDensity === "default" ? 44 : 52,
    overscan: 8,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();
  const virtualPaddingTop = virtualItems.length > 0 ? virtualItems[0].start : 0;
  const virtualPaddingBottom =
    virtualItems.length > 0
      ? Math.max(0, rowVirtualizer.getTotalSize() - virtualItems[virtualItems.length - 1].end)
      : 0;

  return (
    <TableBody ref={bodyRef}>
      <VirtualSpacer height={virtualPaddingTop} totalColSpan={totalColSpan} />
      {virtualItems.map(({ index }) => {
        const row = rows[index];
        return row ? renderDataRow(row, index, rowVirtualizer.measureElement) : null;
      })}
      <VirtualSpacer height={virtualPaddingBottom} totalColSpan={totalColSpan} />
    </TableBody>
  );
}
function VirtualSpacer({ height, totalColSpan }: { height: number; totalColSpan: number }) {
  if (height <= 0) return null;
  return (
    <tr aria-hidden="true">
      <td
        colSpan={totalColSpan}
        aria-hidden="true"
        className="border-0 p-0"
        style={{ height: height + "px" }}
      >
        <span className="sr-only" />
      </td>
    </tr>
  );
}
