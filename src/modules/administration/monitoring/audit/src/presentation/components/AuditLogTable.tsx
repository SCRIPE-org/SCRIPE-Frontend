"use client";

import { memo, useMemo } from "react";
import { cn } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import {
  TanStackCrudTable,
  CellAvatar,
  CellDate,
  CellIdentity,
  CellStatusDot,
  type CellStatusDotTone,
  type DataGridColumn,
} from "@core/crud";
import { Button } from "@core/ui/button";
import { EmptyState } from "@core/ui/empty-state";
import { Eye, FileText } from "lucide-react";
import type { AuditLogPage, AuditLogEntry } from "../../domain/entities/AuditEntities";

const ACTION_CHIP_CLASSES: Record<CellStatusDotTone, string> = {
  neutral: "bg-nx-raised text-nx-ink-2",
  accent: "bg-nx-accent-wash text-nx-accent",
  success: "bg-success/10 text-success",
  warning: "bg-warning/15 text-nx-warning-strong",
  danger: "bg-destructive/10 text-destructive",
  info: "bg-info/10 text-info",
};

interface Props {
  data: AuditLogPage | undefined;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  onRowClick: (id: string) => void;
  onPageChange: (page: number) => void;
  pageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  sortColumn?: string;
  sortDirection?: "asc" | "desc";
  onSortChange?: (column: string, direction: "asc" | "desc") => void;
  onRefresh?: () => void;
}

function getActionTone(eventType: string): CellStatusDotTone {
  if (
    eventType.includes("Create") ||
    eventType.includes("Assigned") ||
    eventType.includes("Granted")
  ) {
    return "success";
  }
  if (
    eventType.includes("Delete") ||
    eventType.includes("Revoked") ||
    eventType.includes("Denied")
  ) {
    return "danger";
  }
  if (
    eventType.includes("Update") ||
    eventType.includes("StatusChanged") ||
    eventType.includes("Transfer")
  ) {
    return "info";
  }
  if (eventType.includes("Login") || eventType.includes("Token")) {
    return "accent";
  }
  if (
    eventType.includes("Password") ||
    eventType.includes("TwoFactor") ||
    eventType.includes("Locked")
  ) {
    return "warning";
  }
  return "neutral";
}

function getSeverityMeta(
  log: AuditLogEntry,
  successLabel: string,
): { tone: CellStatusDotTone; label: string } {
  if (!log.isSuccess) {
    if (
      log.eventType.includes("Denied") ||
      log.eventType.includes("Locked") ||
      log.eventType.includes("Delete")
    ) {
      return { tone: "danger", label: "Critical" };
    }
    return { tone: "warning", label: "Warning" };
  }
  if (log.eventType.includes("Delete") || log.eventType.includes("Password")) {
    return { tone: "warning", label: "Warning" };
  }
  return { tone: "success", label: successLabel };
}

/**
 * AuditLogTable
 */
