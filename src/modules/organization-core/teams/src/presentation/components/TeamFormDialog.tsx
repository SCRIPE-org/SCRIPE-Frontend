"use client";

import { useState } from "react";
import { AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import type {
  CreateTeamPayload,
  TeamDetail,
  UpdateTeamPayload,
} from "../../domain/entities/Team";
import type { Department } from "../../../../departments";

export interface TeamFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  team: TeamDetail | null;
  departments: Department[];
  isLoadingDetail?: boolean;
  isSubmitting: boolean;
  serverError: string | null;
  onClearError: () => void;
  onSubmit: (payload: CreateTeamPayload | UpdateTeamPayload) => Promise<unknown>;
}

function TeamFormBody({
  team,
  departments,
  isLoadingDetail,
  isSubmitting,
  serverError,
  onClearError,
  onCancel,
  onSubmit,
}: Omit<TeamFormDialogProps, "open" | "onOpenChange"> & { onCancel: () => void }) {
  const { t, language } = useI18n();
  const isEdit = Boolean(team);

  const [name, setName] = useState(() => team?.name ?? "");
  const [departmentId, setDepartmentId] = useState(() => team?.departmentId ?? "");
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    onClearError();

    const trimmed = name.trim();
    if (!trimmed) {
      setValidationError(t("teams.validation.nameRequired"));
      return;
    }
    if (trimmed.length > 200) {
      setValidationError(t("teams.validation.nameMaxLength"));
      return;
    }
    if (!departmentId) {
      setValidationError(t("teams.validation.departmentRequired"));
      return;
    }

    await onSubmit({
      name: trimmed,
      departmentId,
    });
  };

  const displayError = validationError || serverError;

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      {displayError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-nx-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{displayError}</span>
        </div>
      )}

      {isLoadingDetail ? (
        <div className="space-y-3 py-2">
          <div className="h-9 animate-pulse rounded-nx-sm bg-nx-raised" />
          <div className="h-9 animate-pulse rounded-nx-sm bg-nx-raised" />
        </div>
      ) : (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="team-name-input">{t("teams.fields.name")}</Label>
            <Input
              id="team-name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("teams.placeholders.name")}
              disabled={isSubmitting}
              maxLength={200}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("teams.fields.department")}</Label>
            <Select
              value={departmentId}
              onValueChange={setDepartmentId}
              disabled={isSubmitting}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("teams.placeholders.selectDepartment")} />
              </SelectTrigger>
              <SelectContent>
                {departments.map((dept) => (
                  <SelectItem key={dept.id} value={dept.id}>
                    {dept.displayName(language)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={isSubmitting || isLoadingDetail}>
          {isSubmitting ? t("common.saving") : isEdit ? t("common.save") : t("common.create")}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function TeamFormDialog({
  open,
  onOpenChange,
  team,
  departments,
  isLoadingDetail,
  isSubmitting,
  serverError,
  onClearError,
  onSubmit,
}: TeamFormDialogProps) {
  const { t, direction } = useI18n();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir={direction} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{team ? t("teams.editTitle") : t("teams.createTitle")}</DialogTitle>
          <DialogDescription>{t("teams.description")}</DialogDescription>
        </DialogHeader>
        {open && (
          <TeamFormBody
            key={team?.id ?? "new"}
            team={team}
            departments={departments}
            isLoadingDetail={isLoadingDetail}
            isSubmitting={isSubmitting}
            serverError={serverError}
            onClearError={onClearError}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
