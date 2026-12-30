"use client";

import type * as React from "react";
import type { Language } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";
import { Button } from "@core/ui/button";
import { DetailRow } from "@core/ui/detail-row";
import {
  DetailSheetBody,
  DetailSheetFooter,
  DetailSheetHeader,
  DetailSheetTabBar,
} from "@core/ui/detail-sheet";
import { Sheet, SheetContent, SheetTitle } from "@core/ui/sheet";
import { LifecycleTimeline, type LifecycleTimelineItem } from "@core/ui/lifecycle-timeline";
import { Tabs, TabsContent, TabsTrigger } from "@core/ui/tabs";
import { pickFixtureText } from "../fixtures/deterministic-fixtures";
import {
  BakeoffSkeleton,
  BakeoffStateFrame,
  LoadingRegion,
  getPreviewPortalThemeClassName,
} from "./BakeoffSkeletonAdapters";
import type { BakeoffContenderId, BakeoffLifecycleState } from "../types/bakeoff-types";

/** Props for the live portal DetailSheet drawer preview. */
export interface DetailSheetDrawerPreviewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  openerRef?: React.RefObject<HTMLButtonElement | null>;
  activeTab: string;
  onActiveTabChange: (tab: string) => void;
  contender: BakeoffContenderId;
  state: BakeoffLifecycleState;
  direction: "ltr" | "rtl";
  language: Language;
  reducedMotion: boolean;
  themeOverride?: "light" | "dark" | null;
  onRetry: () => void;
  timelineItems: readonly LifecycleTimelineItem[];
  tb: (key: string) => string;
}

/**
 * Live Radix Portal `<DetailSheet>` drawer preserving interactive `<Tabs>` context
 * while loading header and body slots independently.
 */
export function DetailSheetDrawerPreview({
  open,
  onOpenChange,
  openerRef,
  activeTab,
  onActiveTabChange,
  contender,
  state,
  direction,
  language,
  reducedMotion,
  themeOverride = null,
  onRetry,
  timelineItems,
  tb,
}: DetailSheetDrawerPreviewProps) {
  const isLoading = state === "initial_loading";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="end"
        dir={direction}
        onCloseAutoFocus={(event) => {
          if (openerRef?.current) {
            event.preventDefault();
            openerRef.current.focus();
          }
        }}
        aria-describedby={undefined}
        className={cn(
          "flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl",
          getPreviewPortalThemeClassName(themeOverride, contender),
        )}
      >
        <SheetTitle className="sr-only">
          {tb("skeletonBakeoff.surfaces.detailSheet.title")}
        </SheetTitle>
        <Tabs
          value={activeTab}
          onValueChange={onActiveTabChange}
          dir={direction}
          data-poc-contender={contender}
          data-poc-reduced-motion={reducedMotion ? "true" : "false"}
          className="flex min-h-0 flex-1 flex-col"
        >
          <DetailSheetHeader>
            {isLoading ? (
              <BakeoffSkeleton
                contender={contender}
                shape="title"
                direction={direction}
                reducedMotion={reducedMotion}
                className="w-48"
              />
            ) : (
              <h3 className="text-base font-semibold text-nx-ink">
                {pickFixtureText("Riyadh Falcons Academy", "أكاديمية صقور الرياض", language)}
              </h3>
            )}
          </DetailSheetHeader>
          <DetailSheetTabBar>
            <TabsTrigger value="overview">
              {tb("skeletonBakeoff.surfaces.detailSheet.tabOverview")}
            </TabsTrigger>
            <TabsTrigger value="custom">
              {tb("skeletonBakeoff.surfaces.detailSheet.tabCustom")}
            </TabsTrigger>
            <TabsTrigger value="timeline">
              {tb("skeletonBakeoff.surfaces.detailSheet.tabTimeline")}
            </TabsTrigger>
          </DetailSheetTabBar>
          <DetailSheetBody className="p-6">
            <BakeoffStateFrame
              state={state}
              emptyTitle={tb("skeletonBakeoff.surfaces.detailSheet.emptyTitle")}
              errorTitle={tb("skeletonBakeoff.surfaces.detailSheet.errorTitle")}
              retryLabel={tb("skeletonBakeoff.surfaces.detailSheet.retry")}
              refreshingLabel={tb("skeletonBakeoff.surfaces.flsTable.refreshingPill")}
              onRetry={onRetry}
            >
              <LoadingRegion
                loading={isLoading}
                label={tb("skeletonBakeoff.surfaces.detailSheet.loadingLabel")}
                testId="detail-sheet-drawer-region"
              >
                <TabsContent value="overview" className="mt-0 space-y-3">
                  {isLoading ? (
                    <BakeoffSkeleton
                      contender={contender}
                      shape="text"
                      lines={4}
                      direction={direction}
                      reducedMotion={reducedMotion}
                    />
                  ) : (
                    <DetailRow
                      label={pickFixtureText("Contract ID", "رقم العقد", language)}
                      value="CTR-2026-101"
                      mono
                    />
                  )}
                </TabsContent>
                <TabsContent value="custom" className="mt-0">
                  {isLoading ? (
                    <BakeoffSkeleton
                      contender={contender}
                      shape="text"
                      lines={3}
                      direction={direction}
                      reducedMotion={reducedMotion}
                    />
                  ) : (
                    <DetailRow
                      label={pickFixtureText("Federation ID", "ترخيص الاتحاد", language)}
                      value="SA-FED-2026-884"
                      mono
                    />
                  )}
                </TabsContent>
                <TabsContent value="timeline" className="mt-0">
                  {isLoading ? (
                    <BakeoffSkeleton
                      contender={contender}
                      shape="text"
                      lines={3}
                      direction={direction}
                      reducedMotion={reducedMotion}
                    />
                  ) : (
                    <LifecycleTimeline
                      items={timelineItems}
                      emptyMessage={tb("skeletonBakeoff.surfaces.detailSheet.emptyTitle")}
                    />
                  )}
                </TabsContent>
              </LoadingRegion>
            </BakeoffStateFrame>
          </DetailSheetBody>
          <DetailSheetFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tb("skeletonBakeoff.controls.closeDrawerBtn")}
            </Button>
          </DetailSheetFooter>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
