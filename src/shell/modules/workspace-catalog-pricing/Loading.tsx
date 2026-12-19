"use client";

import { Skeleton } from "@core/ui/skeleton";
import { useI18n } from "@core/providers/i18n-provider";

/** Route-level loading fallback for the sovereign Catalog & Pricing workspace. */
export default function WorkspaceCatalogPricingLoading() {
  const { t } = useI18n();

  return (
    <output
      className="flex flex-col gap-6 p-6"
      aria-busy="true"
      aria-label={t("common.loading")}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Skeleton shape="circle" className="h-12 w-12" />
          <div className="flex flex-col gap-2">
            <Skeleton shape="title" className="h-6 w-48" />
            <Skeleton shape="text" className="w-72" />
          </div>
        </div>
        <Skeleton shape="control" className="w-32" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Skeleton shape="block" className="h-24" />
        <Skeleton shape="block" className="h-24" />
        <Skeleton shape="block" className="h-24" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton shape="block" className="h-10" />
        <Skeleton shape="block" className="h-10" />
        <Skeleton shape="block" className="h-10" />
      </div>
    </output>
  );
}
