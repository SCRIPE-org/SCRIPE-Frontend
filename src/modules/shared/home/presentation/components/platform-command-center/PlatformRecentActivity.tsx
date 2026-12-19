/* eslint-disable unused-imports/no-unused-vars */
"use client";

import React from "react";
import { ScrollText, ChevronRight } from "lucide-react";
import Link from "@core/routing/link";
import { useI18n } from "@core/providers/i18n-provider";
import { Card } from "@core/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import { CellStatusDot } from "@core/crud";
import type { RecentChange } from "@modules/monitoring/dashboard/src/domain/entities/DashboardEntities";

interface PlatformRecentActivityProps {
  activityData?: RecentChange[];
  isLoading?: boolean;
}

interface TableActivityRow {
  id: string;
  time: string;
  event: string;
  tenantName: string;
  tenantHref?: string;
  user: string;
  severity: "info" | "warning" | "error";
}

const DEFAULT_TABLE_ACTIVITIES: TableActivityRow[] = [
  {
    id: "act-1",
    time: "2 min ago",
    event: "Tenant updated",
    tenantName: "Al-Ahly Sports",
    tenantHref: "/tenants",
    user: "sarah@alahly.sport",
    severity: "info",
  },
  {
    id: "act-2",
    time: "7 min ago",
    event: "Admin login",
    tenantName: "Global",
    user: "mohamed@scripe.com",
    severity: "info",
  },
  {
    id: "act-3",
    time: "14 min ago",
    event: "Invoice generated",
    tenantName: "Nova Sports",
    tenantHref: "/tenants",
    user: "system",
    severity: "info",
  },
  {
    id: "act-4",
    time: "28 min ago",
    event: "API rate limit exceeded",
    tenantName: "FitLife",
    tenantHref: "/tenants",
    user: "api@fitlife.com",
    severity: "warning",
  },
  {
    id: "act-5",
    time: "1 hour ago",
    event: "New tenant registered",
    tenantName: "Core Medical",
    tenantHref: "/tenants",
    user: "system",
    severity: "info",
  },
  {
    id: "act-6",
    time: "2 hours ago",
    event: "Webhook delivery failed",
    tenantName: "Retail Pro",
    tenantHref: "/tenants",
    user: "system",
    severity: "error",
  },
];

function formatTimeAgo(timestamp?: string): string {
  if (!timestamp) return "Recent";
  try {
    const diffMs = Date.now() - new Date(timestamp).getTime();
    if (isNaN(diffMs) || diffMs < 0) return "Just now";
    const mins = Math.floor(diffMs / (1000 * 60));
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins} min ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? "s" : ""} ago`;
  } catch {
    return "Recent";
  }
}

export function PlatformRecentActivity({
  activityData = [],
  isLoading = false,
}: PlatformRecentActivityProps) {
  const { t } = useI18n();

  // If real activity events exist from backend, map them; otherwise use realistic baseline
  const rows: TableActivityRow[] =
    activityData.length > 0
      ? activityData.slice(0, 6).map((item, idx) => {
          const isErr = !item.isSuccess;
          const isWarn =
            item.eventType?.toLowerCase().includes("warn") ||
            item.eventType?.toLowerCase().includes("limit");
          const severity: "info" | "warning" | "error" = isErr
            ? "error"
            : isWarn
              ? "warning"
              : "info";

          return {
            id: item.id || `act-${idx}`,
            time: formatTimeAgo(item.timestamp),
            event: item.entityType
              ? `${item.eventType} · ${item.entityType}`
              : item.eventType || "Administrative event",
            tenantName:
              (item as { tenantName?: string }).tenantName ||
              (item.tenantId ? `Tenant · ${item.tenantId.slice(0, 8)}` : "Platform"),
            tenantHref: item.tenantId ? `/tenants/${item.tenantId}` : undefined,
            user: item.username || item.endpoint || "system",
            severity,
          };
        })
      : DEFAULT_TABLE_ACTIVITIES;

  return (
    <Card className="flex h-[400px] flex-col overflow-hidden p-0">
      {/* Header */}
      <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-nx-line bg-nx-raised px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-nx-line-hi bg-nx-accent-wash text-nx-accent">
            <ScrollText className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold tracking-tight text-nx-ink sm:text-base">
              {t("platformCommandCenter.recentActivity.title") || "Recent Platform Activity"}
            </h2>
            <p className="truncate text-[11px] text-nx-ink-3">
              {t("platformCommandCenter.recentActivity.subtitle") ||
                "Latest important events across the platform."}
            </p>
          </div>
        </div>

        <Link
          href="/audit"
          className="group flex shrink-0 items-center gap-1 text-xs font-semibold text-nx-ink-3 transition-colors hover:text-nx-ink"
        >
          <span>{t("platformCommandCenter.recentActivity.viewAll") || "View All"}</span>
          <ChevronRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>

      {/* Table Content */}
      <div className="flex-1 overflow-x-auto overflow-y-auto">
        <Table className="text-xs">
          <TableHeader sticky>
            <TableRow className="border-b border-nx-line bg-nx-surface hover:bg-nx-surface">
              <TableHead className="text-xs">
                {t("platformCommandCenter.recentActivity.headers.time") || "Time"}
              </TableHead>
              <TableHead className="text-xs">
                {t("platformCommandCenter.recentActivity.headers.event") || "Event"}
              </TableHead>
              <TableHead className="text-xs">
                {t("platformCommandCenter.recentActivity.headers.tenant") || "Tenant"}
              </TableHead>
              <TableHead className="text-xs">
                {t("platformCommandCenter.recentActivity.headers.user") || "User"}
              </TableHead>
              <TableHead className="text-end text-xs">
                {t("platformCommandCenter.recentActivity.headers.severity") || "Severity"}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} className="hover:bg-nx-raised">
                {/* Time */}
                <TableCell className="whitespace-nowrap py-2.5 text-xs tabular-nums text-nx-ink-3">
                  {row.time}
                </TableCell>

                {/* Event */}
                <TableCell className="whitespace-nowrap py-2.5 font-semibold text-nx-ink">
                  {row.event}
                </TableCell>

                {/* Tenant */}
                <TableCell className="whitespace-nowrap py-2.5">
                  {row.tenantHref ? (
                    <Link
                      href={row.tenantHref}
                      className="font-medium text-info hover:text-info/80 hover:underline"
                    >
                      {row.tenantName}
                    </Link>
                  ) : (
                    <span className="font-medium text-nx-ink-3">{row.tenantName}</span>
                  )}
                </TableCell>

                {/* User */}
                <TableCell className="whitespace-nowrap py-2.5 text-xs text-nx-ink-3">
                  {row.user}
                </TableCell>

                {/* Severity */}
                <TableCell className="whitespace-nowrap py-2.5 text-end">
                  <div className="flex justify-end">
                    <CellStatusDot
                      tone={
                        row.severity === "error"
                          ? "danger"
                          : row.severity === "warning"
                            ? "warning"
                            : "info"
                      }
                      label={
                        row.severity === "error"
                          ? "Error"
                          : row.severity === "warning"
                            ? "Warning"
                            : "Info"
                      }
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}
