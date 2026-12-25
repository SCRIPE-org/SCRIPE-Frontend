"use client";

import React, { useState } from "react";
import { Clock, AlertCircle, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Badge } from "@core/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import type {
  AttendanceRecord,
  ApproveOvertimeRequest,
} from "../../domain/entities/AttendanceRecord";

interface ApproveOvertimeModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: AttendanceRecord | null;
  onApprove: (request: ApproveOvertimeRequest) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
}

export function ApproveOvertimeModal({
  isOpen,
  onClose,
  record,
  onApprove,
  isSubmitting,
  error,
}: ApproveOvertimeModalProps) {
  const { t } = useI18n();
  const [approvedMinutes, setApprovedMinutes] = useState<number>(0);
  const [overtimeCategory, setOvertimeCategory] = useState<string>("1");
  const [notes, setNotes] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  React.useEffect(() => {
    if (record) {
      setApprovedMinutes(record.approvedOvertimeMinutes || record.recordedOvertimeMinutes || 0);
      setOvertimeCategory("1");
      setNotes(record.overtimeApprovalNotes ?? "");
      setLocalError(null);
    }
  }, [record]);

  if (!record) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (approvedMinutes < 0) {
      setLocalError(t("attendance.overtimeModal.negativeError"));
      return;
    }

    if (approvedMinutes > record.recordedOvertimeMinutes) {
      setLocalError(
        t("attendance.overtimeModal.exceedsError")
          .replace("{approved}", String(approvedMinutes))
          .replace("{recorded}", String(record.recordedOvertimeMinutes)),
      );
      return;
    }

    try {
      await onApprove({
        approvedMinutes: Number(approvedMinutes),
        notes: notes.trim() || null,
        overtimeCategory: overtimeCategory === "0" ? null : Number(overtimeCategory),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Approval failed";
      setLocalError(msg);
    }
  };

  const recordedHours = (record.recordedOvertimeMinutes / 60).toFixed(1);
  const approvedHours = (approvedMinutes / 60).toFixed(1);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md bg-nx-surface text-nx-ink border-nx-line">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle className="text-lg font-bold text-nx-ink">
              {t("attendance.authorizeOvertime")}
            </DialogTitle>
            <Badge className="border-primary/20 bg-primary/10 text-primary">
              {t("attendance.overtimeModal.badge")}
            </Badge>
          </div>
          <p className="text-xs text-nx-ink-2">
            {t("attendance.employee")}:{" "}
            <span className="font-semibold text-nx-ink">{record.staffMemberName}</span> (
            {record.employeeCode}) • {t("attendance.date")}: {record.date}
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {(error || localError) && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error || localError}</span>
            </div>
          )}

          {/* Overtime Metric Box */}
          <div className="grid grid-cols-2 gap-2 p-3 rounded-lg border border-nx-line bg-nx-raised text-xs">
            <div>
              <span className="text-nx-ink-3 block">
                {t("attendance.overtimeModal.totalWorked")}
              </span>
              <span className="font-mono font-medium text-nx-ink">
                {record.totalWorkedHours} {t("attendance.hrsShort")}
              </span>
            </div>
            <div>
              <span className="text-nx-ink-3 block">
                {t("attendance.overtimeModal.recordedOvertime")}
              </span>
              <span className="font-mono font-bold text-primary">
                {record.recordedOvertimeMinutes} mins ({recordedHours} {t("attendance.hrsShort")})
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-nx-ink">
              {t("attendance.overtimeModal.approvedMinutesLabel")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={0}
                max={record.recordedOvertimeMinutes}
                value={approvedMinutes}
                onChange={(e) => setApprovedMinutes(Number(e.target.value))}
                required
                className="border-nx-line bg-nx-raised text-nx-ink text-xs font-mono"
              />
              <span className="text-xs text-nx-ink-3 shrink-0">
                ≈ {approvedHours} {t("attendance.hrsShort")}
              </span>
            </div>
            <p className="text-[11px] text-nx-ink-3">
              {t("attendance.overtimeModal.boundedHint").replace(
                "{max}",
                String(record.recordedOvertimeMinutes),
              )}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-nx-ink">
              {t("attendance.overtimeModal.categoryLabel")}
            </Label>
            <Select value={overtimeCategory} onValueChange={setOvertimeCategory}>
              <SelectTrigger className="border-nx-line bg-nx-raised text-nx-ink text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value="1">{t("attendance.overtimeModal.categories.daytime")}</SelectItem>
                <SelectItem value="2">{t("attendance.overtimeModal.categories.nighttime")}</SelectItem>
                <SelectItem value="3">{t("attendance.overtimeModal.categories.weeklyRestDay")}</SelectItem>
                <SelectItem value="4">{t("attendance.overtimeModal.categories.publicHoliday")}</SelectItem>
                <SelectItem value="0">{t("attendance.overtimeModal.categories.none")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-nx-ink-2">
              {t("attendance.overtimeModal.notesLabel")}
            </Label>
            <Input
              dir="auto"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("attendance.overtimeModal.notesPlaceholder")}
              className="border-nx-line bg-nx-raised text-nx-ink text-xs"
            />
          </div>

          <div className="flex items-start gap-2 p-2.5 rounded border border-nx-line bg-nx-surface text-[11px] text-nx-ink-3">
            <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span>{t("attendance.overtimeModal.disclaimer")}</span>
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
            <Button type="submit" disabled={isSubmitting} className="font-medium">
              {isSubmitting
                ? t("attendance.overtimeModal.submitting")
                : t("attendance.overtimeModal.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
