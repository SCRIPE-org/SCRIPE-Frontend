"use client";

import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { cn } from "@core/common/utils";
import { Search } from "lucide-react";
import { PipelineSelector } from "@modules/crm/shared";
import type { CrmWorkflowDefinition } from "@modules/crm";
import type { LeadStatus } from "../../domain/entities/LeadEntity";

interface LeadsToolbarContentProps {
  t: (key: string, params?: Record<string, string | number>) => string;
  isRtl: boolean;
  search: string;
  onSearchChange: (search: string) => void;
  matchedLeadWorkflow?: CrmWorkflowDefinition;
  selectedLeadPipelineLabel: string;
  leadWorkflows: CrmWorkflowDefinition[];
  onSelectPipeline: (id: string) => void;
  statuses: { key: LeadStatus | undefined; label: string }[];
  statusFilter: LeadStatus | undefined;
  onStatusFilterChange: (status?: LeadStatus) => void;
}

/** Search input, unified pipeline selector, and status filter strip rendered inside Leads GenericCrudView toolbar. */
export function LeadsToolbarContent({
  t,
  isRtl,
  search,
  onSearchChange,
  matchedLeadWorkflow,
  leadWorkflows,
  onSelectPipeline,
  statuses,
  statusFilter,
  onStatusFilterChange,
}: LeadsToolbarContentProps) {
  return (
    <div
      className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 flex-1 min-w-0 w-full"
      dir={isRtl ? "rtl" : "ltr"}
    >
      <div className="relative w-full sm:flex-1 sm:max-w-sm min-w-0">
        <Search className="absolute start-3 top-2.5 size-3.5 text-nx-ink-3 pointer-events-none" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t("crmLeads.actions.searchPlaceholder")}
          className="h-8 ps-8 pe-3 text-xs border-nx-line bg-nx-surface text-nx-ink"
        />
      </div>
      <div className="w-full sm:w-auto sm:min-w-[12.5rem] sm:max-w-[17rem] min-w-0">
        <PipelineSelector
          pipelines={leadWorkflows}
          value={matchedLeadWorkflow?.id ?? ""}
          onChange={(id) => { if (id) onSelectPipeline(id); }}
          entityType="lead"
          placeholder={t("crmLeads.actions.allPipelines")}
          ariaLabel={t("crmLeads.actions.filterPipelineLabel")}
          data-testid="lead-pipeline-selector"
        />
      </div>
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
                "h-7 px-2.5 text-xs font-medium rounded-nx-md transition-all select-none whitespace-nowrap",
                isSelected
                  ? "border-primary/40 bg-nx-accent-wash text-nx-accent font-semibold"
                  : "border-nx-line bg-nx-surface text-nx-ink-2 hover:bg-nx-raised hover:text-nx-ink"
              )}
            >
              {item.label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
