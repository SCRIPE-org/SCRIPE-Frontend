"use client";

import React, { memo } from "react";
import { Button } from "@core/ui/button";
import { LoadingRegion } from "@core/ui/loading-region";
import { SplitPaneSkeleton } from "@core/ui/skeleton-composites";
import { EmptyState } from "@core/ui/empty-state";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { cn } from "@core/common/utils";
import { Inbox } from "lucide-react";
import type { CrudColumn } from "../crud-columns-actions";

export interface CrudSplitPaneSectionProps<TItem = any> {
  items: TItem[];
  columns: CrudColumn<TItem>[];
  selectedId: string | null;
  onSelectId: (id: string) => void;
  loading?: boolean;
  renderSplitListItem?: (item: TItem, isSelected: boolean, index: number) => React.ReactNode;
  renderSplitDetail?: (item: TItem, actions: React.ReactNode) => React.ReactNode;
  renderRowActionButtons?: (item: TItem) => React.ReactNode;
  getItemDisplayName?: (item: TItem) => string;
  defaultTitle?: string;
  emptyState?: React.ReactNode;
  emptyLabel?: string;
}

function CrudSplitPaneSectionInner<TItem = any>({
  items = [],
  columns = [],
  selectedId,
  onSelectId,
  loading = false,
  renderSplitListItem,
  renderSplitDetail,
  renderRowActionButtons,
  getItemDisplayName,
  defaultTitle,
  emptyState,
  emptyLabel,
}: CrudSplitPaneSectionProps<TItem>) {
  const { t, direction } = useCrudI18n();
  const resolvedDefaultTitle =
    defaultTitle || t("crud.split.itemDetails", { defaultValue: "Item Details" });
  const resolvedEmptyLabel = emptyLabel || t("common.noData", { defaultValue: "No items" });

  if (loading) {
    return (
      <LoadingRegion loading={true} testId="crud-split-pane-loading">
        <div dir={direction}>
          <SplitPaneSkeleton
            rows={5}
            detailFields={Math.max(4, Math.min(6, columns.length || 6))}
          />
        </div>
      </LoadingRegion>
    );
  }

  const hasExplicitSelection = selectedId !== null && selectedId !== undefined && selectedId !== "";
  const matchedSelectedRow: any = hasExplicitSelection
    ? (items.find((r: any) => String(r?.id) === String(selectedId)) ?? null)
    : null;
  const selectedRow: any = hasExplicitSelection ? matchedSelectedRow : (items[0] ?? null);
  const isSelectionMissing = hasExplicitSelection && !matchedSelectedRow && items.length > 0;

  return (
    <div dir={direction} className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left List Pane */}
      <div className="min-w-0 space-y-2 rounded-nx-lg border border-nx-line bg-nx-surface p-3 lg:col-span-5 max-h-[calc(100dvh-260px)] overflow-y-auto">
        {items.length === 0
          ? emptyState || <EmptyState bare icon={Inbox} title={resolvedEmptyLabel} />
          : items.map((row: any, idx) => {
              const rowKey = String(row?.id ?? idx);
              const isCurrent = Boolean(selectedRow && String(row?.id) === String(selectedRow?.id));
              const primaryCol = columns[0];
              const secondaryCol = columns[1];
              const itemLabel = getItemDisplayName
                ? getItemDisplayName(row)
                : String(
                    (primaryCol ? row?.[primaryCol.key] : undefined) ??
                      row?.name ??
                      row?.title ??
                      row?.id ??
                      `${resolvedDefaultTitle} ${idx + 1}`,
                  );

              if (renderSplitListItem) {
                return (
                  <div key={rowKey} className="relative rounded-nx-md">
                    <Button
                      type="button"
                      variant="ghost"
                      aria-pressed={isCurrent}
                      aria-label={itemLabel}
                      onClick={() => onSelectId(String(row?.id))}
                      className="absolute inset-0 z-0 h-auto w-full rounded-nx-md p-0 text-start hover:bg-transparent active:shadow-none focus-visible:outline-none focus-visible:shadow-nx-focus"
                    />
                    <div className="relative z-10 pointer-events-none [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto [&_select]:pointer-events-auto">
                      {renderSplitListItem(row, isCurrent, idx)}
                    </div>
                  </div>
                );
              }

              const primaryRaw = primaryCol ? row[primaryCol.key] : row?.id;
              const secondaryRaw = secondaryCol ? row[secondaryCol.key] : undefined;

              return (
                <div key={rowKey} className="relative w-full">
                  <button
                    type="button"
                    aria-pressed={isCurrent}
                    aria-label={itemLabel}
                    onClick={() => onSelectId(String(row?.id))}
                    className={cn(
                      "absolute inset-0 z-0 h-full w-full cursor-pointer rounded-nx-md border transition-colors duration-nx-micro ease-nx-enter focus-visible:outline-none focus-visible:shadow-nx-focus motion-reduce:transition-none",
                      isCurrent
                        ? "border-nx-accent bg-nx-accent-wash before:absolute before:inset-y-1.5 before:start-0 before:w-0.5 before:rounded-full before:bg-nx-accent"
                        : "border-nx-line bg-nx-surface hover:border-nx-line-hi hover:bg-nx-hover",
                    )}
                  />
                  <div className="relative z-10 pointer-events-none flex w-full min-w-0 flex-col items-start p-3 text-start [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto [&_select]:pointer-events-auto">
                    <div
                      className={cn(
                        "w-full truncate text-sm font-medium text-nx-ink",
                        (primaryCol?.numeric || typeof primaryRaw === "number") && "tabular-nums",
                      )}
                    >
                      {primaryCol?.render
                        ? primaryCol.render(primaryRaw, row, idx)
                        : primaryCol
                          ? String(primaryRaw ?? row?.id ?? `#${idx + 1}`)
                          : String(row?.id ?? `#${idx + 1}`)}
                    </div>
                    {secondaryCol && (
                      <div
                        className={cn(
                          "mt-0.5 w-full truncate text-xs text-nx-ink-3",
                          (secondaryCol.numeric || typeof secondaryRaw === "number") &&
                            "tabular-nums",
                        )}
                      >
                        {secondaryCol.render
                          ? secondaryCol.render(secondaryRaw, row, idx)
                          : String(secondaryRaw ?? "")}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
      </div>

      {/* Right Detail Pane */}
      <div className="min-w-0 rounded-nx-lg border border-nx-line bg-nx-surface p-4 lg:col-span-7">
        {selectedRow ? (
          renderSplitDetail ? (
            renderSplitDetail(
              selectedRow,
              renderRowActionButtons ? renderRowActionButtons(selectedRow) : null,
            )
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-nx-line pb-3">
                <h3 className="min-w-0 truncate text-base font-semibold text-nx-ink">
                  {getItemDisplayName
                    ? getItemDisplayName(selectedRow)
                    : String(selectedRow?.name || selectedRow?.id || resolvedDefaultTitle)}
                </h3>
                {renderRowActionButtons?.(selectedRow)}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {columns.map((col, idx) => {
                  const detailRaw = selectedRow[col.key];
                  return (
                    <div
                      key={col.key}
                      className="rounded-nx-md border border-nx-line bg-nx-raised p-2.5 text-sm"
                    >
                      <div className="text-xs text-nx-ink-3">{col.label}</div>
                      <div
                        className={cn(
                          "mt-1 break-words font-medium text-nx-ink",
                          (col.numeric || typeof detailRaw === "number") && "tabular-nums",
                          col.align === "end" && "text-end",
                          col.align === "center" && "text-center",
                        )}
                      >
                        {col.render
                          ? col.render(detailRaw, selectedRow, idx)
                          : String(detailRaw ?? "—")}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )
        ) : isSelectionMissing ? (
          <EmptyState
            bare
            icon={Inbox}
            title={t("crud.split.selectionMissing", {
              defaultValue: "Selected item is not in the current view",
            })}
            action={
              items[0] ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onSelectId(String((items[0] as any)?.id ?? ""))}
                  className="min-h-9"
                >
                  {t("crud.split.selectFirst", { defaultValue: "View first item" })}
                </Button>
              ) : undefined
            }
          />
        ) : (
          emptyState || <EmptyState bare icon={Inbox} title={resolvedEmptyLabel} />
        )}
      </div>
    </div>
  );
}

export const CrudSplitPaneSection = memo(
  CrudSplitPaneSectionInner,
) as typeof CrudSplitPaneSectionInner;
