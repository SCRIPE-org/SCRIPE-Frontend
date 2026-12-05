"use client";

import { useMemo } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@core/ui/card";
import {
  TanStackCrudTable,
  CellDate,
  CellIdentity,
  CellStatusDot,
  type DataGridColumn,
} from "@core/crud";
import { ShieldAlert, FileKey } from "lucide-react";
import type { EncryptionAuditLog } from "../../domain/entities/EncryptionAuditLog";

interface AuditLogTableProps {
  logs: EncryptionAuditLog[];
  totalCount: number;
  isLoading?: boolean;
}

/**
 * Cryptographic key-management audit trail table.
 */
export function AuditLogTable({ logs, totalCount, isLoading }: AuditLogTableProps) {
  const { t } = useI18n();

  const columns = useMemo<DataGridColumn<EncryptionAuditLog>[]>(
    () => [
      {
        key: "action",
        label: t("customFieldsSecurity.action"),
        priority: "core",
        locked: true,
        render: (_value, log) => {
          const actionLower = log.action.toLowerCase();
          const tone =
            actionLower.includes("revoke") || actionLower.includes("fail")
              ? "danger"
              : actionLower.includes("rotate") || actionLower.includes("rewrap")
                ? "warning"
                : "info";
          return <CellStatusDot tone={tone} label={log.action} />;
        },
      },
      {
        key: "fieldKey",
        label: t("customFieldsSecurity.field"),
        priority: "core",
        render: (_value, log) => (
          <CellIdentity
            leading={<FileKey className="h-3.5 w-3.5 text-nx-ink-3" aria-hidden="true" />}
            primary={log.fieldKey || log.fieldDefinitionId.substring(0, 8)}
          />
        ),
      },
      {
        key: "keyVersion",
        label: t("customFieldsSecurity.colKeyId"),
        priority: "secondary",
        render: (_value, log) => (
          <span className="text-xs text-nx-ink-2 tabular-nums" dir="ltr">
            {`P#${log.platformKeyId} / T-v${log.tenantKeyVersion}`}
          </span>
        ),
      },
      {
        key: "actorId",
        label: t("customFieldsSecurity.actor"),
        priority: "secondary",
        render: (_value, log) => <span className="text-sm text-nx-ink">{log.actorId}</span>,
      },
      {
        key: "ipAddress",
        label: t("customFieldsSecurity.ipAddress"),
        priority: "detail",
        render: (_value, log) => (
          <span className="text-xs text-nx-ink-2 tabular-nums" dir="ltr">
            {log.ipAddress || "—"}
          </span>
        ),
      },
      {
        key: "timestamp",
        label: t("customFieldsSecurity.timestamp"),
        priority: "core",
        render: (_value, log) => (
          <CellDate
            value={log.timestamp ?? log.formattedTimestamp}
            format="datetime"
            fallback={log.formattedTimestamp || "—"}
            muted
          />
        ),
      },
    ],
    [t],
  );

  return (
    <Card className="border-nx-line">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-5 w-5 text-nx-ink-3" aria-hidden="true" />
            <div>
              <CardTitle className="text-base font-semibold text-nx-ink">
                {t("customFieldsSecurity.auditLogsTitle")}
              </CardTitle>
              <CardDescription className="text-nx-ink-3">
                {t("customFieldsSecurity.auditLogsDesc")}
              </CardDescription>
            </div>
          </div>
          {totalCount > 0 && (
            <span className="text-xs font-medium text-nx-ink-3 tabular-nums">
              {totalCount.toLocaleString()}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <TanStackCrudTable
          tableId="custom-fields.key-management.audit"
          data={logs}
          columns={columns}
          loading={isLoading}
          hideToolbar
          hidePagination
          enableColumnVisibility={false}
          enableResponsiveColumns
          overrideTableStyle="minimal"
          emptyLabel={t("customFieldsSecurity.auditLogsEmpty", {
            defaultValue: "No cryptographic events recorded yet.",
          })}
        />
      </CardContent>
    </Card>
  );
}
