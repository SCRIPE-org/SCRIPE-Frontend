"use client";

import React, { useState, useEffect } from "react";
import { AlertCircle, Clock, Sparkles } from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { Checkbox } from "@core/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { useI18n } from "@core/providers/i18n-provider";
import type { WorkSchedule } from "../../domain/entities/WorkSchedule";

export interface WorkScheduleFormData {
  name: string;
  code: string;
  description: string;
  isActive: boolean;
  graceLateMinutes: number;
  graceEarlyDepartureMinutes: number;
  days: {
    dayOfWeek: number;
    isWorkingDay: boolean;
    startTime: string;
    endTime: string;
    breakMinutes: number;
  }[];
}

interface WorkScheduleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: WorkSchedule | null;
  onSave: (data: WorkScheduleFormData) => Promise<void>;
  isSaving: boolean;
  error?: string | null;
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const DEFAULT_DAYS = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => {
  const isWeekday = dayOfWeek >= 0 && dayOfWeek <= 4; // Sun-Thu
  return {
    dayOfWeek,
    isWorkingDay: isWeekday,
    startTime: isWeekday ? "09:00" : "09:00",
    endTime: isWeekday ? "17:00" : "17:00",
    breakMinutes: isWeekday ? 60 : 0,
  };
});

function calculateNetHours(start: string, end: string, breakMins: number): number {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return 0;

  let totalMinutes = eh * 60 + em - (sh * 60 + sm);
  if (totalMinutes < 0) totalMinutes += 24 * 60; // Overnight
  const netMinutes = Math.max(0, totalMinutes - (breakMins || 0));
  return Math.round((netMinutes / 60) * 100) / 100;
}

