"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Dialog,
  DialogDescription,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Badge } from "@core/ui/badge";
import { DatePicker } from "@core/ui/date-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import { getHrmsDateLocale } from "../../../../shared/utils/hrmsDateFormat";
import { StaffMemberSearchPicker } from "../../../../shared/components/StaffMemberSearchPicker";
import type { LeaveType } from "../../domain/entities/LeaveType";
import type {
  CreateLeaveRequestPayload,
  CalculateWorkingDaysResponse,
} from "../../domain/interfaces/ILeaveService";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateLeaveRequestPayload) => void;
  isLoading: boolean;
  leaveTypes: LeaveType[];
  initialStaffMemberId?: string;
  staffList?: Array<{ id: string; employeeCode: string; fullName: string }>;
  onCalculateWorkingDays?: (params: {
    staffMemberId: string;
    startDate: string;
    endDate: string;
  }) => Promise<CalculateWorkingDaysResponse>;
}

export function SubmitLeaveRequestModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading,
  leaveTypes,
  initialStaffMemberId,
  staffList,
  onCalculateWorkingDays,
}: Props) {
  const { t, language } = useI18n();

  const [staffMemberId, setStaffMemberId] = useState<string>(initialStaffMemberId ?? "");
  const [leaveTypeId, setLeaveTypeId] = useState<string>(leaveTypes[0]?.id ?? "");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [customTotalDays, setCustomTotalDays] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [attachmentFileName, setAttachmentFileName] = useState<string>("");
  const [attachmentMediaId, setAttachmentMediaId] = useState<string>("");

  const activeLeaveTypes = useMemo(() => leaveTypes.filter((lt) => lt.isActive), [leaveTypes]);

  const selectedLeaveType = useMemo(
    () => activeLeaveTypes.find((lt) => lt.id === leaveTypeId) ?? activeLeaveTypes[0],
    [activeLeaveTypes, leaveTypeId],
  );

  const lookup = useMemo(() => {
    const staff = staffMemberId.trim();
    if (
      !isOpen ||
      !onCalculateWorkingDays ||
      !staff ||
      !startDate ||
      !endDate ||
      startDate > endDate
    )
      return null;
    return { run: onCalculateWorkingDays, params: { staffMemberId: staff, startDate, endDate } };
  }, [isOpen, onCalculateWorkingDays, staffMemberId, startDate, endDate]);
  const [result, setResult] = useState<{
    lookup: typeof lookup;
    days: CalculateWorkingDaysResponse | null;
  } | null>(null);
  const isCalculating = lookup !== null && result?.lookup !== lookup;
  const scheduleCalc = lookup && result?.lookup === lookup ? result.days : null;
  useEffect(() => {
    if (!lookup) return;
    let stale = false;
    async function calculate(request: NonNullable<typeof lookup>) {
      try {
        const days = await request.run(request.params);
        if (!stale) setResult({ lookup: request, days });
      } catch {
        // Keep the existing inclusive calendar fallback when the schedule is unavailable.
        if (!stale) setResult({ lookup: request, days: null });
      }
    }
    void calculate(lookup);
    return () => {
      stale = true;
    };
  }, [lookup]);
  const calculatedDays = useMemo(() => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) return 0;
    const diffTime = end.getTime() - start.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
  }, [startDate, endDate]);

  const resolvedScheduleDays =
    scheduleCalc && (scheduleCalc.hasAssignedSchedule || scheduleCalc.workingDaysCount > 0)
      ? scheduleCalc.workingDaysCount
      : calculatedDays;

  const effectiveTotalDays =
    customTotalDays !== "" ? parseFloat(customTotalDays) : resolvedScheduleDays;

  const isAttachmentMissing = Boolean(
    selectedLeaveType?.requiresAttachment &&
    !attachmentFileName.trim() &&
    !attachmentMediaId.trim(),
  );

  const isValid = Boolean(
    !isLoading &&
    (!isCalculating || customTotalDays !== "") &&
    staffMemberId.trim() &&
    selectedLeaveType &&
    startDate &&
    endDate &&
    startDate <= endDate &&
    effectiveTotalDays > 0 &&
    reason.trim() &&
    !isAttachmentMissing,
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || !selectedLeaveType) return;

    onSubmit({
      staffMemberId: staffMemberId.trim(),
      leaveTypeId: selectedLeaveType.id,
      startDate,
      endDate,
      totalDays: effectiveTotalDays,
      reason: reason.trim(),
      attachmentFileName: attachmentFileName.trim() || undefined,
      attachmentMediaId: attachmentMediaId.trim() || undefined,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="border-nx-line bg-nx-surface text-nx-ink sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-nx-ink">
            {t("leaves.modals.submitRequest.title")}
          </DialogTitle>
          <DialogDescription className="text-xs text-nx-ink-3">
            {t("leaves.modals.submitRequest.description")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Employee selector / input */}
          <div className="space-y-1.5">
            <Label className="text-xs text-nx-ink-2">
              {t("leaves.modals.submitRequest.staffMember")}
            </Label>
            {initialStaffMemberId ? (
              <div className="rounded-md border border-nx-line bg-nx-raised px-3 py-2 text-xs text-nx-ink">
                {staffList?.find((s) => s.id === initialStaffMemberId)
                  ? `[${staffList.find((s) => s.id === initialStaffMemberId)!.employeeCode}] ${staffList.find((s) => s.id === initialStaffMemberId)!.fullName}`
                  : t("leaves.modals.submitRequest.staffMember")}
              </div>
            ) : staffList && staffList.length > 0 ? (
              <Select value={staffMemberId} onValueChange={setStaffMemberId}>
                <SelectTrigger
                  aria-label={t("leaves.modals.submitRequest.staffMember")}
                  className="border-nx-line bg-nx-surface text-nx-ink text-sm"
                >
                  <SelectValue placeholder={t("leaves.modals.submitRequest.selectStaff")} />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  {staffList.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      [{s.employeeCode}] {s.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <StaffMemberSearchPicker
                value={staffMemberId}
                onChange={setStaffMemberId}
                activeOnly
                aria-label={t("leaves.modals.submitRequest.staffMember")}
                placeholder={t("leaves.modals.submitRequest.selectStaff")}
              />
            )}
          </div>

          {/* Leave Type selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-nx-ink-2">
                {t("leaves.modals.submitRequest.leaveType")}
              </Label>
              {selectedLeaveType && (
                <div className="flex items-center gap-1.5">
                  {selectedLeaveType.deductsFromAnnualBalance && (
                    <Badge className="border-warning/20 bg-warning/10 text-[10px] text-warning">
                      {t("leaves.modals.submitRequest.deductsBalance")}
                    </Badge>
                  )}
                  {selectedLeaveType.requiresAttachment && (
                    <Badge className="border-destructive/20 bg-destructive/10 text-[10px] text-destructive">
                      {t("leaves.modals.submitRequest.attachmentRequired")}
                    </Badge>
                  )}
                </div>
              )}
            </div>
            <Select value={selectedLeaveType?.id ?? ""} onValueChange={setLeaveTypeId}>
              <SelectTrigger
                aria-label={t("leaves.modals.submitRequest.leaveType")}
                className="border-nx-line bg-nx-surface text-nx-ink text-sm"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                {activeLeaveTypes.map((lt) => (
                  <SelectItem key={lt.id} value={lt.id}>
                    {language === "ar" && lt.nameAr ? lt.nameAr : lt.nameEn} ({lt.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Date range */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-nx-ink-2">
                {t("leaves.modals.submitRequest.startDate")}
              </Label>
              <DatePicker
                aria-label={t("leaves.modals.submitRequest.startDate")}
                value={startDate}
                onChange={setStartDate}
                maxDate={endDate || undefined}
                locale={getHrmsDateLocale(language)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-nx-ink-2">
                {t("leaves.modals.submitRequest.endDate")}
              </Label>
              <DatePicker
                aria-label={t("leaves.modals.submitRequest.endDate")}
                value={endDate}
                onChange={setEndDate}
                minDate={startDate || undefined}
                locale={getHrmsDateLocale(language)}
                required
              />
            </div>
          </div>

          {/* Total Days */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-nx-ink-2">
                {t("leaves.modals.submitRequest.totalDays")}
              </Label>
              <span className="text-[11px] text-nx-ink-3">
                {t("leaves.modals.submitRequest.calculatedCount", { count: calculatedDays })}
              </span>
            </div>
            <Input
              aria-label={t("leaves.modals.submitRequest.totalDays")}
              type="number"
              step="0.5"
              min="0.5"
              placeholder={calculatedDays.toString()}
              value={customTotalDays}
              onChange={(e) => setCustomTotalDays(e.target.value)}
              className="border-nx-line bg-nx-surface text-nx-ink text-sm font-mono"
            />
          </div>

          {isCalculating && (
            <p className="text-[11px] text-nx-ink-3 animate-pulse">
              {t("leaves.scheduleAware.calculating")}
            </p>
          )}

          {scheduleCalc && (
            <div className="rounded-lg border border-nx-line bg-nx-raised p-2.5 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-nx-ink">
                  {t("leaves.scheduleAware.breakdownTitle")}
                </span>
                <Badge className="border-primary/20 bg-primary/10 text-[10px] text-primary">
                  {t("leaves.scheduleAware.chargeableDays", {
                    count: scheduleCalc.workingDaysCount,
                  })}
                </Badge>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-[11px] pt-1 border-t border-nx-line">
                <div className="rounded bg-nx-surface p-1">
                  <span className="block text-nx-ink-3">
                    {t("leaves.scheduleAware.calendarDays")}
                  </span>
                  <span className="font-mono font-bold text-nx-ink">
                    {scheduleCalc.calendarDays}
                  </span>
                </div>
                <div className="rounded bg-nx-surface p-1">
                  <span className="block text-nx-ink-3">{t("leaves.scheduleAware.restDays")}</span>
                  <span className="font-mono font-bold text-nx-ink">
                    {scheduleCalc.restDaysCount}
                  </span>
                </div>
                <div className="rounded bg-nx-surface p-1">
                  <span className="block text-nx-ink-3">{t("leaves.scheduleAware.holidays")}</span>
                  <span className="font-mono font-bold text-nx-ink">
                    {scheduleCalc.holidaysCount}
                  </span>
                </div>
              </div>
              {scheduleCalc.requiresReview && (
                <p className="text-[10px] text-warning">
                  ⚠️ {scheduleCalc.reviewReason || t("leaves.scheduleAware.noScheduleWarning")}
                </p>
              )}
            </div>
          )}

          {/* Reason */}
          <div className="space-y-1.5">
            <Label className="text-xs text-nx-ink-2">
              {t("leaves.modals.submitRequest.reason")}
            </Label>
            <Input
              aria-label={t("leaves.modals.submitRequest.reason")}
              placeholder={t("leaves.modals.submitRequest.reasonPlaceholder")}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="border-nx-line bg-nx-surface text-nx-ink text-sm"
              required
            />
          </div>

          {/* Attachment fields */}
          <div className="space-y-2 rounded-lg border border-nx-line bg-nx-raised p-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-nx-ink">
                {t("leaves.modals.submitRequest.attachment")}
              </Label>
              {selectedLeaveType?.requiresAttachment && (
                <span className="text-[10px] font-medium text-destructive">
                  *{t("leaves.modals.submitRequest.mandatory")}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input
                aria-label={t("leaves.modals.submitRequest.attachmentName")}
                placeholder={t("leaves.modals.submitRequest.attachmentName")}
                value={attachmentFileName}
                onChange={(e) => setAttachmentFileName(e.target.value)}
                className="border-nx-line bg-nx-surface text-nx-ink text-xs"
              />
              <Input
                aria-label={t("leaves.modals.submitRequest.attachmentMediaId")}
                placeholder={t("leaves.modals.submitRequest.attachmentMediaId")}
                value={attachmentMediaId}
                onChange={(e) => setAttachmentMediaId(e.target.value)}
                className="border-nx-line bg-nx-surface text-nx-ink text-xs"
              />
            </div>
          </div>

          <DialogFooter className="mt-4 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="border-nx-line text-xs"
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !isValid}
              className="text-xs font-semibold"
            >
              {isLoading ? t("common.saving") : t("leaves.modals.submitRequest.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
