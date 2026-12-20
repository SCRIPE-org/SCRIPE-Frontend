import type { ReactNode } from "react";
import { LoadingRegion } from "@core/ui/loading-region";
import { KanbanSkeleton } from "@core/ui/skeleton-composites";
import type { CrudColumn, CrudViewMode } from "../crud-columns-actions";
import type { CrudConfig } from "../crud-config";
import { GenericWorkflowKanban } from "../kanban";
import { resolveCrudBoard } from "../kanban/resolveCrudBoard";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { CrudCalendarSection } from "./CrudCalendarSection";
import { CrudCardGridSection } from "./CrudCardGridSection";
import { CrudSplitPaneSection } from "./CrudSplitPaneSection";

interface LayoutProps<T> {
  mode: Exclude<CrudViewMode, "Table">;
  config?: CrudConfig<T>;
  items: T[];
  columns: CrudColumn<T>[];
  loading: boolean;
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
  renderRowActionButtons,
  emptyState,
  title,
  selectedId,
  onSelectId,
}: LayoutProps<T>) {
  const { t } = useCrudI18n();
  const shared = {
    items,
    columns,
    loading,
    renderRowActionButtons,
    emptyState,
    emptyLabel: t("common.noData"),
  };
  switch (mode) {
    case "CardGrid":
      return (
        <CrudCardGridSection<T>
          {...shared}
          renderCardGridItem={config?.renderCardGridItem}
          cardGridClassName={config?.cardGridClassName}
          getCardClassName={config?.getCardClassName}
        />
      );
    case "Calendar":
      return (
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
    case "SplitPane":
      return (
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
    case "Kanban":
      if (config?.customKanbanContent)
        return loading ? (
          <LoadingRegion loading testId="crud-kanban-loading">
            <KanbanSkeleton />
          </LoadingRegion>
        ) : (
          <>{config.customKanbanContent}</>
        );
      return (
        <GenericWorkflowKanban<T>
          {...shared}
          config={resolveCrudBoard(config, columns, items, t)}
        />
      );
  }
}
