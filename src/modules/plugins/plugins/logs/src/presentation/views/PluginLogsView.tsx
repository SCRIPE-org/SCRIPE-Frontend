"use client";

import { useMemo } from "react";
import { useLogsViewModel } from "../viewmodels/useLogsViewModel";
import { Button } from "@core/ui/button";
import { ErrorMessage } from "@core/ui/error-message";
import {
  TanStackCrudTable,
  CellDate,
  CellNumeric,
  CellStatusDot,
  type DataGridColumn,
} from "@core/crud";
import { RefreshCw, Activity } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type { PluginExecutionLog } from "../../domain/entities/PluginExecutionLog";

interface PluginLogsViewProps {
  installationId: string;
}

/**
 * Presentation UI component rendering the plugin execution logs view via `TanStackCrudTable`.
 */
export function PluginLogsView({ installationId }: PluginLogsViewProps) {
  const { t } = useI18n();
  const {
    logs,
    isLoading,
    isError,
    refetch,
    page,
    pageSize,
    totalPages,
    goToPage,
    totalCount,
    sortBy,
    sortDirection,
    handleSortChange,
  } = useLogsViewModel(installationId);

  const columns = useMemo<DataGridColumn<PluginExecutionLog>[]>(
    () => [
      {
        key: "isSuccess",
        label: t("plugins.logsColStatus"),
        priority: "core",
        sortable: true,
        render: (_value, log) => (
          <CellStatusDot
            tone={log.isSuccess ? "success" : "danger"}
            label={log.isSuccess ? t("plugins.logsStatusOk") : t("plugins.logsStatusFail")}
          />
        ),
      },
      {
        key: "endpoint",
        label: t("plugins.logsColEndpoint"),
        priority: "core",
        sortable: true,
        locked: true,
        render: (_value, log) => (
          <div className="flex min-w-0 items-center gap-2">
            {log.statusCode != null && (
              <span className="shrink-0 text-xs text-nx-ink-3 tabular-nums" dir="ltr">
                {log.statusCode}
              </span>
            )}
            <code className="truncate font-mono text-xs text-nx-ink-2" dir="ltr">
              {log.endpoint}
            </code>
          </div>
        ),
      },
      {
        key: "durationMs",
        label: t("plugins.logsColDuration"),
        priority: "secondary",
        sortable: true,
        numeric: true,
        align: "end",
        render: (_value, log) => (
          <CellNumeric value={log.durationMs} suffix="ms" tone="muted" align="end" />
        ),
      },
      {
        key: "executedAt",
        label: t("plugins.logsColExecutedAt"),
        priority: "secondary",
        sortable: true,
        render: (_value, log) => <CellDate value={log.executedAt} format="datetime" muted />,
      },
    ],
    [t],
  );

  if (isError) {
    return (
      <ErrorMessage message={t("plugins.logsError")} onRetry={() => refetch()} className="py-16" />
    );
  }

  return (
    <TanStackCrudTable
      tableId="plugins.logs"
      data={logs}
      columns={columns}
      loading={isLoading}
      enableResponsiveColumns
      enableColumnVisibility
      enableDensityToggle
      sortColumn={sortBy}
      sortDirection={sortDirection}
      onSortChange={handleSortChange}
      onRefresh={() => void refetch()}
      toolbarLeading={
        <span className="text-xs text-nx-ink-3 tabular-nums">
          {t("plugins.logsTotalExecutions", { count: String(totalCount) })}
        </span>
      }
      toolbarTrailing={
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => refetch()}
          aria-label={t("common.refresh")}
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      }
      pagination={{
        currentPage: page,
        pageSize,
        itemsCount: totalCount,
        pagesCount: totalPages,
        onPageChange: goToPage,
      }}
      hidePagination={totalPages <= 1}
      emptyState={
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <Activity className="h-7 w-7 text-nx-ink-3" aria-hidden="true" />
          <p className="text-sm text-nx-ink-2">{t("plugins.logsEmpty")}</p>
        </div>
      }
    />
  );
}
