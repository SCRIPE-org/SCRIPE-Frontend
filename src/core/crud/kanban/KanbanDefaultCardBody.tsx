"use client";

import React, { memo } from "react";
import { Card } from "@core/ui/card";
import { cn } from "@core/common/utils";
import type { CrudColumn } from "../components/generic-crud-view";

export interface KanbanDefaultCardBodyProps<TItem = any> {
  item: TItem;
  index: number;
  resolvedTitle: string;
  densityClasses: string;
  isSelected: boolean;
  columns?: CrudColumn<any>[];
  actionButtons: React.ReactNode;
  gripIndicator: React.ReactNode;
  selectionCheckbox: React.ReactNode;
  pendingIndicator: React.ReactNode;
  moveMenuControl: React.ReactNode;
}

/** Default matte Kanban card body used when a consumer does not provide a custom `renderCard` renderer. */
export const KanbanDefaultCardBody = memo(function KanbanDefaultCardBody({
  item,
  index,
  resolvedTitle,
  densityClasses,
  isSelected,
  columns,
  actionButtons,
  gripIndicator,
  selectionCheckbox,
  pendingIndicator,
  moveMenuControl,
}: KanbanDefaultCardBodyProps) {
  const rawItem = item as any;

  return (
    <Card
      className={cn(
        "flex flex-col justify-between rounded-nx-md border bg-nx-raised transition-colors",
        isSelected
          ? "border-nx-accent-fill ring-1 ring-nx-accent"
          : "border-nx-line hover:border-[color:color-mix(in_srgb,var(--nx-accent)_45%,var(--nx-line-hi))] group-focus-visible:border-nx-accent",
        densityClasses,
      )}
    >
      {gripIndicator}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          {selectionCheckbox}
          <span className="font-semibold text-nx-ink truncate flex-1">{resolvedTitle}</span>
          {pendingIndicator}
          {moveMenuControl}
        </div>
        {columns && columns.length > 0 && (
          <div className="space-y-1 pt-1">
            {columns.slice(0, 3).map((col) => {
              const rawVal = rawItem?.[col.key];
              return (
                <div key={col.key} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-nx-ink-3 truncate">{col.label}</span>
                  <span
                    className={cn(
                      "font-medium text-nx-ink-2 truncate",
                      typeof rawVal === "number" && "tabular-nums",
                    )}
                  >
                    {col.render ? col.render(rawVal, item, index) : String(rawVal ?? "—")}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {actionButtons && (
        <div
          className="border-t border-nx-line pt-2 mt-2 flex items-center justify-end gap-1"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {actionButtons}
        </div>
      )}
    </Card>
  );
}) as <TItem = any>(props: KanbanDefaultCardBodyProps<TItem>) => React.ReactElement | null;
