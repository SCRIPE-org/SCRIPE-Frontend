"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { DetailFormSkeleton } from "@core/ui/skeleton-composites";

/** Shape-matched TanStack Router pending fallback for settings, branding, and configuration routes. */
export default function SettingsPending() {
  const { t } = useI18n();
  return (
    <div aria-busy="true" aria-label={t("common.loading")} className="p-4 sm:p-6">
      <output className="sr-only">{t("common.loading")}</output>
      <DetailFormSkeleton fields={6} columns={2} showTabs />
    </div>
  );
}
