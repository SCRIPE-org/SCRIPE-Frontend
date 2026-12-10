"use client";

import React from "react";
import { Button } from "@core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { preferredName } from "@modules/academy/shared";
import type { AcademyEnrollment } from "../../domain/entities/AcademyEnrollment";

interface AcademyEnrollmentExternalSettlementDialogProps {
  target: AcademyEnrollment | null;
  reference: string;
  notes: string;
  loading: boolean;
  language: string;
  direction: "ltr" | "rtl";
  onReferenceChange: (value: string) => void;
  onNotesChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => Promise<void>;
  t: (key: string) => string;
}

/**
 * Dialog for recording a verified external settlement reference on an Academy
 * enrollment without calling the Finance invoicing module.
 */
export function AcademyEnrollmentExternalSettlementDialog({
  target,
  reference,
  notes,
  loading,
  language,
  direction,
  onReferenceChange,
  onNotesChange,
  onClose,
  onSubmit,
  t,
}: AcademyEnrollmentExternalSettlementDialogProps) {
  return (
    <Dialog
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent dir={direction} className="max-w-md bg-nx-surface border-nx-line">
        <DialogHeader>
          <DialogTitle>{t("academyEnrollments.externalConfirmTitle")}</DialogTitle>
          <DialogDescription>
            {target
              ? preferredName(
                  target.athleteNameEn,
                  target.athleteNameAr,
                  language === "ar" ? "ar" : "en",
                )
              : t("academyEnrollments.externalConfirmDesc")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-xs text-nx-ink-2">{t("academyEnrollments.externalConfirmDesc")}</p>
          <div className="space-y-1.5">
            <Label htmlFor="enrollment-confirm-ext-ref">
              {t("academyEnrollments.externalRefLabel")}
            </Label>
            <Input
              id="enrollment-confirm-ext-ref"
              value={reference}
              onChange={(e) => onReferenceChange(e.target.value)}
              placeholder={t("academyEnrollments.externalRefPlaceholder")}
              maxLength={200}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="enrollment-confirm-ext-notes">
              {t("academyEnrollments.externalNotesLabel")}
            </Label>
            <Textarea
              id="enrollment-confirm-ext-notes"
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("academyEnrollments.cancel")}
          </Button>
          <Button
            type="button"
            loading={loading}
            disabled={!reference.trim()}
            onClick={() => void onSubmit()}
          >
            {t("academyEnrollments.actionConfirmExternal")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
