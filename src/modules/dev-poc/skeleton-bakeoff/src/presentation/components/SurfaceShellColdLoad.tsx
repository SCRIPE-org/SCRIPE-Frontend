"use client";

import type { Language } from "@core/providers/i18n-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Calendar, Home, LayoutDashboard, Search, Users } from "lucide-react";
import { pickFixtureText } from "../fixtures/deterministic-fixtures";
import { BakeoffSkeleton, BakeoffStateFrame, LoadingRegion } from "./BakeoffSkeletonAdapters";
import type { BakeoffContenderId, BakeoffLifecycleState } from "../types/bakeoff-types";

/** Props for Surface 7 (Shell Cold Load Chrome). */
export interface SurfaceShellColdLoadProps {
  contender: BakeoffContenderId;
  state: BakeoffLifecycleState;
  direction: "ltr" | "rtl";
  language: Language;
  reducedMotion: boolean;
  onRetry: () => void;
  tb: (key: string) => string;
}

/**
 * Surface 7: Preserves Nexus dual-rail shell chrome (`64px` primary rail + `240px` panel + `56px` topbar)
 * while skeletonizing only the main content slot with unified contender motion.
 */
export function SurfaceShellColdLoad({
  contender,
  state,
  direction,
  language,
  reducedMotion,
  onRetry,
  tb,
}: SurfaceShellColdLoadProps) {
  const isLoading = state === "initial_loading";

  const navItems = [
    {
      key: "overview",
      label: tb("skeletonBakeoff.surfaces.shellColdLoad.navOverview"),
      icon: LayoutDashboard,
    },
    {
      key: "calendar",
      label: tb("skeletonBakeoff.surfaces.shellColdLoad.navCalendar"),
      icon: Calendar,
    },
    {
      key: "resources",
      label: tb("skeletonBakeoff.surfaces.shellColdLoad.navResources"),
      icon: Home,
    },
    {
      key: "members",
      label: tb("skeletonBakeoff.surfaces.shellColdLoad.navCustomers"),
      icon: Users,
    },
  ];

  return (
    <Card className="border-nx-line bg-nx-surface" data-testid="surface-shell-cold-load">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">
          {tb("skeletonBakeoff.surfaces.shellColdLoad.title")}
        </CardTitle>
        <p className="text-xs text-nx-ink-3">
          {tb("skeletonBakeoff.surfaces.shellColdLoad.subtitle")}
        </p>
      </CardHeader>

      <CardContent>
        <BakeoffStateFrame
          state={state}
          emptyTitle={tb("skeletonBakeoff.surfaces.shellColdLoad.emptyTitle")}
          errorTitle={tb("skeletonBakeoff.surfaces.shellColdLoad.errorTitle")}
          retryLabel={tb("skeletonBakeoff.surfaces.shellColdLoad.retry")}
          refreshingLabel={tb("skeletonBakeoff.surfaces.flsTable.refreshingPill")}
          onRetry={onRetry}
        >
          <div className="flex min-h-[280px] overflow-hidden rounded-nx-lg border border-nx-line bg-nx-ground">
            {/* Preserved Primary 64px Icon Rail */}
            <aside className="flex w-14 shrink-0 flex-col items-center gap-3 border-e border-nx-line bg-nx-surface py-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-nx-md bg-nx-accent-fill text-xs font-bold text-nx-on-fill">
                S
              </div>
              {navItems.map((item) => (
                <div
                  key={item.key}
                  className="flex h-8 w-8 items-center justify-center rounded-nx-md border border-nx-line bg-nx-raised text-nx-ink-2"
                >
                  <item.icon className="h-4 w-4" aria-hidden="true" />
                </div>
              ))}
            </aside>

            {/* Preserved Secondary Rail (fixed width prevents content reflow) */}
            <aside className="hidden w-52 shrink-0 flex-col gap-2 border-e border-nx-line bg-nx-surface p-3 md:flex">
              <div className="border-b border-nx-line pb-2 text-xs font-semibold text-nx-ink">
                {tb("skeletonBakeoff.surfaces.shellColdLoad.workspaceLabel")}
              </div>
              {navItems.map((item, idx) => (
                <div
                  key={item.key}
                  className={
                    idx === 0
                      ? "rounded-nx-sm bg-nx-accent-wash px-2.5 py-1.5 text-xs font-semibold text-nx-accent"
                      : "rounded-nx-sm px-2.5 py-1.5 text-xs text-nx-ink-2"
                  }
                >
                  {item.label}
                </div>
              ))}
            </aside>

            {/* Topbar + Content Slot */}
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex h-12 shrink-0 items-center justify-between border-b border-nx-line bg-nx-surface px-4">
                <span className="truncate text-xs font-semibold text-nx-ink">
                  {tb("skeletonBakeoff.surfaces.shellColdLoad.navOverview")}
                </span>
                <div className="flex items-center gap-2 rounded-nx-control border border-nx-line bg-nx-raised px-2.5 py-1 text-xs text-nx-ink-3">
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {tb("skeletonBakeoff.surfaces.shellColdLoad.topbarSearch")}
                  </span>
                </div>
              </div>

              <LoadingRegion
                loading={isLoading}
                label={tb("skeletonBakeoff.surfaces.shellColdLoad.loadingLabel")}
                testId="shell-cold-load-region"
                className="flex-1 space-y-4 p-4"
              >
                {isLoading ? (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {[0, 1, 2].map((idx) => (
                        <div
                          key={idx}
                          className="rounded-nx-md border border-nx-line bg-nx-surface p-3 space-y-2"
                        >
                          <BakeoffSkeleton
                            contender={contender}
                            shape="text"
                            direction={direction}
                            reducedMotion={reducedMotion}
                            className="w-20"
                          />
                          <BakeoffSkeleton
                            contender={contender}
                            shape="title"
                            direction={direction}
                            reducedMotion={reducedMotion}
                            className="w-24"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="rounded-nx-md border border-nx-line bg-nx-surface p-4 space-y-2.5">
                      <BakeoffSkeleton
                        contender={contender}
                        shape="title"
                        direction={direction}
                        reducedMotion={reducedMotion}
                        className="w-36"
                      />
                      <BakeoffSkeleton
                        contender={contender}
                        shape="text"
                        lines={3}
                        direction={direction}
                        reducedMotion={reducedMotion}
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-nx-md border border-nx-line bg-nx-surface p-3">
                        <div className="text-xs text-nx-ink-3">
                          {pickFixtureText("Today Bookings", "حجوزات اليوم", language)}
                        </div>
                        <div className="mt-1 text-xl font-semibold tabular-nums text-nx-ink">
                          42
                        </div>
                      </div>
                      <div className="rounded-nx-md border border-nx-line bg-nx-surface p-3">
                        <div className="text-xs text-nx-ink-3">
                          {pickFixtureText("Active Courts", "الملاعب النشطة", language)}
                        </div>
                        <div className="mt-1 text-xl font-semibold tabular-nums text-nx-ink">
                          12 / 14
                        </div>
                      </div>
                      <div className="rounded-nx-md border border-nx-line bg-nx-surface p-3">
                        <div className="text-xs text-nx-ink-3">
                          {pickFixtureText("Occupancy", "نسبة الإشغال", language)}
                        </div>
                        <div className="mt-1 text-xl font-semibold tabular-nums text-nx-ink">
                          86%
                        </div>
                      </div>
                    </div>
                    <div className="rounded-nx-md border border-nx-line bg-nx-surface p-4 text-sm text-nx-ink-2">
                      {pickFixtureText(
                        "Cold shell load completed with zero primary/secondary rail shift.",
                        "اكتمل التحميل البارد للإطار بدون أي اهتزاز في أبعاد القوائم.",
                        language,
                      )}
                    </div>
                  </div>
                )}
              </LoadingRegion>
            </div>
          </div>
        </BakeoffStateFrame>
      </CardContent>
    </Card>
  );
}
