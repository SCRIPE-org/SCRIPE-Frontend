"use client";

import { AlertTriangle, Lock, RotateCcw, Shield, Trash2, Unlock, UserPlus, Users } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Label } from "@core/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@core/ui/select";
import { CrmEntitySearchSelect } from "@modules/crm/shared";
import type { CrmWorkflowDefinition } from "../../../domain/constants/crmWorkflowDefaults";
import type {
  CrmPipelineAccessLevel,
  CrmPipelineAccessMode,
  CrmPipelineAccessPrincipalKind,
} from "../../../domain/models/crm-workflow.types";
import { useCrmPipelineAccessViewModel } from "../../viewmodels/useCrmPipelineAccessViewModel";

/** Props for `CrmPipelineAccessDialog`. */
export interface CrmPipelineAccessDialogProps {
  workflow: CrmWorkflowDefinition | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Pipeline Access Governance dialog allowing administrators to toggle Standard vs. Restricted
 * pipeline mode (Section 2B Mandatory Resource Gate) and manage explicit User/Team ACL entries.
 */
export function CrmPipelineAccessDialog({
  workflow,
  open,
  onOpenChange,
}: CrmPipelineAccessDialogProps) {
  const { t, language } = useI18n();
  const isAr = language === "ar";
  const vm = useCrmPipelineAccessViewModel(workflow, open);

  if (!workflow) return null;

  const isRestricted = vm.accessMode === "Restricted";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-xl border-nx-line bg-nx-surface text-nx-ink"
        dir={isAr ? "rtl" : "ltr"}
        data-testid="crm-pipeline-access-dialog"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-nx-ink">
            <Shield className="size-4 text-nx-accent shrink-0" />
            <span>{t("crmWorkflows.pipelinesPage.accessControl.dialogTitle")}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-nx-ink-2">
            {isAr ? workflow.nameAr : workflow.nameEn}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border border-nx-line bg-nx-raised p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <Label className="text-xs font-semibold text-nx-ink">
                  {t("crmWorkflows.pipelinesPage.accessControl.modeLabel")}
                </Label>
                <p className="text-[11px] text-nx-ink-2">
                  {t("crmWorkflows.pipelinesPage.accessControl.modeHint")}
                </p>
              </div>
              <Badge
                variant={isRestricted ? "warning" : "secondary"}
                className="text-[10px] gap-1"
                data-testid="pipeline-access-mode-badge"
              >
                {isRestricted ? <Lock className="size-3" /> : <Unlock className="size-3" />}
                {isRestricted
                  ? t("crmWorkflows.pipelinesPage.accessControl.modeRestricted")
                  : t("crmWorkflows.pipelinesPage.accessControl.modeStandard")}
              </Badge>
            </div>

            <Select
              value={vm.accessMode}
              onValueChange={(val) =>
                void vm.handleAccessModeChange(val as CrmPipelineAccessMode)
              }
              disabled={vm.isUpdatingMode}
            >
              <SelectTrigger
                data-testid="pipeline-access-mode-select"
                className="h-9 text-xs border-nx-line bg-nx-surface text-nx-ink"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Standard" className="text-xs">
                  {t("crmWorkflows.pipelinesPage.accessControl.modeStandardOption")}
                </SelectItem>
                <SelectItem value="Restricted" className="text-xs">
                  {t("crmWorkflows.pipelinesPage.accessControl.modeRestrictedOption")}
                </SelectItem>
              </SelectContent>
            </Select>

            {isRestricted && (
              <Alert className="py-2">
                <Lock className="size-3.5 text-nx-warning-strong" />
                <AlertDescription className="text-[11px] text-nx-ink">
                  {t("crmWorkflows.pipelinesPage.accessControl.restrictedWarning")}
                </AlertDescription>
              </Alert>
            )}

            {isRestricted && !vm.isLoadingEntries && vm.entries.length === 0 && (
              <Alert
                variant="destructive"
                className="py-2 border-destructive/40 bg-destructive/10"
                data-testid="pipeline-acl-empty-lockout-warning"
              >
                <AlertTriangle className="size-3.5" />
                <AlertDescription className="text-[11px]">
                  {t("crmWorkflows.pipelinesPage.accessControl.emptyRestrictedLockoutWarning")}
                </AlertDescription>
              </Alert>
            )}

            {vm.confirmRestrictedOpen && (
              <Alert
                variant="destructive"
                className="py-2.5 border-destructive/40 bg-destructive/10 space-y-2"
                data-testid="pipeline-acl-confirm-empty-restricted"
              >
                <AlertTriangle className="size-3.5" />
                <AlertDescription className="text-[11px] space-y-2">
                  <p className="font-semibold">
                    {t("crmWorkflows.pipelinesPage.accessControl.confirmEmptyRestrictedTitle")}
                  </p>
                  <p>{t("crmWorkflows.pipelinesPage.accessControl.confirmEmptyRestrictedMessage")}</p>
                  <div className="flex flex-wrap justify-end gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => vm.setConfirmRestrictedOpen(false)}
                      className="h-7 text-[11px]"
                    >
                      {t("crmWorkflows.pipelinesPage.cancelBtn")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={vm.isUpdatingMode}
                      onClick={() => void vm.confirmRestrictedWithEmptyAcl()}
                      data-testid="pipeline-acl-confirm-restricted-btn"
                      className="h-7 text-[11px]"
                    >
                      {t("crmWorkflows.pipelinesPage.accessControl.confirmEmptyRestrictedBtn")}
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            )}
          </div>

          <div className="rounded-lg border border-nx-line bg-nx-raised p-3.5 space-y-3">
            <div className="text-xs font-semibold text-nx-ink flex items-center gap-1.5">
              <UserPlus className="size-3.5 text-nx-accent" />
              <span>{t("crmWorkflows.pipelinesPage.accessControl.grantSectionTitle")}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-3 space-y-1">
                <Label className="text-[11px] text-nx-ink-2">
                  {t("crmWorkflows.pipelinesPage.accessControl.principalKindLabel")}
                </Label>
                <Select
                  value={vm.principalKind}
                  onValueChange={(val) =>
                    vm.setPrincipalKind(val as CrmPipelineAccessPrincipalKind)
                  }
                >
                  <SelectTrigger
                    data-testid="pipeline-acl-principal-kind"
                    className="h-9 text-xs border-nx-line bg-nx-surface text-nx-ink"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="User" className="text-xs">
                      {t("crmWorkflows.pipelinesPage.accessControl.kindUser")}
                    </SelectItem>
                    <SelectItem value="Team" className="text-xs">
                      {t("crmWorkflows.pipelinesPage.accessControl.kindTeam")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="sm:col-span-5 space-y-1">
                <Label className="text-[11px] text-nx-ink-2">
                  {t("crmWorkflows.pipelinesPage.accessControl.principalLabel")}
                </Label>
                <CrmEntitySearchSelect
                  data-testid="pipeline-acl-principal-select"
                  entityKind={vm.principalKind === "Team" ? "team" : "user"}
                  value={vm.principalId}
                  initialLabel={vm.principalLabel}
                  onChange={(val, item) =>
                    vm.setPrincipalSelection(val, item?.label ?? "")
                  }
                  allowClear
                />
              </div>

              <div className="sm:col-span-4 space-y-1">
                <Label className="text-[11px] text-nx-ink-2">
                  {t("crmWorkflows.pipelinesPage.accessControl.accessLevelLabel")}
                </Label>
                <Select
                  value={vm.accessLevel}
                  onValueChange={(val) =>
                    vm.setAccessLevel(val as CrmPipelineAccessLevel)
                  }
                >
                  <SelectTrigger
                    data-testid="pipeline-acl-level-select"
                    className="h-9 text-xs border-nx-line bg-nx-surface text-nx-ink"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Viewer" className="text-xs">
                      {t("crmWorkflows.pipelinesPage.accessControl.levelViewer")}
                    </SelectItem>
                    <SelectItem value="Participant" className="text-xs">
                      {t("crmWorkflows.pipelinesPage.accessControl.levelParticipant")}
                    </SelectItem>
                    <SelectItem value="Manager" className="text-xs">
                      {t("crmWorkflows.pipelinesPage.accessControl.levelManager")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                onClick={vm.handleGrant}
                disabled={!vm.principalId || vm.isGranting}
                data-testid="pipeline-acl-grant-btn"
                className="h-8 text-xs gap-1.5"
              >
                <UserPlus className="size-3.5" />
                <span>{t("crmWorkflows.pipelinesPage.accessControl.grantBtn")}</span>
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-nx-ink flex items-center gap-1.5">
                <Users className="size-3.5 text-nx-ink-2" />
                {t("crmWorkflows.pipelinesPage.accessControl.activeGrantsTitle")}
              </span>
              <Badge variant="outline" className="text-[10px] tabular-nums">
                {vm.entries.length}
              </Badge>
            </div>

            {vm.isAccessLoadError ? (
              <Alert
                variant="destructive"
                className="py-2.5 border-destructive/40 bg-destructive/10"
                data-testid="pipeline-acl-load-error"
              >
                <AlertTriangle className="size-3.5" />
                <AlertDescription className="text-xs flex items-center justify-between gap-2">
                  <span>{t("crmWorkflows.pipelinesPage.accessControl.loadFailedError")}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void vm.refetchAccess()}
                    className="h-7 text-[11px]"
                  >
                    <RotateCcw className="size-3 me-1" />
                    {t("crmWorkflows.pipelinesPage.accessControl.retryBtn")}
                  </Button>
                </AlertDescription>
              </Alert>
            ) : vm.isLoadingEntries ? (
              <p className="text-xs text-nx-ink-2 py-3 text-center">
                {t("crmWorkflows.pipelinesPage.accessControl.loadingGrants")}
              </p>
            ) : vm.entries.length === 0 ? (
              <p className="text-xs text-nx-ink-3 py-4 text-center rounded-md border border-dashed border-nx-line">
                {t("crmWorkflows.pipelinesPage.accessControl.noGrantsMessage")}
              </p>
            ) : (
              <div className="divide-y divide-nx-line rounded-md border border-nx-line bg-nx-surface max-h-56 overflow-y-auto">
                {vm.entries.map((entry) => {
                  const displayName = vm.resolveEntryLabel(entry);
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      data-testid={`pipeline-acl-entry-${entry.id}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge variant="outline" className="text-[10px] shrink-0">
                          {entry.principalKind === "Team"
                            ? t("crmWorkflows.pipelinesPage.accessControl.kindTeam")
                            : t("crmWorkflows.pipelinesPage.accessControl.kindUser")}
                        </Badge>
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-nx-ink truncate">
                            {displayName}
                          </div>
                          {entry.principalSubtitle && (
                            <div className="text-[10px] text-nx-ink-2 truncate">
                              {entry.principalSubtitle}
                            </div>
                          )}
                        </div>
                      </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge
                        variant={entry.accessLevel === "Manager" ? "info" : "secondary"}
                        className="text-[10px]"
                      >
                        {entry.accessLevel === "Manager"
                          ? t("crmWorkflows.pipelinesPage.accessControl.levelManager")
                          : entry.accessLevel === "Participant"
                            ? t("crmWorkflows.pipelinesPage.accessControl.levelParticipant")
                            : t("crmWorkflows.pipelinesPage.accessControl.levelViewer")}
                      </Badge>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive"
                        disabled={vm.isRevoking}
                        onClick={() => vm.handleRevoke(entry.id)}
                        data-testid={`pipeline-acl-revoke-${entry.id}`}
                        aria-label={t("crmWorkflows.pipelinesPage.accessControl.revokeAriaLabel")}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
