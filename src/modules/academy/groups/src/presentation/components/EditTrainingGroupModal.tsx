"use client";

import React, { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import {
  WeeklySchedulePicker,
  type WeeklyScheduleValue,
} from "@core/ui/forms/weekly-schedule-picker";
import type {
  TrainingGroup,
  TrainingGroupStatus,
  UpdateTrainingGroupPayload,
} from "../../domain/entities/TrainingGroup";

export interface EditTrainingGroupModalProps {
  group: TrainingGroup;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (groupId: string, payload: UpdateTrainingGroupPayload) => Promise<void>;
  onSuccess?: () => void;
}

export function EditTrainingGroupModal({
  group,
  isOpen,
  onClose,
  onSubmit,
  onSuccess,
}: EditTrainingGroupModalProps) {
  const { t, direction } = useI18n();
  useModuleLocales(() => import("../../../locales"), "academyGroups");

  const [nameEn, setNameEn] = useState(group.nameEn);
  const [nameAr, setNameAr] = useState(group.nameAr);
  const [code, setCode] = useState(group.code || "");
  const [minCapacity, setMinCapacity] = useState(group.minCapacity);
  const [maxCapacity, setMaxCapacity] = useState(group.maxCapacity);
  const [status, setStatus] = useState<TrainingGroupStatus>(
    (group.status as TrainingGroupStatus) || "Active",
  );

  const [scheduleVal, setScheduleVal] = useState<WeeklyScheduleValue>({
    daysOfWeek: group.scheduleDaysOfWeek ? [...group.scheduleDaysOfWeek] : [],
    startTime: group.scheduleStartTime || "",
    endTime: group.scheduleEndTime || "",
    timeZoneId: group.scheduleTimeZoneId || "UTC",
    descriptionEn: group.scheduleDescriptionEn || "",
    descriptionAr: group.scheduleDescriptionAr || "",
    isValid: true,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!scheduleVal.isValid) {
      setError(t("academyGroups.invalidScheduleTimes"));
      return;
    }

    if (maxCapacity < group.activeMemberCount) {
      setError(t("academyGroups.capacityBelowMembers", { count: group.activeMemberCount }));
      return;
    }

    setLoading(true);
    const payload: UpdateTrainingGroupPayload = {
      nameEn: nameEn.trim(),
      nameAr: nameAr.trim(),
      code: code.trim() || null,
      minCapacity: Number(minCapacity),
      maxCapacity: Number(maxCapacity),
      status,
      expectedVersion: group.rowVersion ?? null,
      scheduleDaysOfWeek: scheduleVal.daysOfWeek.length > 0 ? scheduleVal.daysOfWeek : null,
      scheduleStartTime: scheduleVal.startTime || null,
      scheduleEndTime: scheduleVal.endTime || null,
      scheduleTimeZoneId: scheduleVal.timeZoneId || "UTC",
      scheduleDescriptionEn: scheduleVal.descriptionEn || null,
      scheduleDescriptionAr: scheduleVal.descriptionAr || null,
    };

    try {
      await onSubmit(group.id, payload);
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("academyGroups.updateError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !loading) onClose(); }}>
      <DialogContent dir={direction} className="max-w-xl max-h-[90vh] overflow-y-auto bg-nx-surface border-nx-line">
        <DialogHeader>
          <DialogTitle>{t("academyGroups.modalEditTitle")}</DialogTitle>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>{t("academyGroups.errorTitle")}</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-group-name-en">{t("academyGroups.groupNameEn")}</Label>
              <Input
                id="edit-group-name-en"
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-group-name-ar">{t("academyGroups.groupNameAr")}</Label>
              <Input
                id="edit-group-name-ar"
                required
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-group-code">{t("academyGroups.code")}</Label>
              <Input
                id="edit-group-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-group-status">{t("academyGroups.status")}</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as TrainingGroupStatus)}>
                <SelectTrigger id="edit-group-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">{t("academyGroups.statusActive")}</SelectItem>
                  <SelectItem value="Draft">{t("academyGroups.statusDraft")}</SelectItem>
                  <SelectItem value="Archived">{t("academyGroups.statusArchived")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-group-min-cap">{t("academyGroups.minCapacity")}</Label>
              <Input
                id="edit-group-min-cap"
                type="number"
                min={1}
                value={minCapacity}
                onChange={(e) => setMinCapacity(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-group-max-cap">{t("academyGroups.maxCapacity")}</Label>
              <Input
                id="edit-group-max-cap"
                type="number"
                min={1}
                required
                value={maxCapacity}
                onChange={(e) => setMaxCapacity(Number(e.target.value))}
              />
            </div>
          </div>

          <WeeklySchedulePicker
            initialDaysOfWeek={group.scheduleDaysOfWeek}
            initialStartTime={group.scheduleStartTime}
            initialEndTime={group.scheduleEndTime}
            initialTimeZoneId={group.scheduleTimeZoneId}
            initialDescriptionEn={group.scheduleDescriptionEn}
            initialDescriptionAr={group.scheduleDescriptionAr}
            onChange={setScheduleVal}
          />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              {t("academyGroups.cancel")}
            </Button>
            <Button type="submit" loading={loading} disabled={loading || !scheduleVal.isValid}>
              {t("academyGroups.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
