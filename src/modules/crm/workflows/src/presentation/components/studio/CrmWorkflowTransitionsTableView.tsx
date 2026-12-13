"use client";

import React from "react";
import { Plus, ShieldCheck, Zap } from "lucide-react";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { CellStatusDot } from "@core/crud/cells";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import type { CrmCustomFieldDefinition } from "@modules/crm/shared";
import type { CrmWorkflowStageNode, CrmWorkflowTransition } from "./CrmWorkflowCanvas2D";
import { countTransitionRules, formatExitFieldLabel } from "./crmWorkflowTransitionFormatters";

/** Props for `CrmWorkflowTransitionsTableView`. */
export interface CrmWorkflowTransitionsTableViewProps {
  t: (k: string) => string;
  isAr: boolean;
  stages: CrmWorkflowStageNode[];
  transitions: CrmWorkflowTransition[];
  selectedTransitionId: string | null;
  crmCustomFields: CrmCustomFieldDefinition[];
  onSelectTransition: (id: string) => void;
  onOpenAddTransition: () => void;
}

/**
 * Pure declarative Transitions Matrix Table View for Text mode in the 2D Workflow Studio (<200 lines).
 */
export function CrmWorkflowTransitionsTableView({
  t,
  isAr,
  stages,
  transitions,
  selectedTransitionId,
  crmCustomFields,
  onSelectTransition,
  onOpenAddTransition,
}: CrmWorkflowTransitionsTableViewProps) {
  const stageLabel = (key: string) => {
    if (key === "*") return t("crmWorkflows.pipelinesPage.anyStageGlobal");
    const found = stages.find((s) => s.stageKey === key);
    return found ? (isAr ? found.labelAr : found.labelEn) : key;
  };

  return (
    <div
      className="flex-1 overflow-auto bg-nx-ground p-6 space-y-4"
      data-testid="workflow-text-mode-table"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-nx-ink">
            {t("crmWorkflows.pipelinesPage.transitionsMatrixTitle")}
          </h3>
          <p className="text-xs text-nx-ink-2">
            {t("crmWorkflows.pipelinesPage.transitionsMatrixSubtitle")}
          </p>
        </div>
        <Button size="sm" onClick={onOpenAddTransition}>
          <Plus className="w-3.5 h-3.5 me-1.5" />
          {t("crmWorkflows.pipelinesPage.addTransitionBtn")}
        </Button>
      </div>

      <div className="rounded-nx-md border border-nx-line bg-nx-surface overflow-hidden">
        <Table className="w-full text-xs">
          <TableHeader sticky>
            <TableRow className="bg-nx-raised text-nx-ink-2 font-semibold">
              <TableHead className="text-start px-3.5 py-2.5">
                {t("crmWorkflows.pipelinesPage.colTransitionName")}
              </TableHead>
              <TableHead className="text-start px-3.5 py-2.5">
                {t("crmWorkflows.pipelinesPage.colFromStatus")}
              </TableHead>
              <TableHead className="text-start px-3.5 py-2.5">
                {t("crmWorkflows.pipelinesPage.colToStatus")}
              </TableHead>
              <TableHead className="text-start px-3.5 py-2.5">
                {t("crmWorkflows.pipelinesPage.colRulesValidators")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transitions.map((tr) => {
              const isSelected = selectedTransitionId === tr.id;
              return (
                <TableRow
                  key={tr.id}
                  clickable
                  selected={isSelected}
                  data-testid={`transition-row-${tr.fromStageKey}`}
                  onClick={() => onSelectTransition(tr.id)}
                >
                  <TableCell className="px-3.5 py-2.5 font-semibold text-nx-ink">
                    <span className="inline-flex items-center gap-1.5">
                      <Zap
                        className="w-3.5 h-3.5 text-nx-warning-strong shrink-0"
                        aria-hidden="true"
                      />
                      <span>{isAr ? tr.nameAr : tr.nameEn}</span>
                    </span>
                  </TableCell>
                  <TableCell className="px-3.5 py-2.5 text-nx-ink-2 font-medium">
                    {tr.fromStageKeys && tr.fromStageKeys.length > 1 ? (
                      <div className="flex flex-wrap gap-1">
                        {tr.fromStageKeys.map((fk) => (
                          <CellStatusDot
                            key={fk}
                            variant="pill"
                            tone="neutral"
                            label={stageLabel(fk)}
                          />
                        ))}
                      </div>
                    ) : (
                      <CellStatusDot
                        variant="inline"
                        tone="neutral"
                        label={stageLabel(tr.fromStageKey)}
                      />
                    )}
                  </TableCell>
                  <TableCell className="px-3.5 py-2.5">
                    <CellStatusDot variant="pill" tone="accent" label={stageLabel(tr.toStageKey)} />
                  </TableCell>
                  <TableCell className="px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {tr.requireReason && (
                        <CellStatusDot
                          tone="warning"
                          label={t("crmWorkflows.pipelinesPage.badgeModalReason")}
                        />
                      )}
                      {tr.requireNote && (
                        <CellStatusDot
                          tone="info"
                          label={t("crmWorkflows.pipelinesPage.badgeAuditNote")}
                        />
                      )}
                      {tr.requiredFields.map((fk) => (
                        <Badge
                          key={fk}
                          variant="outline"
                          className="text-xs text-nx-ink border-nx-line"
                        >
                          <ShieldCheck className="w-3 h-3 me-1 text-info" aria-hidden="true" />
                          {formatExitFieldLabel(fk, t, isAr, crmCustomFields)}
                        </Badge>
                      ))}
                      {(tr.catalogRules ?? []).map((cr) => (
                        <Badge
                          key={cr.id}
                          variant="outline"
                          className="text-xs text-nx-ink border-nx-line"
                        >
                          <ShieldCheck className="w-3 h-3 me-1 text-nx-accent" aria-hidden="true" />
                          {isAr ? cr.titleAr : cr.titleEn}
                        </Badge>
                      ))}
                      {countTransitionRules(tr) === 0 && (
                        <span className="text-nx-ink-3">
                          {t("crmWorkflows.pipelinesPage.badgeUnrestricted")}
                        </span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
