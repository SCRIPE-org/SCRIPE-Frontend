"use client";

import { useState } from "react";
import { AlertCircle, Crown, Trash2, UserPlus, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Switch } from "@core/ui/switch";
import { useI18n } from "@core/providers/i18n-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { usePermission } from "@core/hooks/use-permission";
import { ORGANIZATION_CORE_PERMISSIONS } from "@modules/organization-core/permission-constants";
import type { Team } from "../../domain/entities/Team";
import { useTeamMembersViewModel } from "../viewmodels/useTeamMembersViewModel";

export interface TeamMembersDialogProps {
  team: Team | null;
  onClose: () => void;
}

export function TeamMembersDialog({ team, onClose }: TeamMembersDialogProps) {
  const { t, direction } = useI18n();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const canUpdate = usePermission(ORGANIZATION_CORE_PERMISSIONS.TEAM_UPDATE);
  const vm = useTeamMembersViewModel(team?.id ?? null);

  const [selectedAdminId, setSelectedAdminId] = useState("");
  const [isLead, setIsLead] = useState(false);
  const [validFromDate, setValidFromDate] = useState("");
  const [validToDate, setValidToDate] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    vm.clearMutationError();

    if (!selectedAdminId) {
      setValidationError(t("teams.validation.adminRequired"));
      return;
    }

    const validFromUtc = validFromDate
      ? new Date(`${validFromDate}T00:00:00Z`).toISOString()
      : null;
    const validToUtc = validToDate ? new Date(`${validToDate}T23:59:59Z`).toISOString() : null;

    if (validFromUtc && validToUtc && new Date(validToUtc) <= new Date(validFromUtc)) {
      setValidationError(t("teams.validation.invalidDateWindow"));
      return;
    }

    try {
      await vm.upsertMember({
        userId: selectedAdminId,
        isLead,
        validFromUtc,
        validToUtc,
      });
      toastSuccess(t("teams.memberSavedSuccess"));
      setSelectedAdminId("");
      setIsLead(false);
      setValidFromDate("");
      setValidToDate("");
    } catch {
      toastError(t("teams.memberActionFailed"));
    }
  };

  const handleRevoke = async (userId: string) => {
    try {
      await vm.revokeMember(userId);
      toastSuccess(t("teams.memberRevokedSuccess"));
    } catch {
      toastError(t("teams.memberActionFailed"));
    }
  };

  const errorBanner = validationError || vm.mutationError || vm.membersError;

  return (
    <Dialog open={Boolean(team)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent dir={direction} className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-nx-accent" aria-hidden="true" />
            {t("teams.membersTitle")}
            {team ? <span className="text-nx-ink-2">— {team.name}</span> : null}
          </DialogTitle>
          <DialogDescription>{t("teams.membersSubtitle")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {errorBanner && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-nx-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorBanner}</span>
            </div>
          )}

          {canUpdate && (
            <form
              onSubmit={(e) => void handleAssignSubmit(e)}
              className="space-y-3 rounded-nx-md border border-nx-line bg-nx-surface p-3.5"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-nx-ink">
                <UserPlus className="h-4 w-4 text-nx-accent" aria-hidden="true" />
                <span>{t("teams.addMemberTitle")}</span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1 sm:col-span-3">
                  <Label>{t("teams.fields.admin")}</Label>
                  <Select
                    value={selectedAdminId}
                    onValueChange={setSelectedAdminId}
                    disabled={vm.isSavingMember || vm.isLoadingAdmins}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("teams.placeholders.selectAdmin")} />
                    </SelectTrigger>
                    <SelectContent>
                      {vm.adminOptions.map((admin) => (
                        <SelectItem key={admin.id} value={admin.id}>
                          {admin.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="member-valid-from">{t("teams.fields.validFrom")}</Label>
                  <Input
                    id="member-valid-from"
                    type="date"
                    value={validFromDate}
                    onChange={(e) => setValidFromDate(e.target.value)}
                    disabled={vm.isSavingMember}
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="member-valid-to">{t("teams.fields.validTo")}</Label>
                  <Input
                    id="member-valid-to"
                    type="date"
                    value={validToDate}
                    onChange={(e) => setValidToDate(e.target.value)}
                    disabled={vm.isSavingMember}
                  />
                </div>

                <div className="flex items-end pb-1">
                  <div className="flex items-center gap-2">
                    <Switch
                      id="member-is-lead"
                      checked={isLead}
                      onCheckedChange={setIsLead}
                      disabled={vm.isSavingMember}
                    />
                    <Label htmlFor="member-is-lead" className="text-xs">
                      {t("teams.fields.isLead")}
                    </Label>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-nx-ink-3">{t("teams.hints.isLead")}</p>

              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={vm.isSavingMember}>
                  {vm.isSavingMember ? t("common.saving") : t("teams.assignMemberBtn")}
                </Button>
              </div>
            </form>
          )}

          <div className="max-h-72 space-y-2 overflow-y-auto">
            {vm.isLoadingMembers ? (
              <div className="space-y-2">
                <div className="h-12 animate-pulse rounded-nx-sm bg-nx-raised" />
                <div className="h-12 animate-pulse rounded-nx-sm bg-nx-raised" />
              </div>
            ) : vm.members.length === 0 ? (
              <p className="rounded-nx-md border border-dashed border-nx-line p-6 text-center text-sm text-nx-ink-3">
                {t("teams.membersEmpty")}
              </p>
            ) : (
              vm.members.map((member) => {
                const resolvedAdmin = vm.adminLookup.get(member.userId);
                return (
                  <div
                    key={member.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-nx-md border border-nx-line bg-nx-ground px-3 py-2.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium text-nx-ink">
                          {resolvedAdmin ? resolvedAdmin.label : t("teams.adminUnavailable")}
                        </span>
                        {member.isLead ? (
                          <Badge variant="default" className="gap-1 text-[10px]">
                            <Crown className="h-3 w-3" aria-hidden="true" />
                            {t("teams.leadBadge")}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px]">
                            {t("teams.memberBadge")}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-nx-ink-3">
                        {t("teams.fields.validFrom")}: {member.validFromUtc.slice(0, 10)}
                        {member.validToUtc
                          ? ` · ${t("teams.fields.validTo")}: ${member.validToUtc.slice(0, 10)}`
                          : ""}
                      </p>
                    </div>

                    {canUpdate && member.isActive && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={vm.isRevokingMember}
                        onClick={() => void handleRevoke(member.userId)}
                        className="gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {t("teams.revokeMemberBtn")}
                      </Button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("common.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
