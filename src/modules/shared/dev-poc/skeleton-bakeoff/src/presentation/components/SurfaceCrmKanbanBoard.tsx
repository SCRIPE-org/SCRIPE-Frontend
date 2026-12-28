"use client";

import type { Language } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { cn } from "@core/common/utils";
import { KANBAN_STAGE_FIXTURES, pickFixtureText } from "../fixtures/deterministic-fixtures";
import { BakeoffSkeleton, BakeoffStateFrame, LoadingRegion } from "./BakeoffSkeletonAdapters";
import type {
  BakeoffContenderId,
  BakeoffDensity,
  BakeoffLifecycleState,
} from "../types/bakeoff-types";

/** Props for Surface 2 (7-Column CRM Kanban Board). */
export interface SurfaceCrmKanbanBoardProps {
  contender: BakeoffContenderId;
  state: BakeoffLifecycleState;
  density: BakeoffDensity;
  direction: "ltr" | "rtl";
  language: Language;
  reducedMotion: boolean;
  onRetry: () => void;
  tb: (key: string) => string;
}

const CARD_HEIGHT: Record<BakeoffDensity, string> = {
  compact: "p-2.5 min-h-[72px]",
  standard: "p-3 min-h-[88px]",
  comfortable: "p-4 min-h-[104px]",
};

/**
 * Surface 2: 7-stage CRM Kanban preserving stage headers while skeletonizing cards
 * and column totals (never rendering fabricated `SAR 0` sums).
 */
export function SurfaceCrmKanbanBoard({
  contender,
  state,
  density,
  direction,
  language,
  reducedMotion,
  onRetry,
  tb,
}: SurfaceCrmKanbanBoardProps) {
  const isLoading = state === "initial_loading";
  const cardPad = CARD_HEIGHT[density];

  return (
    <Card className="border-nx-line bg-nx-surface" data-testid="surface-crm-kanban">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <div>
          <CardTitle className="text-base">
            {tb("skeletonBakeoff.surfaces.crmKanban.title")}
          </CardTitle>
          <p className="text-xs text-nx-ink-3">
            {tb("skeletonBakeoff.surfaces.crmKanban.subtitle")}
          </p>
        </div>
        {isLoading ? (
          <BakeoffSkeleton
            contender={contender}
            shape="chip"
            direction={direction}
            reducedMotion={reducedMotion}
            className="w-40"
          />
        ) : (
          <Badge variant="neutral">7 Stages • 10 Deals</Badge>
        )}
      </CardHeader>

      <CardContent>
        <BakeoffStateFrame
          state={state}
          emptyTitle={tb("skeletonBakeoff.surfaces.crmKanban.emptyTitle")}
          errorTitle={tb("skeletonBakeoff.surfaces.crmKanban.errorTitle")}
          retryLabel={tb("skeletonBakeoff.surfaces.crmKanban.retry")}
          refreshingLabel={tb("skeletonBakeoff.surfaces.flsTable.refreshingPill")}
          onRetry={onRetry}
        >
          <LoadingRegion
            loading={isLoading}
            label={tb("skeletonBakeoff.surfaces.crmKanban.loadingLabel")}
            testId="crm-kanban-region"
          >
            <div className="flex gap-3 overflow-x-auto pb-2">
              {KANBAN_STAGE_FIXTURES.map((stage) => (
                <div
                  key={stage.key}
                  data-testid={`kanban-stage-${stage.key}`}
                  className="flex w-[220px] min-w-[220px] shrink-0 flex-col gap-2 rounded-nx-lg border border-nx-line bg-nx-raised p-2.5"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-nx-line pb-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={cn("h-2 w-2 shrink-0 rounded-full", stage.dotClass)}
                        aria-hidden="true"
                      />
                      <span className="truncate text-xs font-semibold text-nx-ink">
                        {pickFixtureText(stage.labelEn, stage.labelAr, language)}
                      </span>
                    </div>
                    {isLoading ? (
                      <BakeoffSkeleton
                        contender={contender}
                        shape="chip"
                        direction={direction}
                        reducedMotion={reducedMotion}
                        className="h-4 w-14"
                      />
                    ) : (
                      <bdi dir="ltr" className="text-xs font-medium tabular-nums text-nx-ink-2">
                        {stage.totalSar}
                      </bdi>
                    )}
                  </div>

                  {isLoading
                    ? Array.from({ length: stage.skeletonCardCount }).map((_, idx) => (
                        <div
                          key={`${stage.key}-sk-${idx}`}
                          className={cn(
                            "rounded-nx-md border border-nx-line bg-nx-surface space-y-2",
                            cardPad,
                          )}
                        >
                          <BakeoffSkeleton
                            contender={contender}
                            shape="text"
                            direction={direction}
                            reducedMotion={reducedMotion}
                            className="w-4/5"
                          />
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <BakeoffSkeleton
                              contender={contender}
                              shape="text"
                              direction={direction}
                              reducedMotion={reducedMotion}
                              className="h-3 w-16"
                            />
                            <BakeoffSkeleton
                              contender={contender}
                              shape="chip"
                              direction={direction}
                              reducedMotion={reducedMotion}
                              className="h-4 w-14"
                            />
                          </div>
                        </div>
                      ))
                    : stage.cards.map((card) => (
                        <div
                          key={card.id}
                          className={cn(
                            "rounded-nx-md border border-nx-line bg-nx-surface space-y-2",
                            cardPad,
                          )}
                        >
                          <p className="truncate text-xs font-semibold text-nx-ink">
                            {pickFixtureText(card.titleEn, card.titleAr, language)}
                          </p>
                          <div className="flex items-center justify-between gap-2 text-xs text-nx-ink-3">
                            <span>{card.owner}</span>
                            <bdi dir="ltr" className="font-medium tabular-nums text-nx-ink">
                              {card.amountSar}
                            </bdi>
                          </div>
                        </div>
                      ))}
                </div>
              ))}
            </div>
          </LoadingRegion>
        </BakeoffStateFrame>
      </CardContent>
    </Card>
  );
}
