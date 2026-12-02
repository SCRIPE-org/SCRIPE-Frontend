"use client";

import React from "react";
import { resolveIntlLocale } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import {
  CellNumeric,
  CellProgress,
  CellStatusDot,
  TanStackCrudTable,
  type CellStatusDotTone,
  type DataGridColumn,
} from "@core/crud";
import { evaluateGroupCapacity } from "@modules/academy/shared";
import type { GroupDetailMetric } from "../../domain/entities/AcademyAnalytics";

interface GroupCapacityTableProps {
  groups: GroupDetailMetric[];
  t: (key: string, options?: Record<string, string | number>) => string;
}

export function GroupCapacityTable({ groups, t }: GroupCapacityTableProps) {
  const { language } = useI18n();
  const isAr = language === "ar";
  const intlLocale = resolveIntlLocale(language);

  const columns: DataGridColumn<GroupDetailMetric>[] = [
    {
      key: "groupNameEn",
      label: t("academy.reports.groupTable.groupName"),
      sortable: true,
      locked: true,
      priority: "core",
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
      priority: "secondary",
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
      priority: "detail",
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
      priority: "core",
      numeric: true,
      align: "end",
      render: (_, group) => (
        <CellNumeric value={group.activeMembers} locale={intlLocale} emphasize />
      ),
    },
    {
      key: "fillRatePercent",
      label: t("academy.reports.groupTable.fillRate"),
      sortable: true,
      priority: "core",
      render: (_, group) => {
        if (group.maxCapacity === 0) {
          return (
            <CellStatusDot
              label={`0.0% (${t("academy.reports.groupTable.zeroCapacityWarning")})`}
              tone="warning"
            />
          );
        }
        const capacity = evaluateGroupCapacity(group.activeMembers, group.maxCapacity);
        return (
          <CellProgress
            value={capacity.clampedFillPercent}
            variant={capacity.isFull ? "danger" : capacity.isNearFull ? "warning" : "default"}
            formatLabel={() => `${group.fillRatePercent.toFixed(1)}%`}
          />
        );
      },
    },
    {
      key: "status",
      label: t("academy.reports.groupTable.status"),
      sortable: true,
      priority: "core",
      render: (_, group) => {
        const isZeroMax = group.maxCapacity === 0;
        const capacity = evaluateGroupCapacity(group.activeMembers, group.maxCapacity);
        const tone: CellStatusDotTone = isZeroMax
          ? "warning"
          : capacity.isFull
            ? "danger"
            : capacity.isNearFull
              ? "warning"
              : "accent";
        const statusLabel = isZeroMax
          ? t("academy.reports.groupTable.statusUncapped")
          : isAr
            ? capacity.badgeLabelAr
            : capacity.badgeLabelEn;

        return <CellStatusDot label={statusLabel} tone={tone} />;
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
          tableId="academy.analytics.group-capacity"
          data={groups}
          columns={columns}
          hidePagination
          enableColumnVisibility={false}
          enableResponsiveColumns
          enableDensityToggle
          emptyLabel={t("academy.reports.groupTable.empty")}
        />
      </CardContent>
    </Card>
  );
}
