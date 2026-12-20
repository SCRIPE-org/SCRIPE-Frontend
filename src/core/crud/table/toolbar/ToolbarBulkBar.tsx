"use client";
import React from "react";
import { Button } from "@core/ui/button";
import { cn, resolveIntlLocale } from "@core/common/utils";
import { useCrudI18n } from "../../hooks/useCrudI18n";
import { Check, Minimize2, X } from "lucide-react";
import styles from "../datagrid.module.css";
import type { DataGridToolbarProps } from "../DataGridToolbar";
import type { useToolbarBulkActions } from "./useToolbarBulkActions";
export function ToolbarBulkBar<TItem>({
  currentPageRowCount = 0,
  totalMatchingCount = 0,
  selectAllMatching = false,
  onSelectAllMatchingChange,
  onClearSelection,
  enableFocusMode = false,
  focusMode = false,
  onFocusModeChange,
  bulk,
  moreMenu,
}: Pick<
  DataGridToolbarProps<TItem>,
  | "currentPageRowCount"
  | "totalMatchingCount"
  | "selectAllMatching"
  | "onSelectAllMatchingChange"
  | "onClearSelection"
  | "enableFocusMode"
  | "focusMode"
  | "onFocusModeChange"
> & { bulk: ReturnType<typeof useToolbarBulkActions>; moreMenu: React.ReactNode }) {
  const { t, language } = useCrudI18n();
  const intlLocale = resolveIntlLocale(language);
  const {
    visibleBulkActions,
    selectedCount,
    canExecute,
    triggerBulkAction,
    canOfferSelectAllMatching,
  } = bulk;
  return (
    <div
      data-testid="datagrid-bulk-bar"
      className="flex min-h-8 flex-wrap items-center justify-between gap-2"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span
          aria-hidden="true"
          className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-nx-sm bg-nx-accent-fill text-nx-on-fill"
        >
          <Check className="h-3 w-3" strokeWidth={3} />
        </span>
        <span className="text-xs font-semibold text-nx-ink tabular-nums">
          {t("crud.table.selectedCount", {
            count: selectedCount.toLocaleString(intlLocale),
            defaultValue: `${selectedCount.toLocaleString(intlLocale)} selected`,
          })}
        </span>

        {canOfferSelectAllMatching &&
          (selectAllMatching ? (
            <span
              data-testid="datagrid-all-matching-active"
              className="rounded-full border border-nx-accent bg-nx-accent-wash px-2.5 py-0.5 text-xs font-semibold text-nx-accent tabular-nums"
            >
              {t("crud.table.allMatchingSelectedNotice", {
                count: selectedCount,
                defaultValue: `All ${selectedCount} matching records selected.`,
              })}
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-nx-ink-2">
              <span className="tabular-nums">
                {t("crud.table.allPageSelectedNotice", {
                  count: currentPageRowCount,
                  defaultValue: `All ${currentPageRowCount} on this page selected.`,
                })}
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                data-testid="datagrid-select-all-matching"
                onClick={() => onSelectAllMatchingChange?.(true)}
                className={cn(
                  "h-7 px-2.5 text-xs font-semibold text-nx-accent tabular-nums",
                  styles.touchRowTarget,
                )}
              >
                <bdi dir="ltr">
                  {t("crud.table.selectAllMatching", {
                    count: totalMatchingCount,
                    defaultValue: `Select all ${totalMatchingCount} matching`,
                  })}
                </bdi>
              </Button>
            </div>
          ))}
      </div>

      <div className="ms-auto flex flex-wrap items-center gap-1.5">
        {visibleBulkActions.map((action, idx) => {
          const isAllowed = canExecute(action);
          return (
            <Button
              key={idx}
              type="button"
              variant={action.variant ?? "outline"}
              size="sm"
              disabled={!isAllowed}
              onClick={() => triggerBulkAction(action)}
              className={cn("h-8 gap-1.5 px-2.5 text-xs", styles.touchRowTarget, action.className)}
            >
              {action.icon && <span aria-hidden="true">{action.icon}</span>}
              <span>{action.label.replace("{count}", String(selectedCount))}</span>
            </Button>
          );
        })}

        {enableFocusMode && focusMode && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-pressed={true}
            data-testid="datagrid-exit-focus"
            onClick={() => onFocusModeChange?.(false)}
            className={cn("h-8 gap-1.5 px-2.5 text-xs font-semibold", styles.touchRowTarget)}
          >
            <Minimize2 className="size-3.5" aria-hidden="true" />
            <span>{t("crud.table.exitFocusMode", { defaultValue: "Exit focus" })}</span>
          </Button>
        )}

        {moreMenu && <div className="hidden md:block">{moreMenu}</div>}

        {onClearSelection && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              if (selectAllMatching) {
                onSelectAllMatchingChange?.(false);
              }
              onClearSelection();
            }}
            aria-label={t("common.clearSelection", { defaultValue: "Clear Selection" })}
            className={cn("h-8 w-8 p-0 text-nx-ink-2 hover:text-nx-ink", styles.touchTarget)}
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  );
}
