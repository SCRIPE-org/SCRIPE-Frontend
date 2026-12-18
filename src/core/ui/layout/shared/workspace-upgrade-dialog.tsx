"use client";

import React from "react";
import { ArrowUpCircle } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";
import { Button } from "@core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";

export interface WorkspaceUpgradeDialogProps {
  workspaceName: string;
  /**
   * True when the module is locked only because no tenant context is active.
   * Changes the dialog copy to "Select a Tenant" instead of "Upgrade Plan".
   */
  isNeedsTenant: boolean;
  onClose: () => void;
  onUpgrade: () => void;
}

/**
 * Shared locked-workspace upgrade / tenant-context selection modal consumed by
 * `/hub`, Legacy Nexus launcher, and the Adaptive shell without `layout/nexus/*` coupling.
 */
export function WorkspaceUpgradeDialog({
  workspaceName,
  isNeedsTenant,
  onClose,
  onUpgrade,
}: WorkspaceUpgradeDialogProps) {
  const { t } = useI18n();

  const copy = isNeedsTenant
    ? {
        title: t("shell.launcher.selectTenant.title"),
        description: t("shell.launcher.selectTenant.description", { name: workspaceName }),
        cta: t("shell.launcher.selectTenant.cta"),
      }
    : {
        title: t("shell.launcher.upgrade.title"),
        description: t("shell.launcher.upgrade.description", { name: workspaceName }),
        cta: t("shell.launcher.upgrade.cta"),
      };

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div
            className={cn(
              "flex h-12 w-12 items-center justify-center rounded-nx-md border",
              isNeedsTenant
                ? "border-info/30 bg-info/10 text-info"
                : "border-warning/30 bg-warning/15 text-nx-warning-strong",
            )}
          >
            <ArrowUpCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="button" onClick={onUpgrade}>
            {copy.cta}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
