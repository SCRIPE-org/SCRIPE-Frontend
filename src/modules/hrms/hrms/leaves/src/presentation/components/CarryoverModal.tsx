"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { useI18n } from "@core/providers/i18n-provider";
import type { ExecuteCarryoverRequest } from "../../domain/interfaces/ILeaveService";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onExecute: (payload: ExecuteCarryoverRequest) => void;
  isLoading: boolean;
  currentYear: number;
}

export function CarryoverModal({
  isOpen,
  onClose,
  onExecute,
  isLoading,
  currentYear,
}: Props) {
  const { t } = useI18n();

  const [fromYear, setFromYear] = useState<number>(currentYear - 1);
  const [toYear, setToYear] = useState<number>(currentYear);
  const [maxCarryoverCap, setMaxCarryoverCap] = useState<string>("15");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromYear >= toYear) return;

    onExecute({
      fromYear,
      toYear,
      maxCarryoverCap: maxCarryoverCap ? parseFloat(maxCarryoverCap) : undefined,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="border-nx-line bg-nx-surface text-nx-ink sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-nx-ink">
            {t("leaves.modals.carryover.title")}
          </DialogTitle>
          <p className="text-xs text-nx-ink-3">
            {t("leaves.modals.carryover.description")}
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-nx-ink-2">
                {t("leaves.modals.carryover.fromYear")}
              </Label>
              <Input
                type="number"
                value={fromYear}
                onChange={(e) => setFromYear(parseInt(e.target.value, 10))}
                className="border-nx-line bg-nx-surface text-nx-ink text-sm font-mono"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-nx-ink-2">
                {t("leaves.modals.carryover.toYear")}
              </Label>
              <Input
                type="number"
                value={toYear}
                onChange={(e) => setToYear(parseInt(e.target.value, 10))}
                className="border-nx-line bg-nx-surface text-nx-ink text-sm font-mono"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-nx-ink-2">
              {t("leaves.modals.carryover.maxCap")}
            </Label>
            <Input
              type="number"
              step="0.5"
              min="0"
              value={maxCarryoverCap}
              onChange={(e) => setMaxCarryoverCap(e.target.value)}
              placeholder="15"
              className="border-nx-line bg-nx-surface text-nx-ink text-sm font-mono"
            />
            <p className="text-[11px] text-nx-ink-3">
              {t("leaves.modals.carryover.capHint")}
            </p>
          </div>

          <div className="rounded-lg border border-warning/20 bg-warning/5 p-3 text-xs text-warning space-y-1">
            <p className="font-semibold">{t("leaves.modals.carryover.warningTitle")}</p>
            <p className="text-[11px] text-nx-ink-2">
              {t("leaves.modals.carryover.warningBody")}
            </p>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-nx-line">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="border-nx-line text-xs text-nx-ink hover:bg-nx-raised"
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isLoading || fromYear >= toYear}
              className="bg-primary text-nx-on-fill text-xs font-semibold hover:bg-primary/90"
            >
              {isLoading ? t("common.loading") : t("leaves.actions.executeCarryover")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
