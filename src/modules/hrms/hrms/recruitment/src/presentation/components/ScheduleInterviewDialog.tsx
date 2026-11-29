"use client";

import React, { useState } from "react";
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
import { Textarea } from "@core/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import {
  INTERVIEW_TYPES,
  type CandidateInterview,
  type OptionItem,
  type RescheduleInterviewInput,
  type ScheduleInterviewInput,
} from "../../domain/entities/Candidate";

interface ScheduleInterviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  reschedulingInterview: CandidateInterview | null;
  interviewerOptions: OptionItem[];
  onSchedule: (input: ScheduleInterviewInput) => Promise<unknown>;
  onReschedule: (
    interviewId: string,
    input: RescheduleInterviewInput
  ) => Promise<unknown>;
  isSubmitting?: boolean;
}

const NONE_VALUE = "__none__";

function toLocalDateTimeInput(iso?: string | null): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 24 * 60 * 60 * 1000);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function addMinutesToLocalInput(startValue: string, minutes: number): string {
  if (!startValue) return "";
  const start = new Date(startValue);
  if (Number.isNaN(start.getTime())) return "";
  return toLocalDateTimeInput(new Date(start.getTime() + minutes * 60000).toISOString());
}

function ScheduleInterviewFormInner({
  onClose,
  reschedulingInterview,
  interviewerOptions,
  onSchedule,
  onReschedule,
  isSubmitting,
}: Omit<ScheduleInterviewDialogProps, "isOpen">) {
  const { t } = useI18n();
  const isReschedule = Boolean(reschedulingInterview);
  const initialStart = reschedulingInterview
    ? toLocalDateTimeInput(reschedulingInterview.scheduledStartAt)
    : toLocalDateTimeInput();

  const [interviewType, setInterviewType] = useState(
    reschedulingInterview?.interviewType ?? "PhoneScreen"
  );
  const [startAt, setStartAt] = useState(initialStart);
  const [endAt, setEndAt] = useState(
    reschedulingInterview?.scheduledEndAt
      ? toLocalDateTimeInput(reschedulingInterview.scheduledEndAt)
      : addMinutesToLocalInput(initialStart, 45)
  );
  const [interviewerStaffMemberId, setInterviewerStaffMemberId] = useState(
    reschedulingInterview?.interviewerStaffMemberId ?? ""
  );
  const [interviewerName, setInterviewerName] = useState(
    reschedulingInterview?.interviewerName ?? ""
  );
  const [locationOrLink, setLocationOrLink] = useState(
    reschedulingInterview?.locationOrLink ?? ""
  );
  const [notesOrReason, setNotesOrReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const applyDurationPreset = (minutes: number) => {
    if (!startAt) return;
    setEndAt(addMinutesToLocalInput(startAt, minutes));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startAt) {
      setErrorMessage(t("recruitment.profile.interviews.scheduleRequired"));
      return;
    }

    const startDate = new Date(startAt);
    const endDate = endAt ? new Date(endAt) : null;
    if (Number.isNaN(startDate.getTime())) {
      setErrorMessage(t("recruitment.profile.interviews.scheduleRequired"));
      return;
    }
    if (endDate && (Number.isNaN(endDate.getTime()) || endDate <= startDate)) {
      setErrorMessage(t("recruitment.profile.interviews.endBeforeStart"));
      return;
    }

    setErrorMessage(null);
    try {
      if (reschedulingInterview) {
        await onReschedule(reschedulingInterview.id, {
          scheduledStartAt: startDate.toISOString(),
          scheduledEndAt: endDate ? endDate.toISOString() : null,
          locationOrLink: locationOrLink.trim() || null,
          reason: notesOrReason.trim() || null,
          notes: null,
        });
      } else {
        const selectedStaff = interviewerOptions.find(
          (i) => i.id === interviewerStaffMemberId
        );
        await onSchedule({
          interviewType,
          scheduledStartAt: startDate.toISOString(),
          scheduledEndAt: endDate ? endDate.toISOString() : null,
          interviewerStaffMemberId: interviewerStaffMemberId || null,
          interviewerName:
            interviewerName.trim() || selectedStaff?.name || null,
          locationOrLink: locationOrLink.trim() || null,
          notes: notesOrReason.trim() || null,
        });
      }
      onClose();
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to save interview."
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div className="flex-1 overflow-y-auto px-6 py-3 space-y-4">
        {errorMessage && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            {errorMessage}
          </div>
        )}

        {!isReschedule && (
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.interviews.interviewTypeLabel")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Select value={interviewType} onValueChange={setInterviewType}>
              <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                {INTERVIEW_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {t(`recruitment.interviewType.${type}`, type)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.interviews.startDateTime")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              required
              dir="ltr"
              className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi text-left"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("recruitment.profile.interviews.endDateTime")}
            </Label>
            <Input
              type="datetime-local"
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
              dir="ltr"
              className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi text-left"
            />
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <span className="text-xs text-nx-ink-3">
            {t("recruitment.profile.interviews.durationPreset")}:
          </span>
          {[30, 45, 60, 90].map((mins) => (
            <Button
              key={mins}
              type="button"
              size="sm"
              variant="outline"
              onClick={() => applyDurationPreset(mins)}
              className="h-7 px-2.5 text-xs border-nx-line hover:border-nx-line-hi"
            >
              {t("recruitment.profile.interviews.duration", {
                minutes: String(mins),
              })}
            </Button>
          ))}
        </div>

        {!isReschedule && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("recruitment.profile.interviews.interviewerStaff")}
              </Label>
              <Select
                value={interviewerStaffMemberId || NONE_VALUE}
                onValueChange={(val) =>
                  setInterviewerStaffMemberId(val === NONE_VALUE ? "" : val)
                }
              >
                <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue
                    placeholder={t("recruitment.profile.interviews.selectInterviewer")}
                  />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value={NONE_VALUE}>
                    {t("recruitment.noneOption")}
                  </SelectItem>
                  {interviewerOptions.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name} {m.code ? `(${m.code})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("recruitment.profile.interviews.interviewerManual")}
              </Label>
              <Input
                value={interviewerName}
                onChange={(e) => setInterviewerName(e.target.value)}
                placeholder={t(
                  "recruitment.profile.interviews.interviewerManualPlaceholder"
                )}
                dir="auto"
                className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
              />
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-nx-ink-2">
            {t("recruitment.profile.interviews.locationOrLink")}
          </Label>
          <Input
            value={locationOrLink}
            onChange={(e) => setLocationOrLink(e.target.value)}
            placeholder={t(
              "recruitment.profile.interviews.locationOrLinkPlaceholder"
            )}
            dir="auto"
            className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-nx-ink-2">
            {isReschedule
              ? t("recruitment.profile.interviews.reasonLabel")
              : t("recruitment.profile.interviews.notesLabel")}
          </Label>
          <Textarea
            value={notesOrReason}
            onChange={(e) => setNotesOrReason(e.target.value)}
            placeholder={
              isReschedule
                ? t("recruitment.profile.interviews.reasonPlaceholder")
                : t("recruitment.form.notesPlaceholder")
            }
            rows={3}
            dir="auto"
            className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
          />
        </div>
      </div>

      <DialogFooter className="border-t border-nx-line px-6 py-4 flex justify-end gap-2 shrink-0 bg-nx-surface">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="border-nx-line text-nx-ink hover:border-nx-line-hi"
        >
          {t("recruitment.cancelButton")}
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
        >
          {isSubmitting
            ? t("recruitment.saving")
            : isReschedule
              ? t("recruitment.profile.interviews.rescheduleSubmit")
              : t("recruitment.profile.interviews.scheduleSubmit")}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ScheduleInterviewDialog({
  isOpen,
  onClose,
  reschedulingInterview,
  interviewerOptions,
  onSchedule,
  onReschedule,
  isSubmitting = false,
}: ScheduleInterviewDialogProps) {
  const { t } = useI18n();
  const isReschedule = Boolean(reschedulingInterview);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl p-0 flex flex-col max-h-[90vh] border-nx-line bg-nx-surface text-nx-ink overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-2 shrink-0">
          <DialogTitle className="text-xl font-semibold text-nx-ink">
            {isReschedule
              ? t("recruitment.profile.interviews.rescheduleDialogTitle", {
                  round: String(reschedulingInterview?.roundNumber ?? 1),
                })
              : t("recruitment.profile.interviews.scheduleDialogTitle")}
          </DialogTitle>
          <DialogDescription className="text-sm text-nx-ink-3">
            {t("recruitment.profile.interviews.scheduleDialogDesc")}
          </DialogDescription>
        </DialogHeader>

        {isOpen && (
          <ScheduleInterviewFormInner
            key={reschedulingInterview?.id ?? "new-interview"}
            onClose={onClose}
            reschedulingInterview={reschedulingInterview}
            interviewerOptions={interviewerOptions}
            onSchedule={onSchedule}
            onReschedule={onReschedule}
            isSubmitting={isSubmitting}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
