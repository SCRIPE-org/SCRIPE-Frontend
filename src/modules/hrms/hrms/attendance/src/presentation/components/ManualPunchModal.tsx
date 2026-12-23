"use client";

import React, { useState, useEffect } from "react";
import { AlertCircle, Clock } from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { useI18n } from "@core/providers/i18n-provider";
import { StaffMemberSearchPicker } from "../../../../shared/components/StaffMemberSearchPicker";
import { resolveDefaultAttendanceTimezone } from "../../../../shared/utils/attendanceTimezone";
import type { AttendanceRecord } from "../../domain/entities/AttendanceRecord";
import type {
  CreateManualPunchDto,
  UpdateAttendancePunchDto,
} from "../../domain/interfaces/IAttendanceRepository";

function formatTimeValue(isoString: string): string {
  try {
    const d = new Date(isoString);
    return d.toISOString().substring(11, 16);
  } catch {
    return "";
  }
}

interface ManualPunchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: AttendanceRecord | null;
  onSave: (data: CreateManualPunchDto | UpdateAttendancePunchDto) => Promise<void>;
  isSaving: boolean;
  error?: string | null;
}

export function ManualPunchModal({
  open,
  onOpenChange,
  editingItem,
  onSave,
  isSaving,
  error,
}: ManualPunchModalProps) {
  const { t, language } = useI18n();
  const isEditing = Boolean(editingItem);

  const [staffMemberId, setStaffMemberId] = useState("");
  const [date, setDate] = useState("");
  const [checkInTime, setCheckInTime] = useState("");
  const [checkOutTime, setCheckOutTime] = useState("");
  const [timezone, setTimezone] = useState(() => resolveDefaultAttendanceTimezone(language));
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (editingItem) {
      setStaffMemberId(editingItem.staffMemberId);
      setDate(editingItem.date);
      setCheckInTime(editingItem.checkInTime ? formatTimeValue(editingItem.checkInTime) : "");
      setCheckOutTime(editingItem.checkOutTime ? formatTimeValue(editingItem.checkOutTime) : "");
      setTimezone(editingItem.timezone || resolveDefaultAttendanceTimezone(language));
      setNotes(editingItem.notes || "");
    } else {
      const today = new Date().toISOString().split("T")[0];
      setStaffMemberId("");
      setDate(today);
      setCheckInTime("09:00");
      setCheckOutTime("17:00");
      setTimezone(resolveDefaultAttendanceTimezone(language));
      setNotes("");
    }
    setFormError(null);
  }, [editingItem, open, language]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isEditing && !staffMemberId.trim()) {
      setFormError(t("attendance.punchModal.staffRequired"));
      return;
    }
    if (!date.trim()) {
      setFormError(t("attendance.punchModal.dateRequired"));
      return;
    }

    // Convert HH:mm to ISO timestamp for the selected date
    const inIso = checkInTime ? `${date}T${checkInTime}:00Z` : null;
    const outIso = checkOutTime ? `${date}T${checkOutTime}:00Z` : null;

    if (inIso && outIso && checkOutTime < checkInTime) {
      setFormError(t("attendance.punchModal.orderError"));
      return;
    }

    try {
      if (isEditing) {
        await onSave({
          checkInTime: inIso,
          checkOutTime: outIso,
          notes: notes.trim() || null,
        });
      } else {
        await onSave({
          staffMemberId: staffMemberId.trim(),
          date,
          checkInTime: inIso,
          checkOutTime: outIso,
          timezone,
          notes: notes.trim() || null,
        });
      }
    } catch {
      // Error handled by parent viewModel
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto overflow-x-hidden border-nx-line bg-nx-surface text-nx-ink">
        <DialogHeader className="min-w-0">
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-nx-ink">
            <Clock className="h-5 w-5 text-primary" />
            {isEditing
              ? t("attendance.punchModal.editTitle")
              : t("attendance.punchModal.createTitle")}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2 min-w-0">
          {(formError || error) && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError || error}</span>
            </div>
          )}

          {!isEditing ? (
            <div className="space-y-1.5 min-w-0">
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("attendance.punchModal.staffIdLabel")}
              </Label>
              <StaffMemberSearchPicker
                activeOnly
                value={staffMemberId}
                onChange={setStaffMemberId}
                aria-label={t("attendance.punchModal.staffIdLabel")}
                className="w-full min-w-0"
              />
            </div>
          ) : (
            <div className="rounded-lg border border-nx-line bg-nx-raised p-3 text-xs text-nx-ink-2">
              <p>
                <span className="font-semibold text-nx-ink">{t("attendance.employee")}:</span>{" "}
                {editingItem?.staffMemberName} ({editingItem?.employeeCode})
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("attendance.punchModal.dateLabel")}
              </Label>
              <div className="relative">
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  disabled={isEditing}
                  className="border-nx-line bg-nx-ground text-nx-ink"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("attendance.punchModal.timezoneLabel")}
              </Label>
              <Input
                dir="ltr"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder="UTC"
                className="border-nx-line bg-nx-ground text-nx-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("attendance.punchModal.checkInLabel")}
              </Label>
              <Input
                type="time"
                value={checkInTime}
                onChange={(e) => setCheckInTime(e.target.value)}
                className="border-nx-line bg-nx-ground text-nx-ink"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("attendance.punchModal.checkOutLabel")}
              </Label>
              <Input
                type="time"
                value={checkOutTime}
                onChange={(e) => setCheckOutTime(e.target.value)}
                className="border-nx-line bg-nx-ground text-nx-ink"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("attendance.punchModal.notesLabel")}
            </Label>
            <Textarea
              dir="auto"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("attendance.punchModal.notesPlaceholder")}
              rows={2}
              className="border-nx-line bg-nx-ground text-nx-ink resize-none"
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
              className="border-nx-line bg-transparent text-nx-ink hover:bg-nx-raised"
            >
              {t("attendance.cancel")}
            </Button>
            <Button type="submit" disabled={isSaving} className="font-medium">
              {isSaving
                ? t("attendance.punchModal.saving")
                : isEditing
                  ? t("attendance.punchModal.updateBtn")
                  : t("attendance.punchModal.createBtn")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
