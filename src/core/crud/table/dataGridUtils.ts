import type React from "react";
import type { Row } from "@tanstack/react-table";
import type { DataGridColumn, DataGridColumnPriority } from "./types";

export const EMPTY_CELL_FALLBACK = "—";
export const DEFAULT_MIN_COLUMN_WIDTH = 96;
export const DEFAULT_MAX_COLUMN_WIDTH = 520;
export const SELECTION_COLUMN_WIDTH_PX = 48;
export const EXPAND_COLUMN_WIDTH_PX = 40;
export const DEFAULT_PINNED_COLUMN_WIDTH_PX = 160;
export const DEFAULT_ACTIONS_WIDTH_PX = 64;
export const CUSTOM_ACTIONS_WIDTH_PX = 120;
export const WORKBENCH_BREAKPOINT_WIDE = 1440;
export const WORKBENCH_BREAKPOINT_MEDIUM = 1024;
export const WORKBENCH_NARROW_MAX_CORE_COLS = 4;
export const DEFAULT_RESPONSIVE_COL_MIN_PX = 120;
export const NARROW_PRIMARY_COL_MAX_MIN_WIDTH_PX = 144;
export const CELL_HORIZONTAL_OVERHEAD_PX = 32;
export const CONTAINER_BUDGET_BUFFER_PX = 16;

const INTERACTIVE_SELECTOR =
  'button, a, input, select, textarea, [role="button"], [role="checkbox"], [role="menuitem"], [role="menu"], [role="switch"], [role="option"], [role="listbox"], [role="separator"], [role="slider"], [data-stop-row-click="true"]';

export interface PinnedOffsetEntry {
  edge: "left" | "right";
  offsetPx: number;
  isBoundary: boolean;
}

export interface ResolvedPinLayout {
  hasLeftPinned: boolean;
  hasRightPinned: boolean;
  selectionStartOffset?: number;
  expandStartOffset?: number;
  actionsEndOffset?: number;
  actionsIsBoundary: boolean;
  columnOffsets: Record<string, PinnedOffsetEntry>;
}

export interface RowGroupBucket<TItem> {
  key: string;
  label: string;
  rows: Row<TItem>[];
}

/**
 * Resolves valid selectable page-size options while guaranteeing the active
 * `pageSize` is always included so `GenericSelect` never displays an orphan value.
 */
export function resolvePageSizeOptions(
  configuredOptions?: number[],
  activePageSize?: number,
): number[] {
  const base =
    configuredOptions && configuredOptions.length > 0 ? configuredOptions : [10, 25, 50, 100];
  const merged = new Set(base.filter((size) => Number.isFinite(size) && size > 0));
  if (typeof activePageSize === "number" && Number.isFinite(activePageSize) && activePageSize > 0) {
    merged.add(activePageSize);
  }
  return Array.from(merged).sort((a, b) => a - b);
}

const ROW_DISPLAY_NAME_KEYS = [
  "displayName",
  "fullName",
  "name",
  "title",
  "label",
  "email",
  "username",
  "code",
  "slug",
] as const;

/**
 * Resolves a human-readable accessible label for a table row checkbox without
 * ever falling back to raw encrypted backend row identifiers.
 */
export function resolveRowAccessibleName<TItem>(
  rowItem: TItem,
  rowIndex: number,
  getItemDisplayName?: (item: TItem) => string,
): string {
  const customLabel = getItemDisplayName?.(rowItem)?.trim();
  if (customLabel) return customLabel;

  if (rowItem && typeof rowItem === "object") {
    const record = rowItem as Record<string, unknown>;
    for (const key of ROW_DISPLAY_NAME_KEYS) {
      const value = record[key];
      if (typeof value === "string") {
        const trimmed = value.trim();
        if (trimmed) return trimmed;
      }
    }
  }

  return `#${rowIndex + 1}`;
}

/**
 * Formats a raw cell value safely when a column does not supply a custom `render`.
 */
export function formatCellValue(value: unknown): React.ReactNode {
  if (value === null || value === undefined || value === "") return EMPTY_CELL_FALLBACK;
  if (typeof value === "object") return EMPTY_CELL_FALLBACK;
  return String(value);
}

/**
 * Determines whether a click/keypress originated inside a nested interactive element
 * so row-level selection, drawer inspection, or navigation never swallows button,
 * checkbox, link, switch, or portalled menu actions.
 */
export function isInteractiveEventTarget(
  target: EventTarget | null,
  containerEl?: HTMLElement | null,
): boolean {
  const el = target as HTMLElement | null;
  if (!el || typeof el.closest !== "function" || el === containerEl) return false;
  const interactive = el.closest(INTERACTIVE_SELECTOR);
  return Boolean(interactive && interactive !== containerEl);
}

/**
 * Backwards-compatible alias for {@link isInteractiveEventTarget}.
 */
