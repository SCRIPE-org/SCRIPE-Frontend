"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { DetailPageSkeleton } from "@core/ui/skeleton-composites";

/** Shape-matched TanStack Router pending fallback for non-CRUD detail/profile `[id]` routes. */
export default function DetailRecordPending() {
  const { t } = useI18n();
  return (
    <div aria-busy="true" aria-label={t("common.loading")} className="p-4 sm:p-6">
      <output className="sr-only">{t("common.loading")}</output>
      <DetailPageSkeleton kpiCount={3} rows={5} showSidePanel />
    </div>
  );
}
