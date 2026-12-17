"use client";

import React, { useRef } from "react";
import { z } from "zod";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  HelpCircle,
  History,
  Layers,
  RotateCcw,
  Save,
  Table2,
  Upload,
  Workflow,
} from "lucide-react";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import type { CrmWorkflowEntityType } from "@modules/crm/shared";
import type { CrmWorkflowDefinition } from "@modules/crm/workflows";
import type { StudioViewMode } from "../../viewmodels/usePipelineStudioViewModel";
import type { CrmWorkflowStageNode, CrmWorkflowTransition } from "./CrmWorkflowCanvas2D";

const importedWorkflowSchema = z.object({
  stages: z
    .array(z.object({ stageKey: z.string().min(1), labelEn: z.string().min(1) }).passthrough())
    .min(2),
  transitions: z
    .array(
      z
        .object({
          id: z.string().min(1),
          fromStageKey: z.string().min(1),
          toStageKey: z.string().min(1),
        })
        .passthrough(),
    )
    .default([]),
});

/** Props for `CrmWorkflowStudioHeader`. */
export interface CrmWorkflowStudioHeaderProps {
  t: (k: string) => string;
  isAr: boolean;
  canManagePipelines: boolean;
  workflows: CrmWorkflowDefinition[];
  selectedWorkflow: CrmWorkflowDefinition | undefined;
  selectedWorkflowId: string;
  activeEntity: CrmWorkflowEntityType;
  viewMode: StudioViewMode;
  setViewMode: (mode: StudioViewMode) => void;
  activeStages: CrmWorkflowStageNode[];
  transitions: CrmWorkflowTransition[];
  hasChanges: boolean;
  setValidationBanner: (msg: string | null) => void;
  onSelectWorkflow: (workflowId: string) => void;
  onSwitchEntity: (entity: CrmWorkflowEntityType) => void;
  onBackToList: () => void;
  onResetDraft: () => void;
  onSave: () => void;
  onImportWorkflowJson?: (
    stages: CrmWorkflowStageNode[],
    transitions: CrmWorkflowTransition[],
  ) => void;
  onOpenGuide: () => void;
}

