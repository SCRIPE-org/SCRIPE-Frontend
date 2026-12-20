import type { ReactNode } from "react";
import { Inbox } from "lucide-react";
import { cn } from "@core/common/utils";
import { Card } from "@core/ui/card";
import { DetailSheet, DetailSheetHeader, DetailSheetBody } from "@core/ui/detail-sheet";
import { EmptyState } from "@core/ui/empty-state";
import { Skeleton } from "@core/ui/skeleton";
import type { CrudConfig } from "../crud-config";
import type { CrudColumn } from "../crud-columns-actions";
import { useCrudI18n } from "../hooks/useCrudI18n";

interface InspectorProps<T> {
  config?: Pick<CrudConfig<T>, "renderSplitDetail" | "getItemDisplayName" | "splitInspectorWidth">;
  title: string;
  columns: readonly CrudColumn<T>[];
  desktopInspectorItem: T | null;
  explicitSelectedSplitItem: T | null;
  isBelowLg: boolean;
  loading?: boolean;
  onClear: () => void;
  renderRowActionButtons: (item: T) => ReactNode;
  children: ReactNode;
}

export function CrudOperationalInspector<T>({
  config,
  title,
  columns,
  desktopInspectorItem,
  explicitSelectedSplitItem,
  isBelowLg,
  loading,
  onClear,
  renderRowActionButtons,
  children,
}: InspectorProps<T>) {
  const { t } = useCrudI18n();
  const resolveSplitItemTitle = (item: T): string => {
    if (config?.getItemDisplayName) {
      return config.getItemDisplayName(item);
    }
    const primaryCol = columns[0];
    const row = item as Record<string, unknown>;
    return String(
      (primaryCol ? row?.[primaryCol.key] : undefined) ??
        row?.name ??
        row?.title ??
        row?.id ??
        title,
    );
  };

  const renderOperationalInspectorBody = (item: T, includeHeader = true) => {
    if (config?.renderSplitDetail) {
      return config.renderSplitDetail(item, renderRowActionButtons(item));
    }
    return (
      <div className="space-y-4">
        {includeHeader && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-nx-line pb-3">
            <h3 className="min-w-0 truncate text-base font-semibold text-nx-ink">
              {resolveSplitItemTitle(item)}
            </h3>
            {renderRowActionButtons(item)}
          </div>
        )}
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {columns.map((col, idx) => {
            const detailRaw = (item as Record<string, unknown>)?.[col.key];
            return (
              <div
                key={col.key}
                className="rounded-nx-md border border-nx-line bg-nx-raised p-2.5 text-sm"
              >
                <dt className="text-xs text-nx-ink-3">{col.label}</dt>
                <dd
                  className={cn(
                    "mt-1 break-words font-medium text-nx-ink",
                    (col.numeric || typeof detailRaw === "number") && "tabular-nums",
                    col.align === "end" && "text-end",
                    col.align === "center" && "text-center",
                  )}
                >
                  {col.render ? col.render(detailRaw, item, idx) : String(detailRaw ?? "—")}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    );
  };

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">{children}</div>
        <aside className="hidden min-w-0 lg:sticky lg:top-4 lg:col-span-4 lg:block">
          <Card className="flex max-h-[calc(100dvh-8rem)] flex-col overflow-hidden border-nx-line bg-nx-surface">
            <div className="custom-scrollbar flex-1 overflow-y-auto p-4">
              {desktopInspectorItem ? (
                renderOperationalInspectorBody(desktopInspectorItem, true)
              ) : loading ? (
                <div
                  className="space-y-3"
                  aria-busy="true"
                  aria-label={t("common.loading", { defaultValue: "Loading" })}
                >
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-14 w-full rounded-nx-md" />
                  <Skeleton className="h-14 w-full rounded-nx-md" />
                </div>
              ) : (
                <EmptyState
                  bare
                  icon={Inbox}
                  title={t("crud.split.selectRecord", {
                    defaultValue: "Select a record to inspect",
                  })}
                />
              )}
            </div>
          </Card>
        </aside>
      </div>

      {isBelowLg && explicitSelectedSplitItem && (
        <DetailSheet
          open={true}
          onOpenChange={(open) => {
            if (!open) onClear();
          }}
          title={resolveSplitItemTitle(explicitSelectedSplitItem)}
          width={config?.splitInspectorWidth ?? "lg"}
          side="end"
        >
          {config?.renderSplitDetail ? (
            <DetailSheetBody className="p-5 pt-12 sm:p-6">
              {renderOperationalInspectorBody(explicitSelectedSplitItem, true)}
            </DetailSheetBody>
          ) : (
            <>
              <DetailSheetHeader className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-nx-ink truncate">
                  {resolveSplitItemTitle(explicitSelectedSplitItem)}
                </h3>
                {renderRowActionButtons(explicitSelectedSplitItem)}
              </DetailSheetHeader>
              <DetailSheetBody className="p-5 sm:p-6">
                {renderOperationalInspectorBody(explicitSelectedSplitItem, false)}
              </DetailSheetBody>
            </>
          )}
        </DetailSheet>
      )}
    </>
  );
}
