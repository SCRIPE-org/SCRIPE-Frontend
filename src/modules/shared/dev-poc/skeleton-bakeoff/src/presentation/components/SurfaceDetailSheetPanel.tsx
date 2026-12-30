"use client";

import * as React from "react";
import type { Language } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { DetailRow } from "@core/ui/detail-row";
import { LifecycleTimeline, type LifecycleTimelineItem } from "@core/ui/lifecycle-timeline";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { pickFixtureText } from "../fixtures/deterministic-fixtures";
import { BakeoffSkeleton, BakeoffStateFrame, LoadingRegion } from "./BakeoffSkeletonAdapters";
import { DetailSheetDrawerPreview } from "./DetailSheetDrawerPreview";
import type { BakeoffContenderId, BakeoffLifecycleState } from "../types/bakeoff-types";

/** Props for Surface 6 (DetailSheet + Radix Tabs). */
export interface SurfaceDetailSheetPanelProps {
  contender: BakeoffContenderId;
  state: BakeoffLifecycleState;
  direction: "ltr" | "rtl";
  language: Language;
  reducedMotion: boolean;
  drawerOpen: boolean;
  onDrawerOpenChange: (open: boolean) => void;
  themeOverride?: "light" | "dark" | null;
  onRetry: () => void;
  tb: (key: string) => string;
}

/**
 * Surface 6: `DetailSheet` slot-owned loading keeping Radix `<Tabs>` context intact
 * across both an inline drawer geometry preview and a live portal `<DetailSheet>`.
 */
export function SurfaceDetailSheetPanel({
  contender,
  state,
  direction,
  language,
  reducedMotion,
  drawerOpen,
  onDrawerOpenChange,
  themeOverride = null,
  onRetry,
  tb,
}: SurfaceDetailSheetPanelProps) {
  const isLoading = state === "initial_loading";
  const [activeTab, setActiveTab] = React.useState("overview");
  const openDrawerButtonRef = React.useRef<HTMLButtonElement | null>(null);

  const timelineItems: readonly LifecycleTimelineItem[] = [
    {
      id: "tl-1",
      badgeLabel: pickFixtureText("Activated", "تم التفعيل", language),
      badgeTone: "success",
      effectiveDateLabel: "2026-12-01",
      reason: pickFixtureText("Enterprise SLA verified", "تم التحقق من اتفاقية المؤسسة", language),
    },
    {
      id: "tl-2",
      badgeLabel: pickFixtureText("Signed", "تم التوقيع", language),
      badgeTone: "info",
      effectiveDateLabel: "2026-11-24",
      reason: pickFixtureText(
        "Counter-signed by Club Board",
        "تم التوقيع من مجلس الإدارة",
        language,
      ),
    },
  ];

  const renderSlotContent = () => (
    <Tabs value={activeTab} onValueChange={setActiveTab} dir={direction} className="flex flex-col">
      <div className="border-b border-nx-line px-5 py-4">
        {isLoading ? (
          <div className="space-y-2">
            <BakeoffSkeleton
              contender={contender}
              shape="title"
              direction={direction}
              reducedMotion={reducedMotion}
              className="w-48"
            />
            <BakeoffSkeleton
              contender={contender}
              shape="text"
              direction={direction}
              reducedMotion={reducedMotion}
              className="w-32"
            />
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-nx-ink">
                {pickFixtureText("Riyadh Falcons Academy", "أكاديمية صقور الرياض", language)}
              </h3>
              <p className="text-xs text-nx-ink-3">
                {tb("skeletonBakeoff.surfaces.detailSheet.recordType")}
              </p>
            </div>
            <Badge variant="success">{pickFixtureText("Active", "نشط", language)}</Badge>
          </div>
        )}
      </div>

      <TabsList variant="underline" className="w-full justify-start overflow-x-auto px-5">
        <TabsTrigger value="overview">
          {tb("skeletonBakeoff.surfaces.detailSheet.tabOverview")}
        </TabsTrigger>
        <TabsTrigger value="custom">
          {tb("skeletonBakeoff.surfaces.detailSheet.tabCustom")}
        </TabsTrigger>
        <TabsTrigger value="timeline">
          {tb("skeletonBakeoff.surfaces.detailSheet.tabTimeline")}
        </TabsTrigger>
      </TabsList>

      <div className="p-5">
        <TabsContent value="overview" className="mt-0 space-y-3">
          {isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-4 border-b border-nx-line pb-2 last:border-b-0"
                >
                  <BakeoffSkeleton
                    contender={contender}
                    shape="text"
                    direction={direction}
                    reducedMotion={reducedMotion}
                    className="w-24"
                  />
                  <BakeoffSkeleton
                    contender={contender}
                    shape="text"
                    direction={direction}
                    reducedMotion={reducedMotion}
                    className="w-36"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <DetailRow
                label={pickFixtureText("Contract ID", "رقم العقد", language)}
                value="CTR-2026-101"
                mono
              />
              <DetailRow
                label={pickFixtureText("Annual Value", "القيمة السنوية", language)}
                value={<bdi dir="ltr">SAR 185,000</bdi>}
              />
              <DetailRow
                label={pickFixtureText("Renewal Date", "تاريخ التجديد", language)}
                value={<bdi dir="ltr">2027-03-15</bdi>}
              />
              <DetailRow
                label={pickFixtureText("Primary Contact", "جهة الاتصال", language)}
                value="Tariq Mansour"
              />
            </div>
          )}
        </TabsContent>

        <TabsContent value="custom" className="mt-0 space-y-3">
          {isLoading ? (
            <BakeoffSkeleton
              contender={contender}
              shape="text"
              lines={3}
              direction={direction}
              reducedMotion={reducedMotion}
            />
          ) : (
            <div className="space-y-3">
              <DetailRow
                label={pickFixtureText("Federation ID", "ترخيص الاتحاد", language)}
                value="SA-FED-2026-884"
                mono
              />
              <DetailRow
                label={pickFixtureText("Preferred Surface", "نوع الأرضية", language)}
                value={pickFixtureText("Panoramic Padel", "بادل بانورامي", language)}
              />
            </div>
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
      </div>
    </Tabs>
  );

  return (
    <Card className="border-nx-line bg-nx-surface" data-testid="surface-detail-sheet">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <div>
          <CardTitle className="text-base">
            {tb("skeletonBakeoff.surfaces.detailSheet.title")}
          </CardTitle>
          <p className="text-xs text-nx-ink-3">
            {tb("skeletonBakeoff.surfaces.detailSheet.subtitle")}
          </p>
        </div>
        <Button
          ref={openDrawerButtonRef}
          type="button"
          size="sm"
          variant="outline"
          data-testid="open-detail-sheet-btn"
          onClick={() => onDrawerOpenChange(true)}
        >
          {tb("skeletonBakeoff.controls.openDrawerBtn")}
        </Button>
      </CardHeader>

      <CardContent>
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
            testId="detail-sheet-region"
          >
            <div className="mx-auto max-w-xl rounded-nx-lg border border-nx-line bg-nx-popover">
              {renderSlotContent()}
            </div>
          </LoadingRegion>
        </BakeoffStateFrame>
      </CardContent>

      <DetailSheetDrawerPreview
        open={drawerOpen}
        onOpenChange={onDrawerOpenChange}
        openerRef={openDrawerButtonRef}
        activeTab={activeTab}
        onActiveTabChange={setActiveTab}
        contender={contender}
        state={state}
        direction={direction}
        language={language}
        reducedMotion={reducedMotion}
        themeOverride={themeOverride}
        onRetry={onRetry}
        timelineItems={timelineItems}
        tb={tb}
      />
    </Card>
  );
}
