"use client";

import React, { useState } from "react";
import { AlertTriangle, AlertCircle, UserX } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { DatePicker } from "@core/ui/date-picker";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { Badge } from "@core/ui/badge";
import { useI18n } from "@core/providers/i18n-provider";
import { StaffMemberSearchPicker } from "../../../../shared/components/StaffMemberSearchPicker";
import {
  getHrmsDateLocale,
  toLocalDateInputValue,
} from "../../../../shared/utils/hrmsDateFormat";
import type { ConfirmAbsenceRequest } from "../../domain/entities/AttendanceRecord";

interface ConfirmAbsenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (request: ConfirmAbsenceRequest) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
  defaultStaffMemberId?: string;
  defaultDate?: string;
  staffName?: string;
}

export function ConfirmAbsenceModal({
  isOpen,
  onClose,
  onConfirm,
  isSubmitting,
  error,
  defaultStaffMemberId,
  defaultDate,
  staffName,
}: ConfirmAbsenceModalProps) {
  const { t, language } = useI18n();
  const [staffMemberId, setStaffMemberId] = useState("");
  const [date, setDate] = useState(() => toLocalDateInputValue());
  const [reason, setReason] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    setStaffMemberId(defaultStaffMemberId ?? "");
    setDate(defaultDate ?? toLocalDateInputValue());
    setReason("");
    setLocalError(null);
  }, [defaultStaffMemberId, defaultDate, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!staffMemberId.trim()) {
      setLocalError(t("attendance.absenceModal.staffRequired"));
      return;
    }

    if (!date) {
      setLocalError(t("attendance.absenceModal.dateRequired"));
      return;
    }

    if (!reason.trim()) {
      setLocalError(t("attendance.absenceModal.reasonRequired"));
      return;
    }

    try {
      await onConfirm({
        staffMemberId: staffMemberId.trim(),
        date,
        reason: reason.trim(),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Confirmation failed";
      setLocalError(msg);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md bg-nx-surface text-nx-ink border-nx-line">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle className="text-lg font-bold text-nx-ink">
              {t("attendance.absenceModal.title")}
            </DialogTitle>
            <Badge className="border-destructive/20 bg-destructive/10 text-destructive">
              {t("attendance.absenceModal.badge")}
            </Badge>
          </div>
          <p className="text-xs text-nx-ink-2">
            {staffName ? (
              <span>
                {t("attendance.absenceModal.targetEmployee")}{" "}
                <span className="font-semibold text-nx-ink">{staffName}</span>
              </span>
            ) : (
              t("attendance.absenceModal.defaultSubtitle")
            )}
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {(error || localError) && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error || localError}</span>
            </div>
          )}

          <div className="flex items-start gap-2 p-3 rounded-lg border border-warning/20 bg-warning/10 text-xs text-warning">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{t("attendance.absenceModal.warning")}</span>
          </div>

          {!defaultStaffMemberId && (
            <div className="space-y-1.5 min-w-0">
              <Label className="text-xs text-nx-ink-2">
                {t("attendance.absenceModal.staffIdLabel")}
              </Label>
              <StaffMemberSearchPicker
                activeOnly
                value={staffMemberId}
                onChange={setStaffMemberId}
                aria-label={t("attendance.absenceModal.staffIdLabel")}
                className="w-full min-w-0"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs text-nx-ink-2">
              {t("attendance.absenceModal.workdayDateLabel")}
            </Label>
            <DatePicker
              value={date}
              onChange={setDate}
              required
              locale={getHrmsDateLocale(language)}
              aria-label={t("attendance.absenceModal.workdayDateLabel")}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-nx-ink">
              {t("attendance.absenceModal.reasonLabel")} <span className="text-destructive">*</span>
            </Label>
            <Textarea
              dir="auto"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t("attendance.absenceModal.reasonPlaceholder")}
              rows={3}
              required
              className="border-nx-line bg-nx-raised text-nx-ink text-xs resize-none"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="border-nx-line bg-nx-surface text-nx-ink hover:bg-nx-raised"
            >
              {t("attendance.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !reason.trim()}
              className="bg-destructive text-destructive-foreground font-medium hover:opacity-90"
            >
              <UserX className="me-1.5 h-4 w-4" />
              {isSubmitting
                ? t("attendance.absenceModal.submitting")
                : t("attendance.absenceModal.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
