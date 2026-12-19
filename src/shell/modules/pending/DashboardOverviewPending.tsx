"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { DashboardOverviewSkeleton } from "@core/ui/skeleton-composites";

/** Shape-matched TanStack Router pending fallback for overview and workspace home routes. */
export default function DashboardOverviewPending() {
  const { t } = useI18n();
  return (
    <div aria-busy="true" aria-label={t("common.loading")} className="p-4 sm:p-6">
      <output className="sr-only">{t("common.loading")}</output>
      <DashboardOverviewSkeleton kpiCount={4} charts={2} showRecentWidget />
    </div>
  );
}
