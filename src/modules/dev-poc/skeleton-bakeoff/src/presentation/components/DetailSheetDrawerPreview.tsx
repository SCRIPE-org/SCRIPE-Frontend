"use client";

import type { Language } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { DetailRow } from "@core/ui/detail-row";
import {
  DetailSheet,
  DetailSheetBody,
  DetailSheetFooter,
  DetailSheetHeader,
  DetailSheetTabBar,
} from "@core/ui/detail-sheet";
import { LifecycleTimeline, type LifecycleTimelineItem } from "@core/ui/lifecycle-timeline";
import { Tabs, TabsContent, TabsTrigger } from "@core/ui/tabs";
import { pickFixtureText } from "../fixtures/deterministic-fixtures";
import { BakeoffSkeleton } from "./BakeoffSkeletonAdapters";
import type { BakeoffContenderId } from "../types/bakeoff-types";

/** Props for the live portal DetailSheet drawer preview. */
export interface DetailSheetDrawerPreviewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeTab: string;
  onActiveTabChange: (tab: string) => void;
  contender: BakeoffContenderId;
  isLoading: boolean;
  direction: "ltr" | "rtl";
  language: Language;
  reducedMotion: boolean;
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
  activeTab,
  onActiveTabChange,
  contender,
  isLoading,
  direction,
  language,
  reducedMotion,
  timelineItems,
  tb,
}: DetailSheetDrawerPreviewProps) {
  return (
    <DetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={tb("skeletonBakeoff.surfaces.detailSheet.title")}
      width="md"
      side="end"
    >
      <Tabs
        value={activeTab}
        onValueChange={onActiveTabChange}
        dir={direction}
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
            <DetailRow
              label={pickFixtureText("Federation ID", "ترخيص الاتحاد", language)}
              value="SA-FED-2026-884"
              mono
            />
          </TabsContent>
          <TabsContent value="timeline" className="mt-0">
            <LifecycleTimeline
              items={timelineItems}
              emptyMessage={tb("skeletonBakeoff.surfaces.detailSheet.emptyTitle")}
            />
          </TabsContent>
        </DetailSheetBody>
        <DetailSheetFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {tb("skeletonBakeoff.controls.closeDrawerBtn")}
          </Button>
        </DetailSheetFooter>
      </Tabs>
    </DetailSheet>
  );
}