export function isNestedInteractiveTarget(
  target: EventTarget | null,
  rowEl: HTMLElement | null,
): boolean {
  return isInteractiveEventTarget(target, rowEl);
}

/**
 * Resolves a column's effective responsive tier, preserving legacy `hideOnMobile`
 * and `hideWhenSplit` flags as `"detail"` priority.
 */
export function getEffectiveColumnPriority<TItem>(
  col: DataGridColumn<TItem>,
): DataGridColumnPriority {
  return col.priority ?? (col.hideOnMobile || col.hideWhenSplit ? "detail" : "core");
}

/**
 * Applies a persisted column key sequence to live `columns`, pruning unknown keys
 * and appending newly introduced columns at the end in declaration order.
 */
export function applyColumnOrder<TItem>(
  columns: DataGridColumn<TItem>[],
  columnOrder?: string[],
): DataGridColumn<TItem>[] {
  if (!columnOrder || columnOrder.length === 0) return columns;
  const byKey = new Map<string, DataGridColumn<TItem>>();
  for (const col of columns) {
    if (!byKey.has(col.key)) {
      byKey.set(col.key, col);
    }
  }
  const ordered: DataGridColumn<TItem>[] = [];
  const seen = new Set<string>();
  for (const key of columnOrder) {
    if (seen.has(key)) continue;
    const match = byKey.get(key);
    if (match) {
      ordered.push(match);
      seen.add(key);
    }
  }
  for (const col of columns) {
    if (!seen.has(col.key)) {
      ordered.push(col);
      seen.add(col.key);
    }
  }
  return ordered;
}

/**
 * Resolves a column key case-insensitively against live DataGrid columns so
 * PascalCase backend sort keys highlight matching camelCase UI headers and Sort options.
 */
export function resolveSortColumnKey<TItem>(
  columns: DataGridColumn<TItem>[],
  rawSortColumn?: string,
): string | undefined {
  if (!rawSortColumn) return undefined;
  const exact = columns.find((col) => col.key === rawSortColumn);
  if (exact) return exact.key;
  const normalized = rawSortColumn.toLowerCase();
  return columns.find((col) => col.key.toLowerCase() === normalized)?.key ?? rawSortColumn;
}

/**
 * Estimates the minimum horizontal width a column occupies inside a table layout,
 * factoring in `minWidth`, explicit `width`, nowrap sortable header text, and
 * primary column clamping on narrow containers.
 */
export function estimateResponsiveColumnWidthPx<TItem>(
  col: DataGridColumn<TItem>,
  isPrimaryOrLocked: boolean,
  isNarrowContainer: boolean,
): number {
  const explicitPx = parseCssWidthPx(col.width);
  const rawMin = col.minWidth ?? explicitPx ?? DEFAULT_RESPONSIVE_COL_MIN_PX;
  const clampedMin =
    isPrimaryOrLocked && isNarrowContainer
      ? Math.min(rawMin, NARROW_PRIMARY_COL_MAX_MIN_WIDTH_PX)
      : rawMin;
  const minWithPadding = clampedMin + (explicitPx ? 0 : CELL_HORIZONTAL_OVERHEAD_PX);
  const headerEstimate = Math.min(
    220,
    Math.max(
      0,
      (col.label?.length ?? 0) * 7 + CELL_HORIZONTAL_OVERHEAD_PX + (col.sortable ? 16 : 0),
    ),
  );
  return Math.max(minWithPadding, explicitPx ?? headerEstimate);
}

/**
 * Computes effective per-column visibility from user preferences + viewport/container
 * width WITHOUT mutating or overwriting the user's persisted `columnVisibility`:
 * - `>= 1440px` (or unmeasured): all non-hidden columns
 * - `1024–1439px`: `core` + `secondary` (hides `detail`)
 * - `< 1024px` (`768–1023px`): top `4` `core` columns (always retaining `locked` columns)
 * - Additionally enforces a zero-horizontal-scroll container width budget when
 *   `enableResponsiveColumns` is true and `containerWidth > 0`.
 */
