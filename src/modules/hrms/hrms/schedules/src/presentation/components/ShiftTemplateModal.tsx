"use client";

import React, { useState, useEffect } from "react";
import { AlertCircle, Moon } from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Checkbox } from "@core/ui/checkbox";
import { Badge } from "@core/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@core/ui/dialog";
import { useI18n } from "@core/providers/i18n-provider";
import type { ShiftTemplate } from "../../domain/entities/ShiftTemplate";

export interface ShiftTemplateFormData {
  name: string;
  code: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  graceLateMinutes: number;
  graceEarlyDepartureMinutes: number;
  colorHex?: string;
  isActive: boolean;
}

interface ShiftTemplateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: ShiftTemplate | null;
  onSave: (data: ShiftTemplateFormData) => Promise<void>;
  isSaving: boolean;
  error?: string | null;
}

const PRESET_COLORS = [
  "#3b82f6", // Blue
  "#10b981", // Emerald
  "#f59e0b", // Amber
  "#ef4444", // Red
  "#8b5cf6", // Purple
  "#06b6d4", // Cyan
];

function calculateDuration(start: string, end: string, breakMins: number): {
  duration: number;
  isOvernight: boolean;
} {
  if (!start || !end) return { duration: 0, isOvernight: false };
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) {
    return { duration: 0, isOvernight: false };
  }

  let totalMinutes = eh * 60 + em - (sh * 60 + sm);
  const isOvernight = totalMinutes <= 0;
  if (isOvernight) totalMinutes += 24 * 60;

  const netMinutes = Math.max(0, totalMinutes - (breakMins || 0));
  return {
    duration: Math.round((netMinutes / 60) * 100) / 100,
    isOvernight,
  };
}

export function ShiftTemplateModal({
  open,
  onOpenChange,
  editingItem,
  onSave,
  isSaving,
  error,
}: ShiftTemplateModalProps) {
  const { t } = useI18n();
  const [formData, setFormData] = useState<ShiftTemplateFormData>({
    name: "",
    code: "",
    startTime: "08:00",
    endTime: "16:00",
    breakMinutes: 30,
    graceLateMinutes: 15,
    graceEarlyDepartureMinutes: 15,
    colorHex: "#3b82f6",
    isActive: true,
  });

  useEffect(() => {
    if (editingItem) {
      setFormData({
        name: editingItem.name,
        code: editingItem.code,
        startTime: editingItem.startTime.slice(0, 5),
        endTime: editingItem.endTime.slice(0, 5),
        breakMinutes: editingItem.breakMinutes,
        graceLateMinutes: editingItem.graceLateMinutes,
        graceEarlyDepartureMinutes: editingItem.graceEarlyDepartureMinutes,
        colorHex: editingItem.colorHex || "#3b82f6",
        isActive: editingItem.isActive,
      });
    } else {
      setFormData({
        name: "",
        code: "",
        startTime: "08:00",
        endTime: "16:00",
        breakMinutes: 30,
        graceLateMinutes: 15,
        graceEarlyDepartureMinutes: 15,
        colorHex: "#3b82f6",
        isActive: true,
      });
    }
  }, [editingItem, open]);

  const { duration, isOvernight } = calculateDuration(
    formData.startTime,
    formData.endTime,
    formData.breakMinutes
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-nx-line bg-nx-surface text-nx-ink">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-nx-ink flex items-center justify-between">
            <span>{editingItem ? t("shiftTemplates.editTitle") : t("shiftTemplates.addNew")}</span>
            <div className="flex items-center gap-1.5">
              {isOvernight && (
                <Badge className="border-warning/20 bg-warning/10 text-warning text-xs gap-1">
                  <Moon className="h-3 w-3" />
                  {t("shiftTemplates.overnightShort")}
                </Badge>
              )}
              <span className="text-xs font-mono font-medium text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded">
                {duration.toFixed(1)} {t("workSchedules.hrsShort")}
              </span>
            </div>
          </DialogTitle>
        </DialogHeader>

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label className="text-xs font-medium text-nx-ink-2">{t("shiftTemplates.fields.name")} *</Label>
            <Input
              dir="auto"
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="e.g. Morning Shift"
              required
              className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
            />
          </div>

          <div>
            <Label className="text-xs font-medium text-nx-ink-2">{t("shiftTemplates.fields.code")} *</Label>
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
              placeholder="e.g. S-MORNING"
              required
              className="mt-1 font-mono border-nx-line bg-nx-surface text-nx-ink text-left"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs font-medium text-nx-ink-2">{t("shiftTemplates.fields.startTime")} *</Label>
              <Input
                type="time"
                value={formData.startTime}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, startTime: e.target.value }))
                }
                required
                className="mt-1 font-mono border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
            <div>
              <Label className="text-xs font-medium text-nx-ink-2">{t("shiftTemplates.fields.endTime")} *</Label>
              <Input
                type="time"
                value={formData.endTime}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, endTime: e.target.value }))
                }
                required
                className="mt-1 font-mono border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs font-medium text-nx-ink-2">
              {t("shiftTemplates.fields.breakMinutes")}
            </Label>
            <Input
              type="number"
              min={0}
              max={240}
              value={formData.breakMinutes}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  breakMinutes: Math.max(0, parseInt(e.target.value, 10) || 0),
                }))
              }
              className="mt-1 font-mono border-nx-line bg-nx-surface text-nx-ink"
            />
          </div>

          <div className="grid grid-cols-2 gap-4 rounded border border-nx-line bg-nx-raised/30 p-3">
            <div>
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("shiftTemplates.fields.graceLateMinutes")}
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
                {t("shiftTemplates.fields.graceEarlyDepartureMinutes")}
              </Label>
              <Input
                type="number"
                min={0}
                max={120}
                value={formData.graceEarlyDepartureMinutes}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    graceEarlyDepartureMinutes: Math.max(
                      0,
                      parseInt(e.target.value, 10) || 0
                    ),
                  }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs font-medium text-nx-ink-2">{t("shiftTemplates.fields.colorHex")}</Label>
            <div className="mt-1 flex items-center gap-2">
              {PRESET_COLORS.map((color) => (
                <Button
                  key={color}
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Select color ${color}`}
                  onClick={() => setFormData((prev) => ({ ...prev, colorHex: color }))}
                  style={{ backgroundColor: color }}
                  className={`h-6 w-6 p-0 rounded-full border transition-transform hover:opacity-100 ${
                    formData.colorHex === color
                      ? "ring-2 ring-primary ring-offset-2 ring-offset-nx-surface scale-110"
                      : "border-nx-line opacity-80"
                  }`}
                />
              ))}
              <Input
                dir="ltr"
                value={formData.colorHex || ""}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, colorHex: e.target.value }))
                }
                placeholder="#hex"
                className="h-8 w-24 font-mono text-xs border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <Checkbox
              checked={formData.isActive}
              onCheckedChange={(checked) =>
                setFormData((prev) => ({ ...prev, isActive: !!checked }))
              }
            />
            <span className="text-xs font-medium text-nx-ink">{t("shiftTemplates.fields.isActive")}</span>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("shiftTemplates.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
            >
              {isSaving
                ? t("shiftTemplates.saving")
                : editingItem
                ? t("shiftTemplates.updateShift")
                : t("shiftTemplates.createShift")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
