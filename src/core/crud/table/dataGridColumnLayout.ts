import type { CSSProperties } from "react";
import { cn } from "@core/common/utils";
import { NARROW_PRIMARY_COL_MAX_MIN_WIDTH_PX, type PinnedOffsetEntry } from "./dataGridUtils";
import type { DataGridColumn, DataGridColumnAlign } from "./types";
function resolveAlignClass(align: DataGridColumnAlign): string {
  if (align === "center") return "text-center";
  if (align === "end") return "text-end";
  return "text-start";
}
function getPinnedCellStyle(pinEntry?: PinnedOffsetEntry): CSSProperties | undefined {
  if (!pinEntry) return undefined;
  return pinEntry.edge === "left"
    ? { insetInlineStart: `${pinEntry.offsetPx}px` }
    : { insetInlineEnd: `${pinEntry.offsetPx}px` };
}

function getPinnedCellClasses(pinEntry?: PinnedOffsetEntry, isHeader = false): string | undefined {
  if (!pinEntry) return undefined;
  if (pinEntry.edge === "left") {
    return cn(
      "sticky",
      pinEntry.offsetPx === 0 && "start-0",
      pinEntry.isBoundary ? "border-e border-nx-line-hi" : "border-e border-nx-line",
      isHeader ? "z-20 bg-nx-surface" : "z-raised bg-nx-surface",
    );
  }
  return cn(
    "sticky",
    pinEntry.offsetPx === 0 && "end-0",
    pinEntry.isBoundary ? "border-s border-nx-line-hi" : "border-s border-nx-line",
    isHeader ? "z-20 bg-nx-surface" : "z-raised bg-nx-surface",
  );
}

type ColumnGeometry = {
  columnWidths: Readonly<Record<string, number>>;
  columnOffsets: Readonly<Record<string, PinnedOffsetEntry>>;
  isNarrowContainer: boolean;
};

/** Compute each authorized column once for the header, loading state, and all visible rows. */
export function buildColumnLayouts<T>(
  columns: readonly DataGridColumn<T>[],
  { columnWidths, columnOffsets, isNarrowContainer }: ColumnGeometry,
) {
  const primaryKey = columns[0]?.key;
  function layout(column?: DataGridColumn<T>) {
    const numeric = Boolean(column?.numeric);
    const alignClass = resolveAlignClass(column?.align ?? (numeric ? "end" : "start"));
    const constrained =
      isNarrowContainer && Boolean(column && (column.locked || column.key === primaryKey));
    const resized = column ? columnWidths[column.key] : undefined;
    const pin = column ? columnOffsets[column.key] : undefined;
    const width = resized ? `${resized}px` : column?.width;
    const minimum =
      column?.minWidth && !resized
        ? constrained
          ? Math.min(column.minWidth, NARROW_PRIMARY_COL_MAX_MIN_WIDTH_PX)
          : column.minWidth
        : undefined;
    const style: CSSProperties | undefined =
      width || minimum || column?.maxWidth || pin
        ? {
            ...(width ? { width, minWidth: width } : {}),
            ...(minimum ? { minWidth: `${minimum}px` } : {}),
            ...(column?.maxWidth ? { maxWidth: `${column.maxWidth}px` } : {}),
            ...getPinnedCellStyle(pin),
          }
        : undefined;
    return {
      column,
      numeric,
      alignClass,
      constrained,
      minimum,
      style,
      headerPin: getPinnedCellClasses(pin, true),
      cellPin: getPinnedCellClasses(pin, false),
    };
  }
  const byKey = new Map(columns.map((column) => [column.key, layout(column)] as const));
  const fallback = layout();
  return (id: string) => byKey.get(id) ?? fallback;
}
