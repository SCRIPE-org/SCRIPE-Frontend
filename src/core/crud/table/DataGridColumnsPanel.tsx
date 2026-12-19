"use client";

import React, { useMemo, useState } from "react";
import { Button } from "@core/ui/button";
import { Checkbox } from "@core/ui/checkbox";
import { Input } from "@core/ui/input";
import { cn } from "@core/common/utils";
import { useCrudI18n } from "../hooks/useCrudI18n";
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  Lock,
  Pin,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import styles from "./datagrid.module.css";
import { applyColumnOrder } from "./dataGridUtils";
import type { DataGridColumn, DataGridColumnPin } from "./types";

export interface DataGridColumnsPanelProps<TItem = unknown> {
  /** Ordered list of live DataGrid columns */
  columns: DataGridColumn<TItem>[];
  /** Unordered configured authorized columns used to compute draft-mode defaults on Reset */
  defaultColumns?: DataGridColumn<TItem>[];
  /** Effective per-column visibility for the current layout (includes responsive auto-hiding) */
  effectiveVisibility: Record<string, boolean>;
  /** Persisted user/configured column visibility without temporary responsive auto-hiding (used to seed draftMode) */
  persistedVisibility?: Record<string, boolean>;
  /** Effective logical pin state per column (`"left" | "right" | "none"`) */
  effectivePinning?: Record<string, DataGridColumnPin>;
  /** Toggle visibility of an unlocked column */
  onToggleColumnVisibility: (columnId: string, visible: boolean) => void;
  /** Persist reordered column keys */
  onReorderColumns: (nextOrder: string[]) => void;
  /** Toggle logical start-pin on a pinnable column */
  onToggleColumnPin?: (columnId: string, nextPin: DataGridColumnPin) => void;
  /** Restore default column visibility, order, pinning, and sizing */
  onResetColumns: () => void;
  /** Optional draft mode: buffers edits locally until Apply is clicked */
  draftMode?: boolean;
  /** Commit buffered column edits when `draftMode` is enabled */
  onApplyDraft?: (draft: {
    columnVisibility: Record<string, boolean>;
    columnOrder: string[];
    columnPinning: Record<string, DataGridColumnPin>;
    resetSizing?: boolean;
  }) => void;
  /** Optional close handler (renders header close button inside desktop popover) */
  onClose?: () => void;
  /** Render the panel title/close header (false when hosted inside a titled Sheet) */
  showHeader?: boolean;
}

