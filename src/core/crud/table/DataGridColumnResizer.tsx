import { useCallback, useLayoutEffect, useRef } from "react";
import { useCrudI18n } from "../hooks/useCrudI18n";
import type { DataGridColumn, TanStackCrudTableProps } from "./types";
import {
  clampColumnWidth,
  parseCssWidthPx,
  DEFAULT_MIN_COLUMN_WIDTH,
  DEFAULT_MAX_COLUMN_WIDTH,
} from "./dataGridUtils";

type SizingOptions = Pick<
  TanStackCrudTableProps,
  "columnWidths" | "onColumnWidthsChange" | "tableId" | "resource" | "enableColumnResizing"
> & {
  persistedWidths: Record<string, number>;
  setPersistedColumnSizing: (widths: Record<string, number>) => void;
  rtl: boolean;
};
export function useColumnSizing<TItem>({
  columnWidths,
  onColumnWidthsChange,
  persistedWidths,
  setPersistedColumnSizing,
  rtl,
  tableId,
  resource,
  enableColumnResizing,
}: SizingOptions) {
  const effectiveColumnWidths = columnWidths ?? persistedWidths;
  const publish = useCallback(
    (next: Record<string, number>) => {
      if (columnWidths === undefined) setPersistedColumnSizing(next);
      onColumnWidthsChange?.(next);
    },
    [columnWidths, onColumnWidthsChange, setPersistedColumnSizing],
  );
  const applyColumnWidth = useCallback(
    (col: DataGridColumn<TItem>, width: number) => {
      publish({
        ...effectiveColumnWidths,
        [col.key]: clampColumnWidth(width, col.minWidth, col.maxWidth),
      });
    },
    [effectiveColumnWidths, publish],
  );
  const resetSingleColumnWidth = (key: string) => {
    if (!Object.hasOwn(effectiveColumnWidths, key)) return;
    const next = { ...effectiveColumnWidths };
    delete next[key];
    publish(next);
  };
  // Keep the starting geometry fixed while preserving concurrent updates to other widths.
  const latestApply = useRef(applyColumnWidth);
  useLayoutEffect(() => {
    latestApply.current = applyColumnWidth;
  }, [applyColumnWidth]);
  const active = useRef<(() => void) | null>(null);
  useLayoutEffect(() => () => active.current?.(), [rtl, tableId, resource, enableColumnResizing]);
  function startColumnResize(
    col: DataGridColumn<TItem>,
    event: React.PointerEvent<HTMLDivElement>,
  ) {
    if (active.current) return;
    const { pointerId, clientX: startX } = event;
    const header = event.currentTarget.closest("th");
    const measured = Math.round(header?.getBoundingClientRect().width ?? 0);
    const startWidth =
      effectiveColumnWidths[col.key] ??
      (measured > 0 ? measured : (parseCssWidthPx(col.width) ?? col.minWidth ?? 160));
    function move(ev: PointerEvent) {
      if (ev.pointerId !== pointerId) return;
      const delta = ev.clientX - startX;
      latestApply.current(col, startWidth + (rtl ? -delta : delta));
    }
    function finish(ev: PointerEvent) {
      if (ev.pointerId === pointerId) cleanup();
    }
    function cleanup() {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      window.removeEventListener("blur", cleanup);
      active.current = null;
    }
    active.current = cleanup;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("blur", cleanup);
  }
  return { effectiveColumnWidths, applyColumnWidth, resetSingleColumnWidth, startColumnResize };
}

type ResizerProps<T> = {
  column: DataGridColumn<T>;
  sizing: ReturnType<typeof useColumnSizing<T>>;
  measuredWidth?: number;
  effectiveHeadMinWidth?: number;
};
export function DataGridColumnResizer<T>({
  column: colCfg,
  sizing,
  measuredWidth,
  effectiveHeadMinWidth,
}: ResizerProps<T>) {
  const { t, direction } = useCrudI18n();
  const { effectiveColumnWidths, applyColumnWidth, resetSingleColumnWidth, startColumnResize } =
    sizing;
  const resizedPx = effectiveColumnWidths[colCfg.key];
  const currentWidthValue =
    resizedPx ??
    measuredWidth ??
    parseCssWidthPx(colCfg.width) ??
    effectiveHeadMinWidth ??
    colCfg.minWidth ??
    160;
  const minW = effectiveHeadMinWidth ?? colCfg.minWidth ?? DEFAULT_MIN_COLUMN_WIDTH;
  const maxW = Math.max(minW, colCfg.maxWidth ?? DEFAULT_MAX_COLUMN_WIDTH);
  return (
    <div
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="separator"
      aria-orientation="vertical"
      aria-label={t("crud.table.resizeColumn", {
        column: colCfg.label,
        defaultValue: `Resize ${colCfg.label}`,
      })}
      aria-valuenow={currentWidthValue}
      aria-valuemin={minW}
      aria-valuemax={maxW}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      data-testid={`resize-handle-${colCfg.key}`}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        startColumnResize(colCfg, e);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        resetSingleColumnWidth(colCfg.key);
      }}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 32 : 16;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          e.stopPropagation();
          const delta = direction === "rtl" ? -step : step;
          applyColumnWidth(colCfg, currentWidthValue + delta);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          e.stopPropagation();
          const delta = direction === "rtl" ? step : -step;
          applyColumnWidth(colCfg, currentWidthValue + delta);
        } else if (e.key === "Home") {
          e.preventDefault();
          e.stopPropagation();
          applyColumnWidth(colCfg, minW);
        } else if (e.key === "End") {
          e.preventDefault();
          e.stopPropagation();
          applyColumnWidth(colCfg, maxW);
        }
      }}
      className="group/resizer absolute inset-y-1 end-0 z-10 flex w-2 cursor-col-resize touch-none select-none items-center justify-center focus-visible:bg-nx-accent-wash focus-visible:outline-none"
    >
      <span
        aria-hidden="true"
        className="h-4 w-0.5 rounded-full bg-transparent transition-colors duration-nx-micro group-hover/resizer:bg-nx-accent group-focus-visible/resizer:bg-nx-accent"
      />
    </div>
  );
}
