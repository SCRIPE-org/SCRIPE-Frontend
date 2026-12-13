"use client";

import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Filter, Search, X } from "lucide-react";
import { PipelineSelector } from "@modules/crm/shared";
import type { CrmWorkflowDefinition } from "@modules/crm/workflows";
import type { OpportunityStatus } from "../../domain/entities/OpportunityEntity";

/** Props for `OpportunitiesToolbarContent`. */
export interface OpportunitiesToolbarContentProps {
  t: (key: string, params?: Record<string, string | number>) => string;
  isRtl: boolean;
  search?: string;
  onSearchChange?: (search: string) => void;
  activeDealWorkflowId: string;
  onSelectWorkflow: (id: string) => void;
  dealWorkflows: CrmWorkflowDefinition[];
  stageFilter: string | undefined;
  onStageFilterChange: (stage?: string) => void;
  stages: { key: string | undefined; label: string }[];
  statusFilter?: OpportunityStatus | undefined;
  onStatusFilterChange?: (status?: OpportunityStatus) => void;
  statuses?: { key: OpportunityStatus | undefined; label: string }[];
  hideStatusFilter?: boolean;
  activeFilterCount?: number;
  onOpenFilters?: () => void;
}

/** Single-row non-colliding filter toolbar for Opportunities CRUD workbench. */
export function OpportunitiesToolbarContent({
  t,
  isRtl,
  search = "",
  onSearchChange,
  activeDealWorkflowId,
  onSelectWorkflow,
  dealWorkflows,
  stageFilter,
  onStageFilterChange,
  stages,
  statusFilter,
  onStatusFilterChange,
  statuses = [],
  hideStatusFilter = false,
  activeFilterCount = 0,
  onOpenFilters,
}: OpportunitiesToolbarContentProps) {
  return (
    <div className="flex flex-nowrap items-center gap-1.5 min-w-0" dir={isRtl ? "rtl" : "ltr"}>
      {onSearchChange && (
        <div className="relative flex-1 min-w-[160px] max-w-sm">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-3.5 text-nx-ink-3 pointer-events-none" />
          <Input
            placeholder={t("crmOpportunities.actions.searchPlaceholder")}
            aria-label={t("crmOpportunities.actions.searchPlaceholder")}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="ps-8 pe-8 h-8 text-xs border-nx-line bg-nx-surface text-nx-ink"
          />
          {search.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onSearchChange("")}
              aria-label={t("crmOpportunities.actions.clearSearch")}
              className="absolute end-1 top-1/2 h-6 w-6 -translate-y-1/2 p-0 text-nx-ink-3 hover:text-nx-ink"
            >
              <X className="size-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      )}

      {onOpenFilters && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          data-testid="opportunities-filters-button"
          onClick={onOpenFilters}
          className="h-8 gap-1.5 px-2.5 text-xs font-medium border-nx-line bg-nx-surface text-nx-ink shrink-0"
        >
          <Filter className="size-3.5 text-nx-ink-3" aria-hidden="true" />
          <span>{t("crmOpportunities.filters.title", { defaultValue: "Filters" })}</span>
          {activeFilterCount > 0 && (
            <Badge
              variant="neutral"
              data-testid="opportunities-filters-count"
              className="h-4 min-w-4 rounded-full bg-nx-accent-fill px-1 text-[10px] font-bold text-nx-on-fill tabular-nums"
            >
              {activeFilterCount}
            </Badge>
          )}
        </Button>
      )}

      <div className="hidden 2xl:flex items-center gap-1.5 min-w-0 shrink-0">
        <div className="w-[155px] min-w-0">
          <PipelineSelector
            pipelines={dealWorkflows}
            value={activeDealWorkflowId}
            onChange={onSelectWorkflow}
            entityType="deal"
            triggerClassName="h-8 text-xs w-full max-w-[155px]"
            data-testid="deal-pipeline-selector"
          />
        </div>
        <div className="w-[125px] min-w-0">
          <Select
            value={stageFilter || "all"}
            onValueChange={(val) => onStageFilterChange(val === "all" ? undefined : val)}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder={t("crmOpportunities.actions.filterByStage")} />
            </SelectTrigger>
            <SelectContent>
              {stages.map((stg) => (
                <SelectItem key={stg.key || "all"} value={stg.key || "all"}>
                  {stg.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {!hideStatusFilter && onStatusFilterChange && statuses.length > 0 && (
          <div className="w-28">
            <Select
              value={statusFilter || "all"}
              onValueChange={(val) =>
                onStatusFilterChange(val === "all" ? undefined : (val as OpportunityStatus))
              }
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder={t("crmOpportunities.actions.filterByStatus")} />
              </SelectTrigger>
              <SelectContent>
                {statuses.map((st) => (
                  <SelectItem key={st.key || "all"} value={st.key || "all"}>
                    {st.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
    </div>
  );
}
