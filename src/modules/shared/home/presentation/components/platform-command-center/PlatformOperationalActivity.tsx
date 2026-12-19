/* eslint-disable unused-imports/no-unused-vars */
"use client";

import React from "react";
import { History, ChevronRight } from "lucide-react";
import Link from "@core/routing/link";
import { Card } from "@core/ui/card";
import { useI18n } from "@core/providers/i18n-provider";
import type { OperationalActivityItem } from "../../viewmodels/usePlatformCommandCenterViewModel";
import type { RecentChange } from "@modules/monitoring/dashboard/src/domain/entities/DashboardEntities";

interface PlatformOperationalActivityProps {
  activityData?: RecentChange[];
  activities?: OperationalActivityItem[];
  isLoading?: boolean;
}

export function PlatformOperationalActivity({
  activities: propActivities,
  isLoading = false,
}: PlatformOperationalActivityProps) {
  const { t } = useI18n();

  const activities: OperationalActivityItem[] = propActivities ?? [];

  return (
    <Card className="flex h-[280px] flex-col overflow-hidden border-nx-line bg-nx-surface p-0 text-nx-ink hover:border-nx-line-hi">
      {/* Header */}
      <div className="flex h-[58px] items-center justify-between border-b border-nx-line bg-nx-raised px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-nx-line-hi bg-nx-accent-wash text-nx-accent">
            <History className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-tight text-nx-ink">
              {t("platformCommandCenter.operationalActivity.title") || "Operational activity"}
            </h3>
            <p className="text-[11px] text-nx-ink-3">
              {t("platformCommandCenter.operationalActivity.subtitle") ||
                "Recent changes that may affect the platform"}
            </p>
          </div>
        </div>

        <Link
          href="/audit"
          className="group flex items-center gap-1 text-xs font-semibold text-nx-ink-3 transition-colors hover:text-nx-accent"
        >
          <span>{t("platformCommandCenter.operationalActivity.auditLog") || "Audit log"}</span>
          <ChevronRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>

      {/* Activity List */}
      <div className="flex-1 divide-y divide-nx-line overflow-y-auto p-3">
        {activities.length === 0 ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-xs text-nx-ink-3">
            {t("platformCommandCenter.operationalActivity.noActivity") ||
              "No recent operational activity recorded"}
          </div>
        ) : (
          activities.map((item) => {
            const Icon = item.icon;

            const iconStyles =
              item.iconTheme === "destructive"
                ? "bg-destructive/10 border-destructive/20 text-destructive"
                : item.iconTheme === "info"
                  ? "bg-info/10 border-info/20 text-info"
                  : item.iconTheme === "warning"
                    ? "bg-warning/10 border-warning/20 text-warning"
                    : "bg-nx-accent-wash border-nx-line-hi text-nx-accent";

            return (
              <Link
                key={item.id}
                href="/audit"
                className="group flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-nx-raised"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${iconStyles}`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <b className="block truncate text-xs font-semibold text-nx-ink group-hover:text-nx-accent">
                      {item.title}
                    </b>
                    <small className="mt-0.5 block truncate text-[10px] text-nx-ink-3">
                      {item.subtitle}
                    </small>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 font-mono text-[10px] text-nx-ink-3">
                  <span>{item.timeAgo}</span>
                  <ChevronRight
                    className="h-3 w-3 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })
        )}
      </div>
    </Card>
  );
}