export const AuditLogTable = memo(function AuditLogTable({
  data,
  isLoading,
  error,
  onRetry,
  onRowClick,
  onPageChange,
  pageSize = 20,
  onPageSizeChange,
  sortColumn,
  sortDirection,
  onSortChange,
  onRefresh,
}: Props) {
  const { t } = useI18n();

  const columns = useMemo<DataGridColumn<AuditLogEntry>[]>(() => {
    const userLabel = t("audit.badges.user") || "User";
    const successLabel = t("audit.filters.success") || "Success";

    return [
      {
        key: "timestamp",
        label: t("audit.table.timestamp") || "Timestamp (UTC)",
        priority: "core",
        sortable: true,
        locked: true,
        width: "165px",
        render: (_, log) => <CellDate value={log.timestamp} format="datetime" muted />,
      },
      {
        key: "username",
        label: t("audit.table.user") || "Actor",
        priority: "core",
        sortable: true,
        minWidth: 170,
        render: (_, log) => (
          <CellAvatar
            name={log.username ?? "System"}
            subtitle={log.isOperationalUser ? userLabel : undefined}
            size="sm"
          />
        ),
      },
      {
        key: "tenantId",
        label: t("audit.table.tenant") || "Scope",
        priority: "secondary",
        sortable: true,
        width: "130px",
        render: (_, log) => (
          <span
            className={cn(
              "inline-flex items-center whitespace-nowrap rounded-nx-sm px-2 py-0.5 text-xs font-medium",
              log.tenantId ? "bg-nx-raised text-nx-ink-2" : "bg-nx-accent-wash text-nx-accent",
            )}
          >
            {log.tenantId ? `Tenant #${log.tenantId.slice(0, 6)}` : "Platform"}
          </span>
        ),
      },
      {
        key: "eventType",
        label: t("audit.table.eventType") || "Action",
        priority: "core",
        sortable: true,
        minWidth: 160,
        render: (_, log) => (
          <span
            className={cn(
              "inline-flex items-center whitespace-nowrap rounded-nx-sm px-2 py-0.5 text-xs font-medium",
              ACTION_CHIP_CLASSES[getActionTone(log.eventType)],
            )}
          >
            {log.eventType}
          </span>
        ),
      },
      {
        key: "entityType",
        label: t("audit.table.entity") || "Resource",
        priority: "secondary",
        sortable: true,
        minWidth: 140,
        render: (_, log) =>
          log.entityType ? (
            <CellIdentity
              primary={log.entityType}
              secondary={log.entityId ? `#${log.entityId.slice(0, 8)}` : undefined}
            />
          ) : (
            <span className="text-nx-ink-3">-</span>
          ),
      },
      {
        key: "ipAddress",
        label: t("audit.table.origin") || "Origin / Client",
        priority: "detail",
        sortable: true,
        minWidth: 170,
        maxWidth: 240,
        render: (_, log) => (
          <CellIdentity
            primary={
              <span dir="ltr" className="tabular-nums">
                {log.ipAddress ?? "-"}
              </span>
            }
            secondary={
              log.endpoint
                ? `${log.httpMethod ? `${log.httpMethod} ` : ""}${log.endpoint}`
                : undefined
            }
          />
        ),
      },
      {
        key: "isSuccess",
        label: t("audit.table.status") || "Status",
        priority: "core",
        sortable: true,
        align: "center",
        width: "120px",
        render: (_, log) => {
          const severity = getSeverityMeta(log, successLabel);
          return <CellStatusDot tone={severity.tone} label={severity.label} />;
        },
      },
    ];
  }, [t]);

  return (
    <div aria-live="polite">
      <TanStackCrudTable
        tableId="monitoring.audit-logs"
        data={data?.items ?? []}
        columns={columns}
        loading={isLoading}
        error={error ? t("common.error") : null}
        onRetry={onRetry}
        onRowClick={(log) => onRowClick(log.id)}
        enableResponsiveColumns
        enableColumnVisibility
        enableDensityToggle
        sortColumn={sortColumn}
        sortDirection={sortDirection}
        onSortChange={onSortChange}
        onRefresh={onRefresh}
        renderActions={(log) => (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 cursor-pointer text-nx-ink-3 hover:text-nx-ink"
            aria-label={t("common.view")}
            onClick={(e) => {
              e.stopPropagation();
              onRowClick(log.id);
            }}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        )}
        emptyState={
          <EmptyState
            size="sm"
            bare
            icon={FileText}
            title={t("audit.results.noResults") || "No Audit Records Found"}
            description={
              t("audit.results.noResultsDesc") ||
              "No audit events matched your search filters. Try broadening your criteria or resetting filters."
            }
          />
        }
        pagination={
          data
            ? {
                currentPage: data.pageNumber,
                pageSize: data.pageSize || pageSize,
                itemsCount: data.totalCount,
                pagesCount: data.totalPages,
                onPageChange,
                onPageSizeChange,
                pageSizeOptions: [10, 20, 50, 100],
              }
            : undefined
        }
      />
    </div>
  );
});
