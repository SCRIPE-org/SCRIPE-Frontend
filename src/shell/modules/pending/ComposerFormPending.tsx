"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { ComposerFormSkeleton } from "@core/ui/skeleton-composites";

/** Shape-matched TanStack Router pending fallback for composer, template, and wizard routes. */
export default function ComposerFormPending() {
  const { t } = useI18n();
  return (
    <div aria-busy="true" aria-label={t("common.loading")} className="p-4 sm:p-6">
      <output className="sr-only">{t("common.loading")}</output>
      <ComposerFormSkeleton showPreviewPane fields={4} />
    </div>
  );
}
