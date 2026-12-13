"use client";

import { Button } from "@core/ui/button";
import { Checkbox } from "@core/ui/checkbox";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { PipelineSelector } from "@modules/crm/shared";
import type { CrmWorkflowDefinition } from "@modules/crm/workflows";
import type { OpportunityDrawerFilters } from "../utils/opportunityShowcaseHelpers";

/** Props for `OpportunitiesFiltersFields`. */
export interface OpportunitiesFiltersFieldsProps {
  t: (key: string, params?: Record<string, string | number>) => string;
  activeDealWorkflowId: string;
  onSelectWorkflow: (id: string) => void;
  dealWorkflows: CrmWorkflowDefinition[];
  stages: { key: string | undefined; label: string }[];
  stageKey: string | undefined;
  onStageKeyChange: (stageKey: string | undefined) => void;
  filters: OpportunityDrawerFilters;
  onFiltersChange: (next: OpportunityDrawerFilters) => void;
  availableSources: string[];
  baseCurrency: string;
}

/** Shared filter controls used inside both the right-side Filters Sheet and mobile Filters Sheet. */
export function OpportunitiesFiltersFields({
  t,
  activeDealWorkflowId,
  onSelectWorkflow,
  dealWorkflows,
  stages,
  stageKey,
  onStageKeyChange,
  filters,
  onFiltersChange,
  availableSources,
  baseCurrency,
}: OpportunitiesFiltersFieldsProps) {
  const stageRows = stages.filter((s): s is { key: string; label: string } => Boolean(s.key));

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label className="text-xs font-semibold text-nx-ink">
          {t("crmOpportunities.filters.pipeline", { defaultValue: "Pipeline" })}
        </Label>
        <PipelineSelector
          pipelines={dealWorkflows}
          value={activeDealWorkflowId}
          onChange={onSelectWorkflow}
          entityType="deal"
          triggerClassName="h-9 text-xs w-full"
          data-testid="filters-drawer-pipeline-selector"
        />
      </div>

      {stageRows.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold text-nx-ink">
              {t("crmOpportunities.filters.stage", { defaultValue: "Stage" })}
            </Label>
            {stageKey && (
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={() => onStageKeyChange(undefined)}
                className="h-auto p-0 text-[11px] font-medium text-nx-accent"
              >
                {t("crmOpportunities.filters.allStages", { defaultValue: "All stages" })}
              </Button>
            )}
          </div>
          <div className="space-y-1.5">
            {stageRows.map((stg) => {
              const checked = stageKey === stg.key;
              return (
                <label
                  key={stg.key}
                  className="flex cursor-pointer items-center justify-between rounded-nx-md border border-nx-line bg-nx-raised px-2.5 py-1.5 text-xs text-nx-ink transition-colors hover:bg-nx-hover"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(next) => onStageKeyChange(next ? stg.key : undefined)}
                      aria-label={stg.label}
                    />
                    <span className="truncate font-medium">{stg.label}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label className="text-xs font-semibold text-nx-ink">
          {`${t("crmOpportunities.filters.dealValue", { defaultValue: "Deal value" })} (${baseCurrency})`}
        </Label>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <span className="text-[11px] text-nx-ink-3">
              {t("crmOpportunities.filters.minAmount", { defaultValue: "Minimum" })}
            </span>
            <Input
              type="number"
              min={0}
              data-testid="filters-min-amount"
              placeholder={t("crmOpportunities.filters.anyAmount", { defaultValue: "Any" })}
              value={filters.minAmount ?? ""}
              onChange={(e) => {
                const raw = e.target.value.trim();
                onFiltersChange({ ...filters, minAmount: raw === "" ? undefined : Number(raw) });
              }}
              className="h-8 text-xs tabular-nums"
            />
          </div>
          <div className="space-y-1">
            <span className="text-[11px] text-nx-ink-3">
              {t("crmOpportunities.filters.maxAmount", { defaultValue: "Maximum" })}
            </span>
            <Input
              type="number"
              min={0}
              data-testid="filters-max-amount"
              placeholder={t("crmOpportunities.filters.anyAmount", { defaultValue: "Any" })}
              value={filters.maxAmount ?? ""}
              onChange={(e) => {
                const raw = e.target.value.trim();
                onFiltersChange({ ...filters, maxAmount: raw === "" ? undefined : Number(raw) });
              }}
              className="h-8 text-xs tabular-nums"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-semibold text-nx-ink">
          {t("crmOpportunities.filters.expectedClose", { defaultValue: "Expected close" })}
        </Label>
        <Select
          value={filters.closeWindow ?? "any"}
          onValueChange={(val) =>
            onFiltersChange({
              ...filters,
              closeWindow:
                val === "any" ? undefined : (val as OpportunityDrawerFilters["closeWindow"]),
            })
          }
        >
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="any">
              {t("crmOpportunities.filters.anyDate", { defaultValue: "Any date" })}
            </SelectItem>
            <SelectItem value="this_month">
              {t("crmOpportunities.filters.thisMonth", { defaultValue: "This month" })}
            </SelectItem>
            <SelectItem value="next_30">
              {t("crmOpportunities.filters.next30Days", { defaultValue: "Next 30 days" })}
            </SelectItem>
            <SelectItem value="overdue">
              {t("crmOpportunities.filters.overdue", { defaultValue: "Overdue" })}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-semibold text-nx-ink">
          {t("crmOpportunities.filters.source", { defaultValue: "Source" })}
        </Label>
        <Select
          value={filters.source ?? "all"}
          onValueChange={(val) =>
            onFiltersChange({ ...filters, source: val === "all" ? undefined : val })
          }
        >
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              {t("crmOpportunities.filters.allSources", { defaultValue: "All sources" })}
            </SelectItem>
            {availableSources.map((src) => (
              <SelectItem key={src} value={src}>
                {src}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
