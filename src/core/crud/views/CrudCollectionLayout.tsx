import type { ReactNode } from "react";
import { LoadingRegion } from "@core/ui/loading-region";
import { ErrorMessage } from "@core/ui/error-message";
import { KanbanSkeleton } from "@core/ui/skeleton-composites";
import type { CrudColumn, CrudViewMode } from "../crud-columns-actions";
import type { CrudConfig } from "../crud-config";
import { GenericWorkflowKanban } from "../kanban";
import { resolveCrudBoard } from "../kanban/resolveCrudBoard";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { DataGridFooter } from "../table/DataGridFooter";
import type { TanStackCrudTablePagination } from "../table/types";
import { CrudCalendarSection } from "./CrudCalendarSection";
import { CrudCardGridSection } from "./CrudCardGridSection";
import { CrudSplitPaneSection } from "./CrudSplitPaneSection";

interface LayoutProps<T> {
  mode: Exclude<CrudViewMode, "Table">;
  config?: CrudConfig<T>;
  items: T[];
  columns: CrudColumn<T>[];
  loading: boolean;
  isRefreshing?: boolean;
  error?: string | null;
  onRetry?: () => void;
  pagination?: TanStackCrudTablePagination;
  renderRowActionButtons: (row: T) => ReactNode;
  emptyState?: ReactNode;
  title: string;
  selectedId: string | null;
  onSelectId: (id: string) => void;
}

export function CrudCollectionLayout<T>({
  mode,
  config,
  items,
  columns,
  loading,
  isRefreshing = false,
  error,
  onRetry,
  pagination,
  renderRowActionButtons,
  emptyState,
  title,
  selectedId,
  onSelectId,
}: LayoutProps<T>) {
  const { t } = useCrudI18n();
  if (error && items.length === 0) {
    return <ErrorMessage message={error} onRetry={onRetry} />;
  }
  const shared = {
    items,
    columns,
    loading,
    renderRowActionButtons,
    emptyState,
    emptyLabel: t("common.noData"),
  };
  let body: ReactNode;
  switch (mode) {
    case "CardGrid":
      body = (
        <CrudCardGridSection<T>
          {...shared}
          isRefreshing={isRefreshing}
          renderCardGridItem={config?.renderCardGridItem}
          cardGridClassName={config?.cardGridClassName}
          getCardClassName={config?.getCardClassName}
        />
      );
      break;
    case "Calendar":
      body = (
        <CrudCalendarSection<T>
          {...shared}
          calendarDateField={config?.calendarDateField}
          calendarGroupFormatter={config?.calendarGroupFormatter}
          renderCalendarItem={config?.renderCalendarItem}
          calendarLayout={config?.calendarLayout}
          calendarMonth={config?.calendarMonth}
          onCalendarMonthChange={config?.onCalendarMonthChange}
          timeZone={config?.calendarTimeZone}
        />
      );
      break;
    case "SplitPane":
      body = (
        <CrudSplitPaneSection<T>
          {...shared}
          selectedId={selectedId}
          onSelectId={onSelectId}
          renderSplitListItem={config?.renderSplitListItem}
          renderSplitDetail={config?.renderSplitDetail}
          getItemDisplayName={config?.getItemDisplayName}
          defaultTitle={title}
        />
      );
      break;
    case "Kanban":
      body = config?.customKanbanContent ? (
        loading ? (
          <LoadingRegion loading testId="crud-kanban-loading">
            <KanbanSkeleton />
          </LoadingRegion>
        ) : (
          <>{config.customKanbanContent}</>
        )
      ) : (
        <GenericWorkflowKanban<T>
          {...shared}
          config={resolveCrudBoard(config, columns, items, t)}
        />
      );
      break;
  }

  const showFooter = Boolean(
    pagination &&
    typeof pagination.onPageChange === "function" &&
    (pagination.pagesCount ?? 1) > 1 &&
    !loading,
  );

  return (
    <div
      className="flex min-w-0 flex-col gap-3"
      data-testid={`crud-collection-${mode.toLowerCase()}`}
      data-refreshing={isRefreshing ? "true" : undefined}
    >
      {body}
      {showFooter && pagination && (
        <div className="overflow-hidden rounded-nx-card border border-nx-line">
          <DataGridFooter
            pagination={pagination}
            fallbackItemCount={items.length}
            loading={loading}
          />
        </div>
      )}
    </div>
  );
}
