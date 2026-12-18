"use client";

/**
 * HubLoadingSkeleton — Structural `@core/ui/skeleton` Placeholder for V05.1 Hub (`SCRIPE-824`).
 *
 * Uses existing `@core/ui/skeleton` blocks only (zero `<LoadingSpinner fullHeight />`,
 * zero fabricated counts, `FE-045 = 0`, fully compatible regardless of `#220` merge order).
 */

import React from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Skeleton } from "@core/ui/skeleton";

export interface HubLoadingSkeletonProps {
  /** When true, omits the outer ARIA live region because a parent `LoadingRegion` owns it. */
  embeddedInLoadingRegion?: boolean;
}

export function HubLoadingSkeleton({
  embeddedInLoadingRegion = false,
}: HubLoadingSkeletonProps = {}) {
  const { t } = useI18n();

  return (
    <div
      aria-busy={embeddedInLoadingRegion ? undefined : "true"}
      aria-label={embeddedInLoadingRegion ? undefined : t("common.loading")}
      data-testid="hub-loading-skeleton"
      className="flex min-h-0 flex-1 flex-col bg-nx-ground"
    >
      {!embeddedInLoadingRegion && <output className="sr-only">{t("common.loading")}</output>}
      {/* Topbar skeleton */}
      <div className="flex h-14 min-h-[56px] shrink-0 items-center justify-between border-b border-nx-line px-3 sm:px-5">
        <div className="flex items-center gap-3">
          <Skeleton shape="block" className="h-8 w-8 rounded-nx-md" />
          <Skeleton shape="text" className="h-4 w-24" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton shape="control" className="h-9 w-28" />
          <Skeleton shape="control" className="h-9 w-9" />
          <Skeleton shape="control" className="h-9 w-9" />
          <Skeleton shape="circle" className="h-9 w-9" />
        </div>
      </div>

      {/* Stage skeleton mirroring V05.1 Hero -> Favorites -> Search/Filters -> 2/3-col Grid */}
      <div className="mx-auto flex w-full max-w-[1220px] flex-1 flex-col gap-5 px-4 py-7 sm:px-6">
        <div className="flex items-center gap-4">
          <Skeleton shape="block" className="h-[52px] w-[52px] rounded-[14px]" />
          <div className="flex flex-col gap-2">
            <Skeleton shape="text" className="h-7 w-44" />
            <Skeleton shape="text" className="h-4 w-72 max-w-[65vw]" />
          </div>
        </div>

        <Skeleton shape="block" className="mx-auto h-16 w-full max-w-[1000px] rounded-2xl" />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton shape="text" className="h-5 w-36" />
          <div className="flex flex-1 max-w-[520px] gap-2.5">
            <Skeleton shape="control" className="h-11 flex-1" />
            <Skeleton shape="control" className="h-11 w-36" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
          {Array.from({ length: 6 }, (_, idx) => (
            <div
              key={idx}
              className="flex min-h-[104px] items-center gap-3.5 rounded-2xl border border-nx-line bg-nx-surface p-4"
            >
              <Skeleton shape="block" className="h-12 w-12 shrink-0 rounded-xl" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton shape="text" className="h-4 w-3/4" />
                <Skeleton shape="text" className="hidden h-3 w-1/2 sm:block" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
