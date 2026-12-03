"use client";

import React, { useState } from "react";
import { CalendarDays, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Checkbox } from "@core/ui/checkbox";
import { Textarea } from "@core/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@core/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@core/ui/tabs";
import { useI18n } from "@core/providers/i18n-provider";
import type {
  CreateScheduleAssignmentDto,
  BulkAssignScheduleDto,
  CreateShiftAssignmentDto,
  BulkAssignShiftDto,
} from "../../domain/interfaces/IAttendanceRepository";

interface ScheduleAssignmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  onCreateScheduleAssignment: (dto: CreateScheduleAssignmentDto) => Promise<{ id: string }>;
  onBulkAssignSchedule: (dto: BulkAssignScheduleDto) => Promise<{ assignedCount: number }>;
  onCreateShiftAssignment: (dto: CreateShiftAssignmentDto) => Promise<{ id: string }>;
  onBulkAssignShift: (dto: BulkAssignShiftDto) => Promise<{ assignedCount: number }>;
}

export function ScheduleAssignmentModal({
  open,
  onOpenChange,
  onSuccess,
  onCreateScheduleAssignment,
  onBulkAssignSchedule,
  onCreateShiftAssignment,
  onBulkAssignShift,
}: ScheduleAssignmentModalProps) {
  const { t } = useI18n();

  const [activeTab, setActiveTab] = useState<"schedule" | "shift">("schedule");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Schedule Assignment Fields
  const [scheduleStaffIds, setScheduleStaffIds] = useState("");
  const [workScheduleId, setWorkScheduleId] = useState("");
  const [scheduleStartDate, setScheduleStartDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [scheduleEndDate, setScheduleEndDate] = useState("");
  const [isPrimarySchedule, setIsPrimarySchedule] = useState(true);
  const [scheduleNotes, setScheduleNotes] = useState("");

  // Shift Assignment Fields
  const [shiftStaffIds, setShiftStaffIds] = useState("");
  const [shiftTemplateId, setShiftTemplateId] = useState("");
  const [shiftStartDate, setShiftStartDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [shiftEndDate, setShiftEndDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [shiftNotes, setShiftNotes] = useState("");

  const handleAssignSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const ids = scheduleStaffIds
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (ids.length === 0) {
      setError(t("attendance.assignmentModal.staffRequired"));
      return;
    }
    if (!workScheduleId.trim()) {
      setError(t("attendance.assignmentModal.scheduleRequired"));
      return;
    }
    if (!scheduleStartDate) {
      setError(t("attendance.assignmentModal.startRequired"));
      return;
    }

    setIsSubmitting(true);
    try {
      if (ids.length === 1) {
        await onCreateScheduleAssignment({
          staffMemberId: ids[0],
          workScheduleId: workScheduleId.trim(),
          effectiveStartDate: scheduleStartDate,
          effectiveEndDate: scheduleEndDate.trim() || null,
          isPrimary: isPrimarySchedule,
          notes: scheduleNotes.trim() || null,
        });
      } else {
        await onBulkAssignSchedule({
          staffMemberIds: ids,
          workScheduleId: workScheduleId.trim(),
          effectiveStartDate: scheduleStartDate,
          effectiveEndDate: scheduleEndDate.trim() || null,
          isPrimary: isPrimarySchedule,
          notes: scheduleNotes.trim() || null,
        });
      }

      setSuccessMessage(t("attendance.assignmentModal.scheduleSuccess"));
      onSuccess?.();
      setTimeout(() => {
        onOpenChange(false);
      }, 1200);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to assign work schedule";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAssignShift = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const ids = shiftStaffIds
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (ids.length === 0) {
      setError(t("attendance.assignmentModal.staffRequired"));
      return;
    }
    if (!shiftTemplateId.trim()) {
      setError(t("attendance.assignmentModal.shiftRequired"));
      return;
    }
    if (!shiftStartDate) {
      setError(t("attendance.assignmentModal.startRequired"));
      return;
    }

    setIsSubmitting(true);
    try {
      if (ids.length === 1 && shiftStartDate === shiftEndDate) {
        await onCreateShiftAssignment({
          staffMemberId: ids[0],
          shiftTemplateId: shiftTemplateId.trim(),
          date: shiftStartDate,
          notes: shiftNotes.trim() || null,
        });
      } else {
        await onBulkAssignShift({
          staffMemberIds: ids,
          shiftTemplateId: shiftTemplateId.trim(),
          startDate: shiftStartDate,
          endDate: shiftEndDate || shiftStartDate,
          notes: shiftNotes.trim() || null,
        });
      }

      setSuccessMessage(t("attendance.assignmentModal.shiftSuccess"));
      onSuccess?.();
      setTimeout(() => {
        onOpenChange(false);
      }, 1200);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to assign shift";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg border-nx-line bg-nx-surface text-nx-ink">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-nx-ink">
            <CalendarDays className="h-5 w-5 text-primary" />
            {t("attendance.assignmentModal.title")}
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "schedule" | "shift")}>
          <TabsList className="grid w-full grid-cols-2 border border-nx-line bg-nx-ground">
            <TabsTrigger value="schedule" className="text-xs data-[state=active]:bg-nx-surface">
              {t("attendance.assignmentModal.scheduleTab")}
            </TabsTrigger>
            <TabsTrigger value="shift" className="text-xs data-[state=active]:bg-nx-surface">
              {t("attendance.assignmentModal.shiftTab")}
            </TabsTrigger>
          </TabsList>

          {error && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-success/20 bg-success/10 p-3 text-sm text-success">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <TabsContent value="schedule" className="space-y-4 pt-3">
            <form onSubmit={handleAssignSchedule} className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("attendance.assignmentModal.staffIdsLabel")}
                </Label>
                <Textarea
                  dir="ltr"
                  value={scheduleStaffIds}
                  onChange={(e) => setScheduleStaffIds(e.target.value)}
                  placeholder="UUID..."
                  rows={2}
                  className="font-mono text-xs border-nx-line bg-nx-ground text-nx-ink resize-none text-start"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("attendance.assignmentModal.scheduleIdLabel")}
                </Label>
                <Input
                  dir="ltr"
                  value={workScheduleId}
                  onChange={(e) => setWorkScheduleId(e.target.value)}
                  placeholder="e.g. 00000000-0000-0000-0000-000000000000"
                  className="font-mono text-xs border-nx-line bg-nx-ground text-nx-ink text-start"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-nx-ink-2">
                    {t("attendance.assignmentModal.effectiveStart")}
                  </Label>
                  <Input
                    type="date"
                    value={scheduleStartDate}
                    onChange={(e) => setScheduleStartDate(e.target.value)}
                    className="border-nx-line bg-nx-ground text-nx-ink"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-nx-ink-2">
                    {t("attendance.assignmentModal.effectiveEndOptional")}
                  </Label>
                  <Input
                    type="date"
                    value={scheduleEndDate}
                    onChange={(e) => setScheduleEndDate(e.target.value)}
                    className="border-nx-line bg-nx-ground text-nx-ink"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <Checkbox
                  id="primary-schedule-cb"
                  checked={isPrimarySchedule}
                  onCheckedChange={(checked) => setIsPrimarySchedule(Boolean(checked))}
                />
                <Label
                  htmlFor="primary-schedule-cb"
                  className="text-xs text-nx-ink-2 cursor-pointer"
                >
                  {t("attendance.assignmentModal.setPrimary")}
                </Label>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("attendance.assignmentModal.notes")}
                </Label>
                <Input
                  dir="auto"
                  value={scheduleNotes}
                  onChange={(e) => setScheduleNotes(e.target.value)}
                  placeholder={t("attendance.assignmentModal.notesPlaceholder")}
                  className="border-nx-line bg-nx-ground text-nx-ink"
                />
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="border-nx-line bg-transparent text-nx-ink hover:bg-nx-raised"
                >
                  {t("attendance.cancel")}
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-primary text-nx-on-fill font-medium hover:opacity-90"
                >
                  {isSubmitting ? t("attendance.assignmentModal.assigning") : t("attendance.assignmentModal.assignScheduleBtn")}
                </Button>
              </DialogFooter>
            </form>
          </TabsContent>

          <TabsContent value="shift" className="space-y-4 pt-3">
            <form onSubmit={handleAssignShift} className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("attendance.assignmentModal.staffIdsLabel")}
                </Label>
                <Textarea
                  dir="ltr"
                  value={shiftStaffIds}
                  onChange={(e) => setShiftStaffIds(e.target.value)}
                  placeholder="UUID..."
                  rows={2}
                  className="font-mono text-xs border-nx-line bg-nx-ground text-nx-ink resize-none text-start"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("attendance.assignmentModal.shiftTemplateIdLabel")}
                </Label>
                <Input
                  dir="ltr"
                  value={shiftTemplateId}
                  onChange={(e) => setShiftTemplateId(e.target.value)}
                  placeholder="e.g. 00000000-0000-0000-0000-000000000000"
                  className="font-mono text-xs border-nx-line bg-nx-ground text-nx-ink text-start"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-nx-ink-2">
                    {t("attendance.assignmentModal.startDate")}
                  </Label>
                  <Input
                    type="date"
                    value={shiftStartDate}
                    onChange={(e) => setShiftStartDate(e.target.value)}
                    className="border-nx-line bg-nx-ground text-nx-ink"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-nx-ink-2">
                    {t("attendance.assignmentModal.endDate")}
                  </Label>
                  <Input
                    type="date"
                    value={shiftEndDate}
                    onChange={(e) => setShiftEndDate(e.target.value)}
                    className="border-nx-line bg-nx-ground text-nx-ink"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("attendance.assignmentModal.notes")}
                </Label>
                <Input
                  dir="auto"
                  value={shiftNotes}
                  onChange={(e) => setShiftNotes(e.target.value)}
                  placeholder={t("attendance.assignmentModal.notesPlaceholder")}
                  className="border-nx-line bg-nx-ground text-nx-ink"
                />
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="border-nx-line bg-transparent text-nx-ink hover:bg-nx-raised"
                >
                  {t("attendance.cancel")}
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-primary text-nx-on-fill font-medium hover:opacity-90"
                >
                  {isSubmitting ? t("attendance.assignmentModal.assigning") : t("attendance.assignmentModal.assignShiftBtn")}
                </Button>
              </DialogFooter>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