export function WorkScheduleModal({
  open,
  onOpenChange,
  editingItem,
  onSave,
  isSaving,
  error,
}: WorkScheduleModalProps) {
  const { t } = useI18n();
  const [formData, setFormData] = useState<WorkScheduleFormData>({
    name: "",
    code: "",
    description: "",
    isActive: true,
    graceLateMinutes: 15,
    graceEarlyDepartureMinutes: 15,
    days: DEFAULT_DAYS,
  });

  useEffect(() => {
    if (editingItem) {
      const daysMap = new Map(editingItem.days.map((d) => [d.dayOfWeek, d]));
      const days = [0, 1, 2, 3, 4, 5, 6].map((dow) => {
        const existing = daysMap.get(dow);
        return {
          dayOfWeek: dow,
          isWorkingDay: existing ? existing.isWorkingDay : false,
          startTime: existing?.startTime ? existing.startTime.slice(0, 5) : "09:00",
          endTime: existing?.endTime ? existing.endTime.slice(0, 5) : "17:00",
          breakMinutes: existing?.breakMinutes ?? 0,
        };
      });

      setFormData({
        name: editingItem.name,
        code: editingItem.code,
        description: editingItem.description || "",
        isActive: editingItem.isActive,
        graceLateMinutes: editingItem.graceLateMinutes,
        graceEarlyDepartureMinutes: editingItem.graceEarlyDepartureMinutes,
        days,
      });
    } else {
      setFormData({
        name: "",
        code: "",
        description: "",
        isActive: true,
        graceLateMinutes: 15,
        graceEarlyDepartureMinutes: 15,
        days: DEFAULT_DAYS,
      });
    }
  }, [editingItem, open]);

  const handleQuickFillWeekdays = () => {
    setFormData((prev) => ({
      ...prev,
      days: prev.days.map((d) => {
        const isSunToThu = d.dayOfWeek >= 0 && d.dayOfWeek <= 4;
        return {
          ...d,
          isWorkingDay: isSunToThu,
          startTime: "09:00",
          endTime: "17:00",
          breakMinutes: isSunToThu ? 60 : 0,
        };
      }),
    }));
  };

  const handleDayChange = (
    dayOfWeek: number,
    field: "isWorkingDay" | "startTime" | "endTime" | "breakMinutes",
    value: unknown,
  ) => {
    setFormData((prev) => ({
      ...prev,
      days: prev.days.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, [field]: value } : d)),
    }));
  };

  const totalWeeklyHours = formData.days
    .filter((d) => d.isWorkingDay)
    .reduce((sum, d) => sum + calculateNetHours(d.startTime, d.endTime, d.breakMinutes), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl border-nx-line bg-nx-surface text-nx-ink max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-nx-ink flex items-center justify-between">
            <span>{editingItem ? t("workSchedules.editTitle") : t("workSchedules.addNew")}</span>
            <span className="text-xs font-mono font-medium text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded">
              {t("workSchedules.totalLabel")}: {totalWeeklyHours.toFixed(1)}{" "}
              {t("workSchedules.hrsPerWeek")}
            </span>
          </DialogTitle>
        </DialogHeader>

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("workSchedules.fields.name")} *
              </Label>
              <Input
                dir="auto"
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Standard Full-Time"
                required
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div>
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("workSchedules.fields.code")} *
              </Label>
              <Input
                dir="ltr"
                value={formData.code}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    code: e.target.value.toUpperCase(),
                  }))
                }
                disabled={!!editingItem}
                placeholder="e.g. WS-STD-40"
                required
                className="mt-1 font-mono border-nx-line bg-nx-surface text-nx-ink text-start"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("workSchedules.fields.description")}
            </Label>
            <Textarea
              dir="auto"
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Optional notes or eligibility rules for this schedule"
              rows={2}
              className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
            />
          </div>

          {/* Grace Periods */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded border border-nx-line bg-nx-raised p-3">
            <div>
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("workSchedules.fields.graceLateMinutes")}
              </Label>
              <Input
                type="number"
                min={0}
                max={120}
                value={formData.graceLateMinutes}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    graceLateMinutes: Math.max(0, parseInt(e.target.value, 10) || 0),
                  }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
              />
            </div>
            <div>
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("workSchedules.fields.graceEarlyDepartureMinutes")}
              </Label>
              <Input
                type="number"
                min={0}
                max={120}
                value={formData.graceEarlyDepartureMinutes}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    graceEarlyDepartureMinutes: Math.max(0, parseInt(e.target.value, 10) || 0),
                  }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
              />
            </div>
          </div>

          {/* Daily Schedule Row Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold uppercase tracking-wider text-nx-ink-2 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-primary" />
                {t("workSchedules.fields.days")}
              </Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleQuickFillWeekdays}
                className="text-xs text-primary hover:text-primary/80 hover:bg-primary/10 gap-1 h-7 px-2"
              >
                <Sparkles className="h-3 w-3" />
                {t("workSchedules.quickFill")}
              </Button>
            </div>

            <div className="rounded border border-nx-line overflow-hidden divide-y divide-nx-line bg-nx-surface">
              {formData.days.map((day) => {
                const dayNetHours = day.isWorkingDay
                  ? calculateNetHours(day.startTime, day.endTime, day.breakMinutes)
                  : 0;

                return (
                  <div
                    key={day.dayOfWeek}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 text-xs ${
                      day.isWorkingDay ? "bg-nx-surface" : "bg-nx-raised opacity-70"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 w-28 shrink-0">
                      <Checkbox
                        checked={day.isWorkingDay}
                        onCheckedChange={(checked) =>
                          handleDayChange(day.dayOfWeek, "isWorkingDay", !!checked)
                        }
                      />
                      <span className="font-medium text-nx-ink">
                        {t(`workSchedules.daysOfWeek.${day.dayOfWeek}`)}
                      </span>
                    </div>

                    {day.isWorkingDay ? (
                      <div className="flex items-center gap-2 flex-1 justify-end flex-wrap">
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] text-nx-ink-3">
                            {t("workSchedules.inLabel")}
                          </span>
                          <Input
                            type="time"
                            value={day.startTime}
                            onChange={(e) =>
                              handleDayChange(day.dayOfWeek, "startTime", e.target.value)
                            }
                            className="h-7 w-24 text-xs font-mono p-1 border-nx-line bg-nx-surface text-nx-ink"
                          />
                        </div>

                        <div className="flex items-center gap-1">
                          <span className="text-[11px] text-nx-ink-3">
                            {t("workSchedules.outLabel")}
                          </span>
                          <Input
                            type="time"
                            value={day.endTime}
                            onChange={(e) =>
                              handleDayChange(day.dayOfWeek, "endTime", e.target.value)
                            }
                            className="h-7 w-24 text-xs font-mono p-1 border-nx-line bg-nx-surface text-nx-ink"
                          />
                        </div>

                        <div className="flex items-center gap-1">
                          <span className="text-[11px] text-nx-ink-3">
                            {t("workSchedules.breakLabel")}
                          </span>
                          <Input
                            type="number"
                            min={0}
                            max={240}
                            value={day.breakMinutes}
                            onChange={(e) =>
                              handleDayChange(
                                day.dayOfWeek,
                                "breakMinutes",
                                parseInt(e.target.value, 10) || 0,
                              )
                            }
                            className="h-7 w-16 text-xs font-mono p-1 border-nx-line bg-nx-surface text-nx-ink"
                          />
                          <span className="text-[10px] text-nx-ink-3">
                            {t("workSchedules.minShort")}
                          </span>
                        </div>

                        <span className="font-mono font-medium text-primary w-14 text-end">
                          {dayNetHours.toFixed(1)}h
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-nx-ink-3 italic">
                        {t("workSchedules.restDay")}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <Checkbox
              checked={formData.isActive}
              onCheckedChange={(checked) =>
                setFormData((prev) => ({ ...prev, isActive: !!checked }))
              }
            />
            <span className="text-xs font-medium text-nx-ink">
              {t("workSchedules.fields.isActive")}
            </span>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("workSchedules.cancel")}
            </Button>
            <Button type="submit" disabled={isSaving} className="font-medium">
              {isSaving
                ? t("workSchedules.saving")
                : editingItem
                  ? t("workSchedules.updateSchedule")
                  : t("workSchedules.createSchedule")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
