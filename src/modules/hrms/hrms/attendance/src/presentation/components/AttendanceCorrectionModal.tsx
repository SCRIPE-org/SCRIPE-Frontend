"use client";

import React, { useState } from "react";
import { History, AlertCircle, Clock, CheckCircle2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { DatePicker } from "@core/ui/date-picker";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { Badge } from "@core/ui/badge";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate, formatHrmsDateTime, getHrmsDateLocale } from "../../../../shared/utils/hrmsDateFormat";
import type {
  AttendanceRecord,
  AttendanceCorrectionHistory,
  SubmitAttendanceCorrectionRequest,
} from "../../domain/entities/AttendanceRecord";

interface AttendanceCorrectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: AttendanceRecord | null;
  history: AttendanceCorrectionHistory[];
  isLoadingHistory: boolean;
  onSubmit: (request: SubmitAttendanceCorrectionRequest) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
}

export function AttendanceCorrectionModal({
  isOpen,
  onClose,
  record,
  history,
  isLoadingHistory,
  onSubmit,
  isSubmitting,
  error,
}: AttendanceCorrectionModalProps) {
  const { t, language } = useI18n();
  const [newCheckInTime, setNewCheckInTime] = useState("");
  const [newCheckOutTime, setNewCheckOutTime] = useState("");
  const [reason, setReason] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  // Initialize input values when modal opens or record changes
  React.useEffect(() => {
    if (record) {
      setNewCheckInTime(toDateTimeLocal(record.checkInTime));
      setNewCheckOutTime(toDateTimeLocal(record.checkOutTime));
      setReason("");
      setLocalError(null);
    }
  }, [record]);

  function toDateTimeLocal(iso?: string | null): string {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      const pad = (n: number) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    } catch {
      return "";
    }
  }

  function formatDisplayDate(iso?: string | null): string {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
    } catch {
      return "—";
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!reason.trim()) {
      setLocalError(t("attendance.reasonMandatory"));
      return;
    }

    try {
      await onSubmit({
        newCheckInTime: newCheckInTime ? new Date(newCheckInTime).toISOString() : null,
        newCheckOutTime: newCheckOutTime ? new Date(newCheckOutTime).toISOString() : null,
        reason: reason.trim(),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Correction failed";
      setLocalError(msg);
    }
  };

  if (!record) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl bg-nx-surface text-nx-ink border-nx-line">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle className="text-lg font-bold text-nx-ink">
              {t("attendance.auditCorrection")}
            </DialogTitle>
            <Badge className="border-warning/20 bg-warning/10 text-warning">
              {t("attendance.correctionModal.badge")}
            </Badge>
          </div>
          <p className="text-xs text-nx-ink-2">
            {t("attendance.employee")}:{" "}
            <span className="font-semibold text-nx-ink">{record.staffMemberName}</span> (
            {record.employeeCode}) • {t("attendance.date")}:{" "}
            {formatHrmsDate(record.date, language)}
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {(error || localError) && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error || localError}</span>
            </div>
          )}

          {/* Current Values Reference */}
          <div className="grid grid-cols-3 gap-2 p-3 rounded-lg border border-nx-line bg-nx-raised text-xs">
            <div>
              <span className="text-nx-ink-3 block">
                {t("attendance.correctionModal.currentCheckIn")}
              </span>
              <span className="font-mono font-medium text-nx-ink">
                {formatDisplayDate(record.checkInTime)}
              </span>
            </div>
            <div>
              <span className="text-nx-ink-3 block">
                {t("attendance.correctionModal.currentCheckOut")}
              </span>
              <span className="font-mono font-medium text-nx-ink">
                {formatDisplayDate(record.checkOutTime)}
              </span>
            </div>
            <div>
              <span className="text-nx-ink-3 block">
                {t("attendance.correctionModal.workedHours")}
              </span>
              <span className="font-mono font-semibold text-primary">
                {record.totalWorkedHours} {t("attendance.hrsShort")}
              </span>
            </div>
          </div>

          {/* New Timestamp Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-nx-ink-2">
                {t("attendance.correctionModal.newCheckIn")}
              </Label>
              <DatePicker
                type="datetime-local"
                value={newCheckInTime}
                onChange={setNewCheckInTime}
                locale={getHrmsDateLocale(language)}
                aria-label={t("attendance.correctionModal.newCheckIn")}
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-nx-ink-2">
                {t("attendance.correctionModal.newCheckOut")}
              </Label>
              <DatePicker
                type="datetime-local"
                value={newCheckOutTime}
                onChange={setNewCheckOutTime}
                locale={getHrmsDateLocale(language)}
                aria-label={t("attendance.correctionModal.newCheckOut")}
                className="text-xs"
              />
            </div>
          </div>

          {/* Mandatory Reason */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-nx-ink">
              {t("attendance.correctionModal.reasonLabel")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Textarea
              dir="auto"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t("attendance.correctionModal.reasonPlaceholder")}
              rows={3}
              required
              className="border-nx-line bg-nx-raised text-nx-ink text-xs resize-none"
            />
            <p className="text-[11px] text-nx-ink-3">{t("attendance.correctionModal.auditHint")}</p>
          </div>

          {/* Correction History Timeline */}
          <div className="border-t border-nx-line pt-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-nx-ink-2 mb-2">
              <History className="h-3.5 w-3.5 text-nx-ink-3" />
              <span>
                {t("attendance.correctionModal.priorLogTitle").replace(
                  "{count}",
                  String(history.length),
                )}
              </span>
            </div>

            {isLoadingHistory ? (
              <p className="text-xs text-nx-ink-3 py-2">
                {t("attendance.correctionModal.loadingLog")}
              </p>
            ) : history.length === 0 ? (
              <p className="text-xs text-nx-ink-3 py-1">
                {t("attendance.correctionModal.emptyLog")}
              </p>
            ) : (
              <div className="max-h-36 overflow-y-auto space-y-2 pe-1">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="p-2 rounded border border-nx-line bg-nx-surface text-[11px] space-y-1"
                  >
                    <div className="flex items-center justify-between text-nx-ink-3">
                      <span>
                        {t("attendance.correctionModal.byLabel")}{" "}
                        <span className="text-nx-ink font-medium">
                          {item.correctedByUserName ?? "Operator"}
                        </span>
                      </span>
                      <span>{formatHrmsDateTime(item.createdAt, language)}</span>
                    </div>
                    <p className="text-nx-ink">
                      <span className="text-nx-ink-3">
                        {t("attendance.correctionModal.reasonPrefix")}
                      </span>{" "}
                      {item.reason}
                    </p>
                    <div className="flex items-center gap-3 text-nx-ink-2 font-mono">
                      <span>
                        In: {formatDisplayDate(item.previousCheckInTime)} →{" "}
                        {formatDisplayDate(item.newCheckInTime)}
                      </span>
                      <span>
                        Out: {formatDisplayDate(item.previousCheckOutTime)} →{" "}
                        {formatDisplayDate(item.newCheckOutTime)}
                      </span>
                      <span className="text-primary">
                        {item.previousWorkedHours}h → {item.newWorkedHours}h
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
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
            <Button type="submit" disabled={isSubmitting || !reason.trim()} className="font-medium">
              {isSubmitting
                ? t("attendance.correctionModal.submitting")
                : t("attendance.correctionModal.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
