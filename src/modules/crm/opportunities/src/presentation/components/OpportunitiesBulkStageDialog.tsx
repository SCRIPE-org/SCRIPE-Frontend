"use client";

import { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { ArrowRight } from "lucide-react";
import type { PipelineStageConfig } from "../../domain/entities/OpportunityEntity";

/** Props for `OpportunitiesBulkStageDialog`. */
export interface OpportunitiesBulkStageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedCount: number;
  stages: readonly PipelineStageConfig[];
  isSubmitting: boolean;
  onConfirm: (targetStageKey: string) => Promise<boolean>;
}

/** Modal dialog to move multiple selected Opportunities into a target pipeline stage. */
export function OpportunitiesBulkStageDialog({
  open,
  onOpenChange,
  selectedCount,
  stages,
  isSubmitting,
  onConfirm,
}: OpportunitiesBulkStageDialogProps) {
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const openStages = stages.filter(
    (s) => s.stageKey !== "default.closed_won" && s.stageKey !== "default.closed_lost",
  );
  const [targetStageKey, setTargetStageKey] = useState<string>(openStages[0]?.stageKey ?? "");
  const effectiveTarget = targetStageKey || openStages[0]?.stageKey || "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTarget) return;
    const ok = await onConfirm(effectiveTarget);
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir={isRtl ? "rtl" : "ltr"}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <ArrowRight className="size-4 text-nx-accent" aria-hidden="true" />
            <span>
              {t("crmOpportunities.bulk.stageTitle", {
                defaultValue: "Change Stage for Selected Opportunities",
              })}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            {t("crmOpportunities.bulk.stageDescription", {
              count: selectedCount,
              defaultValue: `Move ${selectedCount} selected opportunities to the chosen stage.`,
            })}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">
              {t("crmOpportunities.bulk.targetStageLabel", { defaultValue: "Target stage" })}
            </Label>
            <Select value={effectiveTarget} onValueChange={setTargetStageKey}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {openStages.map((stg) => (
                  <SelectItem key={stg.stageKey} value={stg.stageKey}>
                    {isRtl && stg.labelAr ? stg.labelAr : stg.labelEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              {t("crm.actions.cancel")}
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting || !effectiveTarget}>
              {t("crmOpportunities.bulk.confirmApply", { defaultValue: "Apply" })}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
