"use client";

import { useState } from "react";
import { Button } from "@core/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@core/ui/sheet";
import { Check } from "lucide-react";
import type { CrmWorkflowDefinition } from "@modules/crm/workflows";
import type { OpportunityDrawerFilters } from "../utils/opportunityShowcaseHelpers";
import { OpportunitiesFiltersFields } from "./OpportunitiesFiltersFields";

/** Props for `OpportunitiesFiltersSheet`. */
export interface OpportunitiesFiltersSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isRtl: boolean;
  t: (key: string, params?: Record<string, string | number>) => string;
  activeDealWorkflowId: string;
  onSelectWorkflow: (id: string) => void;
  dealWorkflows: CrmWorkflowDefinition[];
  stages: { key: string | undefined; label: string }[];
  stageFilter: string | undefined;
  drawerFilters: OpportunityDrawerFilters;
  availableSources: string[];
  baseCurrency: string;
  onApply: (nextStage: string | undefined, nextFilters: OpportunityDrawerFilters) => void;
  onReset: () => void;
}

/** Right-side slide-over filter drawer for CRM Opportunities (Pipeline, Stage, Value, Close window, Source). */
export function OpportunitiesFiltersSheet({
  open,
  onOpenChange,
  isRtl,
  t,
  activeDealWorkflowId,
  onSelectWorkflow,
  dealWorkflows,
  stages,
  stageFilter,
  drawerFilters,
  availableSources,
  baseCurrency,
  onApply,
  onReset,
}: OpportunitiesFiltersSheetProps) {
  const [prevOpen, setPrevOpen] = useState(open);
  const [draftStageKey, setDraftStageKey] = useState<string | undefined>(stageFilter);
  const [draftFilters, setDraftFilters] = useState<OpportunityDrawerFilters>(drawerFilters);

  if (open && !prevOpen) {
    setPrevOpen(true);
    setDraftStageKey(stageFilter);
    setDraftFilters(drawerFilters);
  } else if (!open && prevOpen) {
    setPrevOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isRtl ? "left" : "right"}
        data-testid="opportunities-filters-sheet"
        className="flex h-full max-h-[100dvh] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-md"
      >
        <SheetHeader className="border-b border-nx-line px-5 py-4">
          <SheetTitle className="text-base font-bold text-nx-ink">
            {t("crmOpportunities.filters.title", { defaultValue: "Filters" })}
          </SheetTitle>
          <SheetDescription className="text-xs text-nx-ink-3">
            {t("crmOpportunities.filters.description", {
              defaultValue: "Narrow the results by opportunity attributes.",
            })}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <OpportunitiesFiltersFields
            t={t}
            activeDealWorkflowId={activeDealWorkflowId}
            onSelectWorkflow={onSelectWorkflow}
            dealWorkflows={dealWorkflows}
            stages={stages}
            stageKey={draftStageKey}
            onStageKeyChange={setDraftStageKey}
            filters={draftFilters}
            onFiltersChange={setDraftFilters}
            availableSources={availableSources}
            baseCurrency={baseCurrency}
          />
          <p className="text-[11px] text-nx-ink-3 pt-1">
            {t("crmOpportunities.filters.helperNote", {
              defaultValue: "Filter conditions apply to the current view.",
            })}
          </p>
        </div>

        <SheetFooter className="border-t border-nx-line bg-nx-surface px-5 py-3 flex-row items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="opportunities-filters-reset"
            onClick={() => {
              setDraftStageKey(undefined);
              setDraftFilters({});
              onReset();
              onOpenChange(false);
            }}
            className="h-8 text-xs font-medium"
          >
            {t("crmOpportunities.filters.resetAll", { defaultValue: "Reset all" })}
          </Button>
          <Button
            type="button"
            size="sm"
            data-testid="opportunities-filters-apply"
            onClick={() => {
              onApply(draftStageKey, draftFilters);
              onOpenChange(false);
            }}
            className="h-8 gap-1.5 text-xs font-bold"
          >
            <Check className="size-3.5" aria-hidden="true" />
            <span>
              {t("crmOpportunities.filters.applyFilters", { defaultValue: "Apply filters" })}
            </span>
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