/** Header toolbar for the fullscreen 2D CRM Workflow Studio. */
export function CrmWorkflowStudioHeader({
  t,
  isAr,
  canManagePipelines,
  workflows,
  selectedWorkflow,
  selectedWorkflowId,
  activeEntity,
  viewMode,
  setViewMode,
  activeStages,
  transitions,
  hasChanges,
  setValidationBanner,
  onSelectWorkflow,
  onSwitchEntity,
  onBackToList,
  onResetDraft,
  onSave,
  onImportWorkflowJson,
  onOpenGuide,
}: CrmWorkflowStudioHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const parsed = importedWorkflowSchema.safeParse(JSON.parse(await file.text()));
      if (!parsed.success) {
        setValidationBanner(t("crmWorkflows.pipelinesPage.importedJsonError"));
        return;
      }
      onImportWorkflowJson?.(
        parsed.data.stages as unknown as CrmWorkflowStageNode[],
        parsed.data.transitions as unknown as CrmWorkflowTransition[],
      );
      setValidationBanner(
        `${t("crmWorkflows.pipelinesPage.importedJsonBanner")} (${parsed.data.stages.length} ${t("crmWorkflows.pipelinesPage.statusesCountSuffix")})`,
      );
    } catch {
      setValidationBanner(t("crmWorkflows.pipelinesPage.importedJsonError"));
    }
  };

  return (
    <header className="h-12 px-2 border-b border-nx-line bg-nx-surface flex items-center justify-between gap-1 shrink-0">
      <div className="flex items-center gap-1 shrink-0">
        <Button
          size="sm"
          variant="outline"
          onClick={onBackToList}
          data-testid="studio-back-to-list-btn"
          className="h-7 px-1.5 text-[10px] shrink-0"
        >
          <ArrowLeft className="w-3 h-3 me-0.5 rtl:rotate-180" aria-hidden="true" />
          {t("crmWorkflows.pipelinesPage.backToWorkflowsListBtn")}
        </Button>
        <div className="inline-flex items-center rounded-md border border-nx-line bg-nx-raised p-0.5 gap-0.5 shrink-0">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onSwitchEntity("deal")}
            data-testid="workflow-switch-deals"
            className={`h-6 px-1.5 text-[10px] ${activeEntity === "deal" ? "bg-nx-surface text-nx-ink border border-nx-line-hi font-semibold" : "text-nx-ink-2"}`}
          >
            {t("crmWorkflows.pipelinesPage.dealsPipelineSwitch")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onSwitchEntity("lead")}
            data-testid="workflow-switch-leads"
            className={`h-6 px-1.5 text-[10px] ${activeEntity === "lead" ? "bg-nx-surface text-nx-ink border border-nx-line-hi font-semibold" : "text-nx-ink-2"}`}
          >
            {t("crmWorkflows.pipelinesPage.leadsPipelineSwitch")}
          </Button>
        </div>
        <Select value={selectedWorkflowId} onValueChange={onSelectWorkflow}>
          <SelectTrigger
            className="h-7 min-w-[140px] max-w-[170px] w-auto text-[10px] bg-nx-raised border-nx-line shrink-0 px-1.5"
            data-testid="studio-workflow-selector"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {workflows.map((wf) => (
              <SelectItem key={wf.id} value={wf.id} className="text-xs">
                {isAr ? wf.nameAr : wf.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge
          variant="outline"
          className="text-[10px] font-mono shrink-0 whitespace-nowrap px-1"
          data-testid="studio-dynamic-stage-count"
        >
          {activeStages.length} {t("crmWorkflows.pipelinesPage.statStatusesLabel")}
        </Badge>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-6 px-1.5 text-[10px] font-mono shrink-0"
          onClick={() => {
            onResetDraft();
            setValidationBanner(
              `${t("crmWorkflows.pipelinesPage.restoredVersionBanner")} (v${selectedWorkflow?.version ?? 4}.0)`,
            );
          }}
          title={t("crmWorkflows.pipelinesPage.restoreVersionBtn")}
          data-testid="studio-workflow-version-badge"
        >
          <History className="w-2.5 h-2.5 me-0.5 text-nx-accent" />v{selectedWorkflow?.version ?? 4}
          .0
        </Button>
        {selectedWorkflow?.isActive && (
          <Badge
            variant="success"
            className="text-[10px] hidden 2xl:inline-flex shrink-0 whitespace-nowrap"
          >
            <CheckCircle2 className="w-2.5 h-2.5 me-1" />
            {t("crmWorkflows.pipelinesPage.activeInKanbanBadge")}
          </Badge>
        )}
      </div>

      <div className="inline-flex items-center rounded-md border border-nx-line bg-nx-raised p-0.5 gap-0.5 shrink-0">
        {(
          [
            {
              id: "diagram",
              icon: Workflow,
              labelKey: "crmWorkflows.pipelinesPage.viewModeDiagram",
            },
            {
              id: "classic",
              icon: Layers,
              labelKey: "crmWorkflows.pipelinesPage.viewModeClassic",
            },
            { id: "text", icon: Table2, labelKey: "crmWorkflows.pipelinesPage.viewModeText" },
          ] as const
        ).map((m) => {
          const Icon = m.icon;
          return (
            <Button
              key={m.id}
              size="sm"
              variant="ghost"
              onClick={() => setViewMode(m.id)}
              data-testid={`workflow-mode-${m.id}`}
              className={`h-6 px-1.5 text-[10px] ${viewMode === m.id ? "bg-nx-surface text-nx-ink border border-nx-line-hi font-semibold" : "text-nx-ink-2"}`}
            >
              <Icon className="w-3 h-3 me-0.5" />
              {t(m.labelKey)}
            </Button>
          );
        })}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <Button
          size="sm"
          variant="outline"
          className="h-7 px-1.5 text-[10px] shrink-0"
          onClick={onOpenGuide}
          data-testid="studio-smart-guide-btn"
        >
          <HelpCircle className="w-3 h-3 me-0.5 text-nx-accent" />
          {t("crmWorkflows.pipelinesPage.guideBtn")}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-7 px-1.5 text-[10px] hidden xl:inline-flex shrink-0"
          onClick={() => {
            const payload = JSON.stringify(
              { workflow: selectedWorkflow, stages: activeStages, transitions },
              null,
              2,
            );
            if (typeof navigator !== "undefined" && navigator.clipboard?.writeText)
              void navigator.clipboard.writeText(payload).catch(() => undefined);
            setValidationBanner(
              `${t("crmWorkflows.pipelinesPage.exportedJsonBanner")} (v${selectedWorkflow?.version ?? 4}.0 • ${payload.length}B)`,
            );
          }}
          data-testid="workflow-export-json-btn"
        >
          <Download className="w-3 h-3 me-0.5" />
          {t("crmWorkflows.pipelinesPage.exportJsonBtn")}
        </Button>
        {canManagePipelines && (
          <>
            <Input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
              data-testid="workflow-import-json-input"
            />
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-1.5 text-[10px] hidden xl:inline-flex shrink-0"
              onClick={() => fileInputRef.current?.click()}
              data-testid="workflow-import-json-btn"
            >
              <Upload className="w-3 h-3 me-0.5" />
              {t("crmWorkflows.pipelinesPage.importJsonBtn")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-1.5 text-[10px] shrink-0"
              onClick={() => {
                onResetDraft();
                onBackToList();
              }}
              data-testid="studio-discard-close-btn"
            >
              <RotateCcw className="w-3 h-3 me-0.5" />
              {t("crmWorkflows.pipelinesPage.discardCloseBtn")}
            </Button>
            <Button
              size="sm"
              className="h-7 px-2 text-[10px] shrink-0"
              onClick={onSave}
              disabled={!hasChanges}
              data-testid="save-pipeline-config-btn"
            >
              <Save className="w-3 h-3 me-0.5" />
              {t("crmWorkflows.pipelinesPage.updateWorkflowBtn")}
            </Button>
          </>
        )}
      </div>
    </header>
  );
}