export function resolveEffectiveColumnVisibility<TItem>(params: {
  orderedColumns: DataGridColumn<TItem>[];
  persistedVisibility: Record<string, boolean>;
  enableResponsiveColumns: boolean;
  containerWidth: number;
  manualResponsiveShow?: ReadonlySet<string>;
  reservedWidthPx?: number;
}): Record<string, boolean> {
  const {
    orderedColumns,
    persistedVisibility,
    enableResponsiveColumns,
    containerWidth,
    manualResponsiveShow,
    reservedWidthPx = DEFAULT_ACTIONS_WIDTH_PX,
  } = params;

  const effective: Record<string, boolean> = {};
  const isWideOrUnmeasured =
    !enableResponsiveColumns || containerWidth <= 0 || containerWidth >= WORKBENCH_BREAKPOINT_WIDE;
  const isMediumTier =
    enableResponsiveColumns &&
    containerWidth >= WORKBENCH_BREAKPOINT_MEDIUM &&
    containerWidth < WORKBENCH_BREAKPOINT_WIDE;
  const isNarrowTier =
    enableResponsiveColumns && containerWidth > 0 && containerWidth < WORKBENCH_BREAKPOINT_MEDIUM;

  let lockedVisibleCount = 0;
  for (const col of orderedColumns) {
    if (col.locked) lockedVisibleCount += 1;
  }
  const maxAdditionalCore = Math.max(0, WORKBENCH_NARROW_MAX_CORE_COLS - lockedVisibleCount);
  let remainingCoreBudget = maxAdditionalCore;

  for (const col of orderedColumns) {
    const userPrefValue = Object.hasOwn(persistedVisibility, col.key)
      ? persistedVisibility[col.key]
      : undefined;
    const isUserVisible =
      Boolean(col.locked) ||
      (userPrefValue !== undefined ? userPrefValue !== false : !col.defaultHidden);

    if (!isUserVisible) {
      effective[col.key] = false;
      continue;
    }

    if (col.locked || manualResponsiveShow?.has(col.key) || isWideOrUnmeasured) {
      effective[col.key] = true;
      continue;
    }

    const tier = getEffectiveColumnPriority(col);
    if (isMediumTier) {
      effective[col.key] = tier === "core" || tier === "secondary";
      continue;
    }

    if (isNarrowTier) {
      if (tier === "core" && remainingCoreBudget > 0) {
        effective[col.key] = true;
        remainingCoreBudget -= 1;
      } else {
        effective[col.key] = false;
      }
      continue;
    }

    effective[col.key] = true;
  }

  if (enableResponsiveColumns && containerWidth > 0) {
    const primaryKey = orderedColumns[0]?.key;
    const widthByKey = new Map<string, number>();
    let totalVisibleWidth = 0;

    for (const col of orderedColumns) {
      const w = estimateResponsiveColumnWidthPx(
        col,
        Boolean(col.locked) || col.key === primaryKey,
        isNarrowTier,
      );
      widthByKey.set(col.key, w);
      if (effective[col.key]) {
        totalVisibleWidth += w;
      }
    }

    const availableBudget = Math.max(
      240,
      containerWidth - reservedWidthPx - CONTAINER_BUDGET_BUFFER_PX,
    );

    const trimTier = (
      tierFilter: (col: DataGridColumn<TItem>) => boolean,
      minRetainedColumns: number,
    ) => {
      if (totalVisibleWidth <= availableBudget) return;
      for (let i = orderedColumns.length - 1; i >= 0; i--) {
        if (totalVisibleWidth <= availableBudget) break;
        const col = orderedColumns[i];
        if (!effective[col.key]) continue;
        if (col.locked || manualResponsiveShow?.has(col.key)) continue;
        if (!tierFilter(col)) continue;

        const currentlyVisibleCount = orderedColumns.reduce(
          (acc, item) => acc + (effective[item.key] ? 1 : 0),
          0,
        );
        if (currentlyVisibleCount <= minRetainedColumns) break;

        effective[col.key] = false;
        totalVisibleWidth -= widthByKey.get(col.key) ?? DEFAULT_RESPONSIVE_COL_MIN_PX;
      }
    };

    // Hide lowest priority columns progressively so scrollWidth stays within clientWidth
    trimTier((col) => getEffectiveColumnPriority(col) === "detail", 2);
    trimTier((col) => getEffectiveColumnPriority(col) === "secondary", 2);
    // Preserve numeric metric columns over non-numeric core attributes if container is ultra-tight
    trimTier((col) => getEffectiveColumnPriority(col) === "core" && !col.numeric, 2);
    trimTier((col) => getEffectiveColumnPriority(col) === "core", 2);
  }

  return effective;
}

/**
 * Clamps a column pixel width cleanly between `minWidth` and `maxWidth`.
 */
export function clampColumnWidth(
  width: number,
  minWidth = DEFAULT_MIN_COLUMN_WIDTH,
  maxWidth = DEFAULT_MAX_COLUMN_WIDTH,
): number {
  const safeMin = Number.isFinite(minWidth) && minWidth > 0 ? minWidth : DEFAULT_MIN_COLUMN_WIDTH;
  const safeMax = Math.max(
    safeMin,
    Number.isFinite(maxWidth) && maxWidth > 0 ? maxWidth : DEFAULT_MAX_COLUMN_WIDTH,
  );
  return Math.min(safeMax, Math.max(safeMin, Math.round(width)));
}

/**
 * Parses explicit CSS pixel or rem lengths (`"160px"`, `"12rem"`) into numeric pixels.
 */
