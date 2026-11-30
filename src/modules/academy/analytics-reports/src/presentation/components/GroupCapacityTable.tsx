"use client";

import React from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { TanStackCrudTable, type CrudColumn } from "@core/crud";
import { evaluateGroupCapacity } from "@modules/academy/shared";
import type { GroupDetailMetric } from "../../domain/entities/AcademyAnalytics";

interface GroupCapacityTableProps {
  groups: GroupDetailMetric[];
  t: (key: string, options?: Record<string, string | number>) => string;
}

export function GroupCapacityTable({ groups, t }: GroupCapacityTableProps) {
  const { language } = useI18n();
  const isAr = language === "ar";

  const columns: CrudColumn<GroupDetailMetric>[] = [
    {
      key: "groupNameEn",
      label: t("academy.reports.groupTable.groupName"),
      sortable: true,
      render: (_, group) => (
        <span className="font-medium text-nx-ink">
          {isAr ? group.groupNameAr || group.groupNameEn : group.groupNameEn || group.groupNameAr}
        </span>
      ),
    },
    {
      key: "offeringNameEn",
      label: t("academy.reports.groupTable.offering"),
      sortable: true,
      render: (_, group) => (
        <span className="text-nx-ink-2">
          {isAr
            ? group.offeringNameAr || group.offeringNameEn
            : group.offeringNameEn || group.offeringNameAr}
        </span>
      ),
    },
    {
      key: "maxCapacity",
      label: t("academy.reports.groupTable.capacity"),
      sortable: true,
      hideOnMobile: true,
      render: (_, group) => (
        <span className="font-mono text-nx-ink-2 tabular-nums">
          {group.maxCapacity === 0
            ? t("academy.reports.groupTable.zeroCapacityWarning")
            : t("academy.reports.groupTable.minMaxFormat", {
                min: group.minCapacity,
                max: group.maxCapacity,
              })}
        </span>
      ),
    },
    {
      key: "activeMembers",
      label: t("academy.reports.groupTable.activeMembers"),
      sortable: true,
      render: (_, group) => (
        <span className="font-mono font-semibold text-nx-ink tabular-nums">
          {group.activeMembers}
        </span>
      ),
    },
    {
      key: "fillRatePercent",
      label: t("academy.reports.groupTable.fillRate"),
      sortable: true,
      render: (_, group) => {
        if (group.maxCapacity === 0) {
          return (
            <Badge variant="warning">
              0.0% ({t("academy.reports.groupTable.zeroCapacityWarning")})
            </Badge>
          );
        }
        const capacity = evaluateGroupCapacity(group.activeMembers, group.maxCapacity);
        return (
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-nx-ground">
              <div
                className={`h-full rounded-full ${capacity.barColorClass}`}
                style={{ width: `${capacity.clampedFillPercent}%` }}
              />
            </div>
            <span className="font-mono text-xs font-medium text-nx-ink tabular-nums">
              {group.fillRatePercent.toFixed(1)}%
            </span>
          </div>
        );
      },
    },
    {
      key: "status",
      label: t("academy.reports.groupTable.status"),
      sortable: true,
      render: (_, group) => {
        const isZeroMax = group.maxCapacity === 0;
        const capacity = evaluateGroupCapacity(group.activeMembers, group.maxCapacity);
        const variant = isZeroMax
          ? "warning"
          : capacity.isFull
            ? "destructive"
            : capacity.isNearFull
              ? "warning"
              : "accent";
        const statusLabel = isZeroMax
          ? t("academy.reports.groupTable.statusUncapped")
          : isAr
            ? capacity.badgeLabelAr
            : capacity.badgeLabelEn;

        return (
          <Badge variant={variant}>
            {statusLabel}
          </Badge>
        );
      },
    },
  ];

  return (
    <Card className="overflow-hidden border-nx-line bg-nx-surface">
      <CardHeader className="flex flex-row items-center justify-between border-b border-nx-line p-4">
        <div>
          <CardTitle className="text-sm font-semibold text-nx-ink">
            {t("academy.reports.groupTable.title")}
          </CardTitle>
          <p className="mt-0.5 text-xs text-nx-ink-3">
            {t("academy.reports.kpi.groupCapacitySub")}
          </p>
        </div>
        <span className="font-mono text-xs text-nx-ink-3 tabular-nums">
          {t("academy.reports.groupTable.groupsCount", { count: groups.length })}
        </span>
      </CardHeader>
      <CardContent className="p-0">
        <TanStackCrudTable<GroupDetailMetric>
          data={groups}
          columns={columns}
          hidePagination
          enableColumnVisibility={false}
          emptyLabel={t("academy.reports.groupTable.empty")}
        />
      </CardContent>
    </Card>
  );
}
