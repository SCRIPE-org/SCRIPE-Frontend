"use client";

import React from "react";
import { Button } from "@core/ui/button";
import { cn } from "@core/common/utils";
import { X } from "lucide-react";
import { useCrudI18n } from "../hooks/useCrudI18n";
import styles from "./datagrid.module.css";
import type { DataGridFilterChip } from "./types";

export interface DataGridActiveFilterChipsProps {
  chips: DataGridFilterChip[];
  onRemoveChip?: (chipId: string) => void;
  onClearAll?: () => void;
  extraContent?: React.ReactNode;
}

/**
 * Accessible removable active filter chips strip (`V06.1 S04` `G-04`).
 * Uses softened `--nx-accent-wash` + `40%` `--nx-accent` border (never solid Signal Lime)
 * with `<bdi dir="ltr">` value isolation, individual remove triggers, and a `"Clear all"` reset.
 */
export function DataGridActiveFilterChips({
  chips,
  onRemoveChip,
  onClearAll,
  extraContent,
}: DataGridActiveFilterChipsProps) {
  const { t } = useCrudI18n();

  if (chips.length === 0 && !extraContent) {
    return null;
  }

  return (
    <div
      data-testid="datagrid-applied-filters"
      className="mt-2 flex flex-wrap items-center gap-1.5"
    >
      {chips.map((chip) => {
        const handleRemove =
          chip.onRemove ?? (onRemoveChip ? () => onRemoveChip(chip.id) : undefined);
        const accessibleChipText = chip.operatorLabel
          ? `${chip.fieldLabel} ${chip.operatorLabel} ${chip.valueLabel}`
          : `${chip.fieldLabel}: ${chip.valueLabel}`;

        return (
          <span
            key={chip.id}
            data-testid={`datagrid-filter-chip-${chip.id}`}
            className={cn(
              "inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-full ps-2.5 pe-1 text-xs font-semibold",
              styles.filterChip,
            )}
          >
            <span className="truncate font-medium text-nx-ink-2">{chip.fieldLabel}</span>
            {chip.operatorLabel && (
              <span className="truncate font-normal text-nx-ink-3">{chip.operatorLabel}</span>
            )}
            {chip.valueLabel && (
              <bdi dir="ltr" className="max-w-[180px] truncate font-semibold text-nx-accent">
                {chip.valueLabel}
              </bdi>
            )}
            {handleRemove && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                data-testid={`datagrid-remove-chip-${chip.id}`}
                onClick={handleRemove}
                aria-label={t("crud.table.removeFilter", {
                  label: accessibleChipText,
                  defaultValue: `Remove filter ${accessibleChipText}`,
                })}
                className={cn(
                  "h-5 w-5 shrink-0 rounded-full p-0 text-nx-accent hover:bg-nx-surface hover:text-nx-ink",
                  styles.touchTarget,
                )}
              >
                <X className="size-3" aria-hidden="true" />
              </Button>
            )}
          </span>
        );
      })}

      {extraContent}

      {onClearAll && (chips.length > 0 || Boolean(extraContent)) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="datagrid-clear-all-filters"
          onClick={onClearAll}
          className={cn(
            "h-7 px-2 text-xs font-medium text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink",
            styles.touchTarget,
          )}
        >
          {t("crud.table.clearAllFilters", { defaultValue: "Clear all" })}
        </Button>
      )}
    </div>
  );
}
