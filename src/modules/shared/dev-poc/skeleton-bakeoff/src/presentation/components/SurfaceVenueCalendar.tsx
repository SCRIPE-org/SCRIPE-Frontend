"use client";

import type { Language } from "@core/providers/i18n-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { cn } from "@core/common/utils";
import {
  VENUE_CALENDAR_HOURS,
  VENUE_LANE_FIXTURES,
  pickFixtureText,
} from "../fixtures/deterministic-fixtures";
import { BakeoffSkeleton, BakeoffStateFrame, LoadingRegion } from "./BakeoffSkeletonAdapters";
import type {
  BakeoffContenderId,
  BakeoffDensity,
  BakeoffLifecycleState,
} from "../types/bakeoff-types";

/** Props for Surface 3 (Venue Resource Calendar). */
export interface SurfaceVenueCalendarProps {
  contender: BakeoffContenderId;
  state: BakeoffLifecycleState;
  density: BakeoffDensity;
  direction: "ltr" | "rtl";
  language: Language;
  reducedMotion: boolean;
  onRetry: () => void;
  tb: (key: string) => string;
}

const LANE_MIN_H: Record<BakeoffDensity, string> = {
  compact: "min-h-12",
  standard: "min-h-14",
  comfortable: "min-h-16",
};

const TONE_CLASSES = {
  success: "border-success/40 bg-success/15 text-success",
  info: "border-info/40 bg-info/15 text-info",
  warning: "border-warning/40 bg-warning/15 text-warning",
} as const;

/**
 * Surface 3: Venue Resource Calendar preserving lane headers and hourly time grid chrome
 * with logical RTL positioning (`start-0 border-e`) while skeletonizing booking blocks.
 */
export function SurfaceVenueCalendar({
  contender,
  state,
  density,
  direction,
  language,
  reducedMotion,
  onRetry,
  tb,
}: SurfaceVenueCalendarProps) {
  const isLoading = state === "initial_loading";
  const laneHeight = LANE_MIN_H[density];

  return (
    <Card className="border-nx-line bg-nx-surface" data-testid="surface-venue-calendar">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">
          {tb("skeletonBakeoff.surfaces.venueCalendar.title")}
        </CardTitle>
        <p className="text-xs text-nx-ink-3">
          {tb("skeletonBakeoff.surfaces.venueCalendar.subtitle")}
        </p>
      </CardHeader>

      <CardContent>
        <BakeoffStateFrame
          state={state}
          emptyTitle={tb("skeletonBakeoff.surfaces.venueCalendar.emptyTitle")}
          errorTitle={tb("skeletonBakeoff.surfaces.venueCalendar.errorTitle")}
          retryLabel={tb("skeletonBakeoff.surfaces.venueCalendar.retry")}
          refreshingLabel={tb("skeletonBakeoff.surfaces.flsTable.refreshingPill")}
          onRetry={onRetry}
        >
          <LoadingRegion
            loading={isLoading}
            label={tb("skeletonBakeoff.surfaces.venueCalendar.loadingLabel")}
            testId="venue-calendar-region"
          >
            <div className="overflow-x-auto rounded-nx-md border border-nx-line">
              <div className="min-w-[720px]">
                <div className="grid grid-cols-[180px_repeat(8,minmax(64px,1fr))] border-b border-nx-line bg-nx-raised">
                  <div className="sticky start-0 z-10 border-e border-nx-line bg-nx-raised px-3 py-2.5 text-xs font-semibold text-nx-ink">
                    {tb("skeletonBakeoff.surfaces.venueCalendar.laneHeader")}
                  </div>
                  {VENUE_CALENDAR_HOURS.map((hour) => (
                    <div
                      key={hour}
                      className="border-e border-nx-line px-2 py-2.5 text-center text-xs tabular-nums text-nx-ink-2 last:border-e-0"
                    >
                      <bdi dir="ltr">{hour}</bdi>
                    </div>
                  ))}
                </div>

                {VENUE_LANE_FIXTURES.map((lane) => (
                  <div
                    key={lane.id}
                    className={cn(
                      "grid grid-cols-[180px_repeat(8,minmax(64px,1fr))] border-b border-nx-line last:border-b-0",
                      laneHeight,
                    )}
                  >
                    <div className="sticky start-0 z-10 flex flex-col justify-center border-e border-nx-line bg-nx-surface px-3 py-2">
                      <span className="truncate text-xs font-semibold text-nx-ink">
                        {pickFixtureText(lane.nameEn, lane.nameAr, language)}
                      </span>
                      <span className="truncate text-xs text-nx-ink-3">
                        {pickFixtureText(lane.typeEn, lane.typeAr, language)}
                      </span>
                    </div>

                    <div className="relative col-span-8 grid grid-cols-8 items-center px-1 py-1.5">
                      {lane.blocks.map((block) => (
                        <div
                          key={block.id}
                          style={{
                            gridColumn: `${block.startCol + 1} / span ${block.spanCols}`,
                          }}
                          className="px-1"
                        >
                          {isLoading ? (
                            <BakeoffSkeleton
                              contender={contender}
                              shape="block"
                              direction={direction}
                              reducedMotion={reducedMotion}
                              className="h-9 w-full rounded-nx-sm"
                            />
                          ) : (
                            <div
                              className={cn(
                                "flex h-9 items-center truncate rounded-nx-sm border px-2 text-xs font-medium",
                                TONE_CLASSES[block.tone],
                              )}
                            >
                              {pickFixtureText(block.labelEn, block.labelAr, language)}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </LoadingRegion>
        </BakeoffStateFrame>
      </CardContent>
    </Card>
  );
}
