/**
 * ApiKeyActivityLog — Displays tabular log history and metrics for API key requests.
 */
"use client";

import { useMemo } from "react";
import { ApiKeyTimestamp, useApiKeyTimeFormat } from "./ApiKeyTimestamp";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Button } from "@core/ui/button";
import {
  TanStackCrudTable,
  CellStatusDot,
  CellNumeric,
  type CellStatusDotTone,
  type DataGridColumn,
} from "@core/crud";
import { RefreshCw, Logs } from "lucide-react";
import type { ActivityParams } from "../../domain/interfaces/IApiKeyDetailService";
import type { ApiKeyActivityEntry } from "../../domain/entities/ApiKeyActivity";
import { getStatusCodeGroup } from "../../domain/entities/ApiKeyActivity";
import { useI18n } from "@core/providers/i18n-provider";
import { ApiKeyActivityFilterBar } from "./ApiKeyActivityFilterBar";

/**
 * Properties passed to the ApiKeyActivityLog component.
 */
export interface ApiKeyActivityLogProps {
  /** Paginated activity log entries and total record count */
  activity: { items: ApiKeyActivityEntry[]; totalCount: number } | undefined;
  /** Whether activity items are currently loading */
  isLoading: boolean;
  params: ActivityParams;
  /** Callback fired when user selects a different page */
  onPageChange: (page: number) => void;
  /** Callback fired when filter criteria changes */
  onFilterChange: (filters: { endpoint?: string; method?: string; statusCode?: number }) => void;
  /** Callback fired when sorting column or direction changes */
  onSortChange: (sortBy: string, sortDesc: boolean) => void;
  /** Callback fired to reload log data */
  onRefresh: () => void;
}

/**
 * Map connecting HTTP response status groups to CellStatusDot semantic tones.
 */
const STATUS_TONE: Record<ReturnType<typeof getStatusCodeGroup>, CellStatusDotTone> = {
  "2xx": "success",
  "3xx": "warning",
  "4xx": "warning",
  "5xx": "danger",
  other: "danger",
};

/**
 * Renders the full API key activity log interface with filter controls, data table, and pagination.
 *
 * @param props Component properties.
 * @returns JSX card element containing the activity log table.
 */
export function ApiKeyActivityLog({
  activity,
  isLoading,
  params,
  onPageChange,
  onFilterChange,
  onSortChange,
  onRefresh,
}: ApiKeyActivityLogProps) {
  const { t } = useI18n();
  const timeFormat = useApiKeyTimeFormat();

  const { page, pageSize, sortBy, sortDesc = true } = params;
  const totalCount = activity?.totalCount ?? 0;
  const items = activity?.items ?? [];

  const columns = useMemo<DataGridColumn<ApiKeyActivityEntry>[]>(
    () => [
      {
        key: "method",
        label: t("apikeys.activity.method"),
        sortable: true,
        priority: "core",
        width: "100px",
        render: (_val, log) => (
          <bdi dir="ltr" className="font-mono text-xs font-semibold text-nx-ink">
            {log.method}
          </bdi>
        ),
      },
      {
        key: "endpoint",
        label: t("apikeys.activity.endpoint"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_val, log) => (
          <span
            dir="ltr"
            className="block max-w-md select-all truncate font-mono text-xs text-nx-ink rtl:text-right"
            title={log.endpoint}
          >
            {log.endpoint}
          </span>
        ),
      },
      {
        key: "status",
        label: t("apikeys.activity.status"),
        sortable: true,
        priority: "core",
        width: "120px",
        render: (_val, log) => (
          <CellStatusDot
            label={String(log.statusCode)}
            tone={STATUS_TONE[getStatusCodeGroup(log.statusCode)]}
            className="leading-normal [&>span:last-child]:py-0.5"
          />
        ),
      },
      {
        key: "latency",
        label: t("apikeys.activity.duration"),
        sortable: true,
        numeric: true,
        priority: "core",
        width: "120px",
        render: (_val, log) => (
          <CellNumeric
            value={log.responseTimeMs}
            suffix={
              <span className="text-xs text-nx-ink-2">{t("apikeys.stats.milliseconds")}</span>
            }
          />
        ),
      },
      {
        key: "ipAddress",
        label: t("apikeys.activity.ip"),
        priority: "secondary",
        width: "150px",
        render: (_val, log) => (
          <span
            dir="ltr"
            className="block select-all truncate font-mono text-xs text-nx-ink-2 rtl:text-right"
          >
            {log.ipAddress || "—"}
          </span>
        ),
      },
      {
        key: "time",
        label: t("apikeys.activity.time"),
        sortable: true,
        priority: "core",
        width: "180px",
        render: (_val, log) => <ApiKeyTimestamp value={log.requestedAt} format={timeFormat} />,
      },
    ],
    [t, timeFormat],
  );

  return (
    <Card className="flex min-h-[220px] min-w-0 flex-col gap-0 overflow-hidden border-nx-line bg-nx-surface">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-nx-line px-4 py-3 md:px-5">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
          <Logs className="size-4 shrink-0 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
          {t("apikeys.activity.title")}
        </CardTitle>
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9"
          onClick={onRefresh}
          disabled={isLoading}
          loading={isLoading}
          aria-label={t("common.refresh")}
        >
          {!isLoading && <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
        </Button>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col overflow-hidden p-0">
        {/* Filter Bar */}
        <ApiKeyActivityFilterBar
          applied={params}
          isLoading={isLoading}
          onFilterChange={onFilterChange}
        />

        {/* DataGrid Table + Pagination */}
        <div className="min-w-0 flex-1">
          <TanStackCrudTable<ApiKeyActivityEntry>
            tableId="user.apikeys.activity"
            className="gap-0 [&_[data-scripe-grid-surface]]:rounded-none [&_[data-scripe-grid-surface]]:border-0 [&_[data-scripe-grid-surface]]:bg-transparent [&_thead_th]:bg-nx-raised/60 [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:text-nx-ink-3"
            data={items}
            columns={columns}
            loading={isLoading}
            enableResponsiveColumns
            enableDensityToggle
            onRefresh={onRefresh}
            sortColumn={sortBy}
            sortDirection={sortDesc ? "desc" : "asc"}
            onSortChange={(col, dir) => onSortChange(col, dir === "desc")}
            emptyMessage={t("apikeys.activity.noLogs")}
            hidePagination={false}
            pagination={{
              currentPage: page,
              pageSize,
              totalCount,
              onPageChange,
            }}
          />
        </div>
      </CardContent>
    </Card>
  );
}