export function parseCssWidthPx(width?: string): number | undefined {
  if (!width) return undefined;
  const trimmed = width.trim();
  const pxMatch = trimmed.match(/^(\d+(?:\.\d+)?)px$/i);
  if (pxMatch) return Math.round(Number(pxMatch[1]));
  const remMatch = trimmed.match(/^(\d+(?:\.\d+)?)rem$/i);
  if (remMatch) return Math.round(Number(remMatch[1]) * 16);
  return undefined;
}

/**
 * Resolves cumulative inline-start and inline-end sticky offsets for pinned columns,
 * accounting for selection checkbox, expandable toggle, and sticky actions columns.
 */
export function resolvePinnedOffsets<TItem>(params: {
  visibleColumns: DataGridColumn<TItem>[];
  hasSelection: boolean;
  hasExpandableRows: boolean;
  hasVisibleActions: boolean;
  stickyActions: boolean;
  hasCustomActionRenderer: boolean;
  columnWidths: Record<string, number>;
  measuredWidths: Record<string, number>;
}): ResolvedPinLayout {
  const {
    visibleColumns,
    hasSelection,
    hasExpandableRows,
    hasVisibleActions,
    stickyActions,
    hasCustomActionRenderer,
    columnWidths,
    measuredWidths,
  } = params;

  const leftPinned = visibleColumns.filter((c) => c.pin === "left");
  const rightPinned = visibleColumns.filter((c) => c.pin === "right");
  const columnOffsets: Record<string, PinnedOffsetEntry> = {};

  const hasLeftPinned = leftPinned.length > 0;
  const hasRightPinned = rightPinned.length > 0;

  let startOffset = 0;
  let selectionStartOffset: number | undefined;
  let expandStartOffset: number | undefined;

  if (hasSelection && hasLeftPinned) {
    selectionStartOffset = startOffset;
    startOffset += SELECTION_COLUMN_WIDTH_PX;
  }
  if (hasExpandableRows && hasLeftPinned) {
    expandStartOffset = startOffset;
    startOffset += EXPAND_COLUMN_WIDTH_PX;
  }

  leftPinned.forEach((col, idx) => {
    const colWidth =
      columnWidths[col.key] ??
      measuredWidths[col.key] ??
      parseCssWidthPx(col.width) ??
      col.minWidth ??
      DEFAULT_PINNED_COLUMN_WIDTH_PX;
    columnOffsets[col.key] = {
      edge: "left",
      offsetPx: startOffset,
      isBoundary: idx === leftPinned.length - 1,
    };
    startOffset += colWidth;
  });

  let endOffset = 0;
  let actionsEndOffset: number | undefined;
  const actionsIsBoundary = hasVisibleActions && stickyActions && rightPinned.length === 0;

  if (hasVisibleActions && stickyActions) {
    actionsEndOffset = 0;
    endOffset += hasCustomActionRenderer ? CUSTOM_ACTIONS_WIDTH_PX : DEFAULT_ACTIONS_WIDTH_PX;
  }

  for (let i = rightPinned.length - 1; i >= 0; i--) {
    const col = rightPinned[i];
    const colWidth =
      columnWidths[col.key] ??
      measuredWidths[col.key] ??
      parseCssWidthPx(col.width) ??
      col.minWidth ??
      DEFAULT_PINNED_COLUMN_WIDTH_PX;
    columnOffsets[col.key] = {
      edge: "right",
      offsetPx: endOffset,
      isBoundary: i === 0,
    };
    endOffset += colWidth;
  }

  return {
    hasLeftPinned,
    hasRightPinned,
    selectionStartOffset,
    expandStartOffset,
    actionsEndOffset,
    actionsIsBoundary,
    columnOffsets,
  };
}

/**
 * Groups TanStack rows into ordered section buckets by `groupByKey`.
 */
export function buildRowGroups<TItem extends Record<string, unknown>>(
  rows: Row<TItem>[],
  groupByKey: string | null | undefined,
  emptyGroupLabel: string,
): RowGroupBucket<TItem>[] {
  if (!groupByKey) return [];
  const emptyKey = "__ungrouped__";
  const buckets = new Map<string, RowGroupBucket<TItem>>();

  for (const row of rows) {
    const raw = row.original?.[groupByKey];
    const normalized = raw === null || raw === undefined || raw === "" ? "" : String(raw);
    // Escape all values starting with the reserved blank key, including repeated prefixes.
    const key = normalized.startsWith(emptyKey) ? emptyKey + normalized : normalized || emptyKey;
    const label = normalized || emptyGroupLabel;
    const existing = buckets.get(key);
    if (existing) {
      existing.rows.push(row);
    } else {
      buckets.set(key, { key, label, rows: [row] });
    }
  }

  return Array.from(buckets.values());
}
