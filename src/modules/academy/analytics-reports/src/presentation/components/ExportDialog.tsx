"use client";

import React, { useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { ACADEMY_PERMISSIONS } from "@modules/academy/shared";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Label } from "@core/ui/label";
import { RadioGroup, RadioGroupItem } from "@core/ui/radio-group";

interface ExportDialogProps {
  isOpen: boolean;
  exporting?: boolean;
  datasetPermissions: {
    athletes: boolean;
    enrollments: boolean;
    groups: boolean;
    trials: boolean;
  };
  onClose: () => void;
  onDownload: (dataset: string) => void | Promise<void>;
  t: (key: string, options?: Record<string, string | number>) => string;
}

export function ExportDialog({
  isOpen,
  exporting = false,
  datasetPermissions,
  onClose,
  onDownload,
  t,
}: ExportDialogProps) {
  const datasets = [
    {
      id: "athletes",
      label: t("academy.reports.exportDialog.datasetAthletes"),
      desc: t("academy.reports.exportDialog.datasetAthletesDesc"),
      allowed: datasetPermissions.athletes,
      permission: ACADEMY_PERMISSIONS.ACADEMY_ATHLETES_VIEW,
    },
    {
      id: "enrollments",
      label: t("academy.reports.exportDialog.datasetEnrollments"),
      desc: t("academy.reports.exportDialog.datasetEnrollmentsDesc"),
      allowed: datasetPermissions.enrollments,
      permission: ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_VIEW,
    },
    {
      id: "groups",
      label: t("academy.reports.exportDialog.datasetGroups"),
      desc: t("academy.reports.exportDialog.datasetGroupsDesc"),
      allowed: datasetPermissions.groups,
      permission: ACADEMY_PERMISSIONS.ACADEMY_GROUPS_VIEW,
    },
    {
      id: "trials",
      label: t("academy.reports.exportDialog.datasetTrials"),
      desc: t("academy.reports.exportDialog.datasetTrialsDesc"),
      allowed: datasetPermissions.trials,
      permission: ACADEMY_PERMISSIONS.ACADEMY_TRIALS_VIEW,
    },
  ];

  const firstAllowed = datasets.find((d) => d.allowed)?.id ?? "athletes";
  const [dataset, setDataset] = useState<string>(firstAllowed);

  const selectedEntry = datasets.find((d) => d.id === dataset);
  const canDownloadSelected = Boolean(selectedEntry?.allowed) && !exporting;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("academy.reports.exportDialog.title")}</DialogTitle>
          <DialogDescription>
            {t("academy.reports.exportDialog.description")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <Label className="text-xs font-semibold text-nx-ink">
            {t("academy.reports.exportDialog.datasetLabel")}
          </Label>
          <RadioGroup value={dataset} onValueChange={setDataset} className="space-y-2">
            {datasets.map((d) => (
              <Label
                key={d.id}
                htmlFor={`export-dataset-${d.id}`}
                className={`flex cursor-pointer items-start gap-3 rounded-nx-lg border p-3 transition-colors ${
                  !d.allowed
                    ? "cursor-not-allowed border-nx-line bg-nx-raised opacity-60"
                    : dataset === d.id
                      ? "border-primary/30 bg-nx-accent-wash text-nx-ink"
                      : "border-nx-line bg-nx-surface text-nx-ink-2 hover:border-nx-line-hi hover:bg-nx-raised"
                }`}
              >
                <RadioGroupItem
                  id={`export-dataset-${d.id}`}
                  value={d.id}
                  disabled={!d.allowed}
                  className="mt-0.5"
                />
                <div className="flex-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-nx-ink">{d.label}</span>
                    {!d.allowed && (
                      <Badge variant="neutral">
                        <Lock className="h-3 w-3" />
                        <span>{d.permission}</span>
                      </Badge>
                    )}
                  </div>
                  <span className="mt-0.5 block text-xs font-normal text-nx-ink-3">
                    {d.desc}
                  </span>
                </div>
              </Label>
            ))}
          </RadioGroup>

          <div className="space-y-2 rounded-nx-lg border border-nx-line bg-nx-raised p-3 text-xs text-nx-ink-2">
            <div className="flex items-center gap-1.5 font-medium text-success">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>{t("academy.reports.exportDialog.piiNotice")}</span>
            </div>
            <div className="flex items-center gap-1.5 text-nx-ink-3">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span>{t("academy.reports.exportDialog.csvSanitizationNotice")}</span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={exporting}>
            {t("academy.reports.exportDialog.cancel")}
          </Button>
          <Button
            type="button"
            disabled={!canDownloadSelected}
            onClick={() => void onDownload(dataset)}
          >
            {t("academy.reports.exportDialog.download")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