function moveColumnKeyInOrder(
  columns: DataGridColumn<unknown>[],
  sourceKey: string,
  targetIndex: number,
): string[] | null {
  const keys = columns.map((c) => c.key);
  const fromIndex = keys.indexOf(sourceKey);
  if (fromIndex < 0 || targetIndex < 0 || targetIndex >= keys.length || fromIndex === targetIndex) {
    return null;
  }
  if (columns[fromIndex]?.locked || columns[targetIndex]?.locked) {
    return null;
  }
  const next = [...keys];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

/**
 * Columns management panel shared between the desktop Popover and mobile Bottom Sheet.
 * Supports live search filtering, locked primary columns, checkbox visibility toggles,
 * logical start-pin toggles, drag-and-drop plus accessible Up/Down column reordering,
 * optional draft Apply/Cancel mode, layout hidden counter, and reset.
 */
export function DataGridColumnsPanel<TItem>({
  columns,
  defaultColumns,
  effectiveVisibility,
  persistedVisibility,
  effectivePinning,
  onToggleColumnVisibility,
  onReorderColumns,
  onToggleColumnPin,
  onResetColumns,
  draftMode = false,
  onApplyDraft,
  onClose,
  showHeader = true,
}: DataGridColumnsPanelProps<TItem>) {
  const { t } = useCrudI18n();
  const checkboxIdPrefix = React.useId();
  const [searchQuery, setSearchQuery] = useState("");
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  const initialPinMap = useMemo(() => {
    const map: Record<string, DataGridColumnPin> = {};
    for (const col of columns) {
      map[col.key] = effectivePinning?.[col.key] ?? col.pin ?? "none";
    }
    return map;
  }, [columns, effectivePinning]);

  const initialDraftVisibility = useMemo(
    () => ({ ...(persistedVisibility ?? effectiveVisibility) }),
    [effectiveVisibility, persistedVisibility],
  );
  const [draftVisibility, setDraftVisibility] = useState<Record<string, boolean>>(() => ({
    ...initialDraftVisibility,
  }));
  const [draftOrder, setDraftOrder] = useState<string[]>(() => columns.map((c) => c.key));
  const [draftPinning, setDraftPinning] = useState<Record<string, DataGridColumnPin>>(() => ({
    ...initialPinMap,
  }));
  const [draftResetSizing, setDraftResetSizing] = useState(false);

  const workingColumns = useMemo(
    () => (draftMode ? applyColumnOrder(columns, draftOrder) : columns),
    [columns, draftMode, draftOrder],
  );
  const workingVisibility = draftMode ? draftVisibility : effectiveVisibility;
  const workingPinning = draftMode ? draftPinning : initialPinMap;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredColumns = useMemo(() => {
    if (!normalizedQuery) return workingColumns;
    return workingColumns.filter(
      (col) =>
        col.label.toLowerCase().includes(normalizedQuery) ||
        col.key.toLowerCase().includes(normalizedQuery),
    );
  }, [workingColumns, normalizedQuery]);

  const hiddenCount = useMemo(
    () => workingColumns.filter((col) => workingVisibility[col.key] === false).length,
    [workingColumns, workingVisibility],
  );

  const fullIndexByKey = useMemo(() => {
    const map = new Map<string, number>();
    workingColumns.forEach((col, index) => map.set(col.key, index));
    return map;
  }, [workingColumns]);

  const handleToggleVis = (columnId: string, visible: boolean) => {
    if (draftMode) {
      setDraftVisibility((prev) => ({ ...prev, [columnId]: visible }));
    } else {
      onToggleColumnVisibility(columnId, visible);
    }
  };

  const handleReorder = (nextOrder: string[]) => {
    if (draftMode) {
      setDraftOrder(nextOrder);
    } else {
      onReorderColumns(nextOrder);
    }
  };

  const handleTogglePin = (col: DataGridColumn<TItem>) => {
    const currentPin = workingPinning[col.key] ?? col.pin ?? "none";
    const nextPin: DataGridColumnPin = currentPin === "left" ? "none" : "left";
    if (draftMode) {
      setDraftPinning((prev) => ({ ...prev, [col.key]: nextPin }));
    } else {
      onToggleColumnPin?.(col.key, nextPin);
    }
  };

  return (
    <div data-testid="datagrid-columns-panel" className="flex flex-col gap-2.5">
      {showHeader && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-nx-ink">
            {t("crud.table.columns", { defaultValue: "Columns" })}
          </span>
          {onClose && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label={t("common.close", { defaultValue: "Close" })}
              className={cn("h-7 w-7 p-0 text-nx-ink-3 hover:text-nx-ink", styles.touchTarget)}
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      )}

      <div className="relative">
        <Search
          className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-nx-ink-3"
          aria-hidden="true"
        />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t("crud.table.searchColumns", { defaultValue: "Search columns" })}
          aria-label={t("crud.table.searchColumns", { defaultValue: "Search columns" })}
          data-testid="datagrid-columns-search"
          className="h-8 ps-8 pe-7 text-xs"
        />
        {searchQuery && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setSearchQuery("")}
            aria-label={t("common.clear", { defaultValue: "Clear" })}
            className="absolute end-1 top-1/2 h-6 w-6 -translate-y-1/2 p-0 text-nx-ink-3 hover:text-nx-ink"
          >
            <X className="size-3.5" aria-hidden="true" />
          </Button>
        )}
      </div>

      <p className="text-xs leading-relaxed text-nx-ink-3">
        {t("crud.table.columnsHelper", {
          defaultValue:
            "Choose your preferred columns. On narrow screens, secondary fields move to record details.",
        })}
      </p>

      <div className="custom-scrollbar max-h-[340px] space-y-0.5 overflow-y-auto py-1 pe-1 scroll-py-1">
        {filteredColumns.length === 0 ? (
          <p className="py-4 text-center text-xs text-nx-ink-3">
            {t("crud.table.noColumnsMatch", { defaultValue: "No columns match your search." })}
          </p>
        ) : (
          filteredColumns.map((col) => {
            const fullIndex = fullIndexByKey.get(col.key) ?? -1;
            const isLocked = Boolean(col.locked);
            const isChecked = isLocked || workingVisibility[col.key] !== false;
            const checkboxId = `${checkboxIdPrefix}-col-vis-${col.key}`;
            const canPin = Boolean(onToggleColumnPin || draftMode) && col.pinnable !== false;
            const isPinnedStart = (workingPinning[col.key] ?? col.pin ?? "none") === "left";

            const canMoveUp = !isLocked && fullIndex > 0 && !workingColumns[fullIndex - 1]?.locked;
            const canMoveDown =
              !isLocked &&
              fullIndex >= 0 &&
              fullIndex < workingColumns.length - 1 &&
              !workingColumns[fullIndex + 1]?.locked;

            return (
              <div
                key={col.key}
                data-testid={`columns-panel-row-${col.key}`}
                draggable={!isLocked}
                onDragStart={(e) => {
                  if (isLocked) return;
                  setDraggedKey(col.key);
                  e.dataTransfer?.setData("text/plain", col.key);
                }}
                onDragOver={(e) => {
                  if (isLocked || !draggedKey || draggedKey === col.key) return;
                  e.preventDefault();
                  setDragOverKey(col.key);
                }}
                onDragLeave={() => {
                  if (dragOverKey === col.key) setDragOverKey(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const source = draggedKey || e.dataTransfer?.getData("text/plain") || "";
                  setDraggedKey(null);
                  setDragOverKey(null);
                  if (!source || isLocked || fullIndex < 0) return;
                  const next = moveColumnKeyInOrder(
                    workingColumns as DataGridColumn<unknown>[],
                    source,
                    fullIndex,
                  );
                  if (next) handleReorder(next);
                }}
                onDragEnd={() => {
                  setDraggedKey(null);
                  setDragOverKey(null);
                }}
                className={cn(
                  "flex min-h-8 items-center gap-2 rounded-nx-sm px-1.5 py-1 transition-colors duration-nx-micro hover:bg-nx-hover",
                  styles.touchRowTarget,
                  dragOverKey === col.key && "bg-nx-accent-wash ring-1 ring-nx-accent",
                  draggedKey === col.key && "opacity-60",
                )}
              >
                <Checkbox
                  id={checkboxId}
                  checked={isChecked}
                  disabled={isLocked}
                  onCheckedChange={(value) => {
                    if (isLocked) return;
                    handleToggleVis(col.key, Boolean(value));
                  }}
                />
                <label
                  htmlFor={checkboxId}
                  className={cn(
                    "min-w-0 flex-1 truncate text-xs font-medium text-nx-ink",
                    isLocked ? "cursor-default" : "cursor-pointer",
                  )}
                >
                  {col.label}
                </label>

                <div className="flex shrink-0 items-center gap-0.5">
                  {canPin && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-pressed={isPinnedStart}
                      data-testid={`columns-panel-pin-${col.key}`}
                      onClick={() => handleTogglePin(col)}
                      aria-label={
                        isPinnedStart
                          ? t("crud.table.unpinColumn", {
                              column: col.label,
                              defaultValue: `Unpin ${col.label}`,
                            })
                          : t("crud.table.pinColumn", {
                              column: col.label,
                              defaultValue: `Pin ${col.label} to start`,
                            })
                      }
                      className={cn(
                        "h-6 w-6 p-0",
                        isPinnedStart
                          ? "bg-nx-accent-wash text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
                          : "text-nx-ink-3 hover:text-nx-ink",
                      )}
                    >
                      <Pin className="size-3" aria-hidden="true" />
                    </Button>
                  )}

                  {isLocked ? (
                    <Lock
                      className="ms-1 size-3.5 shrink-0 text-nx-ink-3"
                      aria-label={t("crud.table.lockedColumn", { defaultValue: "Locked column" })}
                    />
                  ) : (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={!canMoveUp}
                        onClick={() => {
                          const next = moveColumnKeyInOrder(
                            workingColumns as DataGridColumn<unknown>[],
                            col.key,
                            fullIndex - 1,
                          );
                          if (next) handleReorder(next);
                        }}
                        aria-label={t("crud.table.moveColumnUp", {
                          column: col.label,
                          defaultValue: `Move ${col.label} up`,
                        })}
                        className="h-6 w-6 p-0 text-nx-ink-3 hover:text-nx-ink disabled:border-transparent disabled:bg-transparent"
                      >
                        <ChevronUp className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={!canMoveDown}
                        onClick={() => {
                          const next = moveColumnKeyInOrder(
                            workingColumns as DataGridColumn<unknown>[],
                            col.key,
                            fullIndex + 1,
                          );
                          if (next) handleReorder(next);
                        }}
                        aria-label={t("crud.table.moveColumnDown", {
                          column: col.label,
                          defaultValue: `Move ${col.label} down`,
                        })}
                        className="h-6 w-6 p-0 text-nx-ink-3 hover:text-nx-ink disabled:border-transparent disabled:bg-transparent"
                      >
                        <ChevronDown className="size-3.5" aria-hidden="true" />
                      </Button>
                      <GripVertical
                        className="ms-0.5 size-3.5 shrink-0 cursor-grab text-nx-ink-3"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="mt-1 border-t border-nx-line pt-2.5">
        <p
          data-testid="datagrid-columns-hidden-count"
          className="px-1.5 text-xs text-nx-ink-3 tabular-nums"
        >
          {t("crud.table.hiddenInThisLayout", {
            count: hiddenCount,
            defaultValue: `${hiddenCount} hidden in this layout`,
          })}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            if (draftMode) {
              const baselineCols = defaultColumns ?? columns;
              const resetVis: Record<string, boolean> = {};
              const resetPin: Record<string, DataGridColumnPin> = {};
              for (const col of baselineCols) {
                resetVis[col.key] = col.locked ? true : !col.defaultHidden;
                resetPin[col.key] = col.pin ?? "none";
              }
              setDraftVisibility(resetVis);
              setDraftOrder(baselineCols.map((c) => c.key));
              setDraftPinning(resetPin);
              setDraftResetSizing(true);
              return;
            }
            onResetColumns();
          }}
          className={cn(
            "mt-1 h-8 w-full justify-start gap-2 px-1.5 text-xs font-medium text-nx-ink hover:bg-nx-hover",
            styles.touchRowTarget,
          )}
        >
          <RotateCcw className="size-3.5 text-nx-ink-3" aria-hidden="true" />
          <span>
            {t("crud.table.restoreDefaultColumns", {
              defaultValue: "Restore default columns",
            })}
          </span>
        </Button>

        {draftMode && (
          <div className="mt-2 flex items-center justify-end gap-2 border-t border-nx-line pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="datagrid-columns-cancel"
              onClick={() => {
                setDraftVisibility({ ...initialDraftVisibility });
                setDraftOrder(columns.map((c) => c.key));
                setDraftPinning({ ...initialPinMap });
                setDraftResetSizing(false);
                onClose?.();
              }}
              className={cn("h-8 px-2.5 text-xs", styles.touchTarget)}
            >
              {t("crud.table.cancelColumns", { defaultValue: "Cancel" })}
            </Button>
            <Button
              type="button"
              size="sm"
              data-testid="datagrid-columns-apply"
              onClick={() => {
                onApplyDraft?.({
                  columnVisibility: draftVisibility,
                  columnOrder: draftOrder,
                  columnPinning: draftPinning,
                  ...(draftResetSizing ? { resetSizing: true } : {}),
                });
                setDraftResetSizing(false);
                onClose?.();
              }}
              className={cn("h-8 px-3 text-xs", styles.touchTarget)}
            >
              {t("crud.table.applyColumns", { defaultValue: "Apply" })}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
