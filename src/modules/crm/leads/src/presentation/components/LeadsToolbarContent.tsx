"use client";

import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import { cn } from "@core/common/utils";
import { Filter, Search, X } from "lucide-react";
import { PipelineSelector } from "@modules/crm/shared";
import type { CrmWorkflowDefinition } from "@modules/crm/workflows";
import type { LeadStatus } from "../../domain/entities/LeadEntity";

interface LeadsToolbarContentProps {
  t: (key: string, params?: Record<string, string | number>) => string;
  isRtl: boolean;
  search?: string;
  onSearchChange?: (search: string) => void;
  matchedLeadWorkflow?: CrmWorkflowDefinition;
  selectedLeadPipelineLabel: string;
  leadWorkflows: CrmWorkflowDefinition[];
  onSelectPipeline: (id: string) => void;
  statuses?: { key: LeadStatus | undefined; label: string }[];
  statusFilter?: LeadStatus | undefined;
  onStatusFilterChange?: (status?: LeadStatus) => void;
  hideStatusFilter?: boolean;
}

/** Search input and unified pipeline selector rendered inside Leads integrated toolbar. */
export function LeadsToolbarContent({
  t,
  isRtl,
  search = "",
  onSearchChange,
  matchedLeadWorkflow,
  leadWorkflows,
  onSelectPipeline,
  statuses = [],
  statusFilter,
  onStatusFilterChange,
  hideStatusFilter = false,
}: LeadsToolbarContentProps) {
  return (
    <div className="flex flex-nowrap items-center gap-1.5 min-w-0" dir={isRtl ? "rtl" : "ltr"}>
      {onSearchChange && (
        <div className="relative flex-1 min-w-[160px] max-w-sm">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-3.5 text-nx-ink-3 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t("crmLeads.actions.searchPlaceholder")}
            aria-label={t("crmLeads.actions.searchPlaceholder")}
            className="h-8 ps-8 pe-8 text-xs border-nx-line bg-nx-surface text-nx-ink"
          />
          {search.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onSearchChange("")}
              aria-label={t("crmLeads.actions.clearSearch", { defaultValue: "Clear search" })}
              className="absolute end-1 top-1/2 h-6 w-6 -translate-y-1/2 p-0 text-nx-ink-3 hover:text-nx-ink"
            >
              <X className="size-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      )}
      <div className="2xl:hidden shrink-0">
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 px-2.5 text-xs border-nx-line"
            >
              <Filter className="size-3.5" aria-hidden="true" />
              <span>{t("crm.actions.filters", { defaultValue: "Filters" })}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 p-3 space-y-2">
            <p className="text-xs font-semibold text-nx-ink">
              {t("crmLeads.actions.filterPipelineLabel")}
            </p>
            <PipelineSelector
              pipelines={leadWorkflows}
              value={matchedLeadWorkflow?.id ?? ""}
              onChange={(id) => {
                if (id) onSelectPipeline(id);
              }}
              entityType="lead"
              placeholder={t("crmLeads.actions.allPipelines")}
              ariaLabel={t("crmLeads.actions.filterPipelineLabel")}
              triggerClassName="w-full"
            />
          </PopoverContent>
        </Popover>
      </div>
      <div className="hidden 2xl:block w-[160px] min-w-0 shrink-0">
        <PipelineSelector
          pipelines={leadWorkflows}
          value={matchedLeadWorkflow?.id ?? ""}
          onChange={(id) => {
            if (id) onSelectPipeline(id);
          }}
          entityType="lead"
          placeholder={t("crmLeads.actions.allPipelines")}
          ariaLabel={t("crmLeads.actions.filterPipelineLabel")}
          triggerClassName="w-full max-w-[160px]"
          data-testid="lead-pipeline-selector"
        />
      </div>
      {!hideStatusFilter && onStatusFilterChange && statuses.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
          {statuses.map((item) => {
            const isSelected = statusFilter === item.key;
            return (
              <Button
                key={item.label}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onStatusFilterChange(item.key)}
                className={cn(
                  "h-7 px-2.5 text-xs font-medium rounded-nx-md transition-colors select-none whitespace-nowrap",
                  isSelected
                    ? "border-nx-accent bg-nx-accent-wash text-nx-accent font-semibold"
                    : "border-nx-line bg-nx-surface text-nx-ink-2 hover:bg-nx-raised hover:text-nx-ink",
                )}
              >
                {item.label}
              </Button>
            );
          })}
        </div>
      )}
    </div>
  );
}
