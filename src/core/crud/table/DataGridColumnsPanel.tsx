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
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import type { DataGridColumn } from "./types";

export interface DataGridColumnsPanelProps<TItem = unknown> {
  /** Ordered list of live DataGrid columns */
  columns: DataGridColumn<TItem>[];
  /** Effective per-column visibility for the current layout */
  effectiveVisibility: Record<string, boolean>;
  /** Toggle visibility of an unlocked column */
  onToggleColumnVisibility: (columnId: string, visible: boolean) => void;
  /** Persist reordered column keys */
  onReorderColumns: (nextOrder: string[]) => void;
  /** Restore default column visibility, order, and sizing */
  onResetColumns: () => void;
  /** Optional close handler (renders header close button inside desktop popover) */
  onClose?: () => void;
  /** Render the panel title/close header (false when hosted inside a titled Sheet) */
  showHeader?: boolean;
}

function moveColumnKeyInOrder(
  columns: DataGridColumn<unknown>[],
  sourceKey: string,
  targetIndex: number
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
 * drag-and-drop plus accessible Up/Down column reordering, layout hidden counter, and reset.
 */
export function DataGridColumnsPanel<TItem>({
  columns,
  effectiveVisibility,
  onToggleColumnVisibility,
  onReorderColumns,
  onResetColumns,
  onClose,
  showHeader = true,
}: DataGridColumnsPanelProps<TItem>) {
  const { t } = useCrudI18n();
  const checkboxIdPrefix = React.useId();
  const [searchQuery, setSearchQuery] = useState("");
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredColumns = useMemo(() => {
    if (!normalizedQuery) return columns;
    return columns.filter(
      (col) =>
        col.label.toLowerCase().includes(normalizedQuery) ||
        col.key.toLowerCase().includes(normalizedQuery)
    );
  }, [columns, normalizedQuery]);

  const hiddenCount = useMemo(
    () => columns.filter((col) => effectiveVisibility[col.key] === false).length,
    [columns, effectiveVisibility]
  );

  const fullIndexByKey = useMemo(() => {
    const map = new Map<string, number>();
    columns.forEach((col, index) => map.set(col.key, index));
    return map;
  }, [columns]);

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
              className="h-7 w-7 p-0 text-nx-ink-3 hover:text-nx-ink"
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
            const isChecked = isLocked || effectiveVisibility[col.key] !== false;
            const checkboxId = `${checkboxIdPrefix}-col-vis-${col.key}`;

            const canMoveUp =
              !isLocked && fullIndex > 0 && !columns[fullIndex - 1]?.locked;
            const canMoveDown =
              !isLocked &&
              fullIndex >= 0 &&
              fullIndex < columns.length - 1 &&
              !columns[fullIndex + 1]?.locked;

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
                    columns as DataGridColumn<unknown>[],
                    source,
                    fullIndex
                  );
                  if (next) onReorderColumns(next);
                }}
                onDragEnd={() => {
                  setDraggedKey(null);
                  setDragOverKey(null);
                }}
                className={cn(
                  "flex min-h-8 items-center gap-2 rounded-nx-sm px-1.5 py-1 transition-colors duration-nx-micro hover:bg-nx-hover",
                  dragOverKey === col.key && "bg-nx-accent-wash ring-1 ring-nx-accent",
                  draggedKey === col.key && "opacity-60"
                )}
              >
                <Checkbox
                  id={checkboxId}
                  checked={isChecked}
                  disabled={isLocked}
                  onCheckedChange={(value) => {
                    if (isLocked) return;
                    onToggleColumnVisibility(col.key, Boolean(value));
                  }}
                />
                <label
                  htmlFor={checkboxId}
                  className={cn(
                    "min-w-0 flex-1 truncate text-xs font-medium text-nx-ink",
                    isLocked ? "cursor-default" : "cursor-pointer"
                  )}
                >
                  {col.label}
                </label>

                {isLocked ? (
                  <Lock
                    className="size-3.5 shrink-0 text-nx-ink-3"
                    aria-label={t("crud.table.lockedColumn", { defaultValue: "Locked column" })}
                  />
                ) : (
                  <div className="flex shrink-0 items-center gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={!canMoveUp}
                      onClick={() => {
                        const next = moveColumnKeyInOrder(
                          columns as DataGridColumn<unknown>[],
                          col.key,
                          fullIndex - 1
                        );
                        if (next) onReorderColumns(next);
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
                          columns as DataGridColumn<unknown>[],
                          col.key,
                          fullIndex + 1
                        );
                        if (next) onReorderColumns(next);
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
                  </div>
                )}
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
          onClick={onResetColumns}
          className="mt-1 h-8 w-full justify-start gap-2 px-1.5 text-xs font-medium text-nx-ink hover:bg-nx-hover"
        >
          <RotateCcw className="size-3.5 text-nx-ink-3" aria-hidden="true" />
          <span>
            {t("crud.table.restoreDefaultColumns", {
              defaultValue: "Restore default columns",
            })}
          </span>
        </Button>
      </div>
    </div>
  );
}
