"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock, Info } from "lucide-react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import type { Booking360Reservation } from "../../domain/entities/Booking360";

interface BookingExternalSettlementCardProps {
  reservation: Booking360Reservation;
  financeEnabled: boolean;
  canConfirm: boolean;
  submitting: boolean;
  onConfirmExternalSettlement: (reference: string, notes?: string) => Promise<boolean>;
  t: (key: string, values?: Record<string, string | number>) => string;
}

/**
 * Displays non-native commercial settlement status (`FreeNonCommercial`, `ExternalSettlement`,
 * or disabled Finance fallback) and renders explicit external reference confirmation controls.
 */
export function BookingExternalSettlementCard({
  reservation,
  financeEnabled,
  canConfirm,
  submitting,
  onConfirmExternalSettlement,
  t,
}: BookingExternalSettlementCardProps) {
  const [reference, setReference] = useState(reservation.externalSettlementReference ?? "");
  const [notes, setNotes] = useState("");

  const mode = reservation.settlementMode ?? "NativeFinance";
  const extStatus = reservation.externalSettlementStatus ?? "NotApplicable";
  const isConfirmedStatus = ["Confirmed", "CheckedIn", "Completed"].includes(reservation.status);
  const canConfirmExternal =
    mode === "ExternalSettlement" &&
    extStatus === "PendingExternalReference" &&
    isConfirmedStatus &&
    canConfirm;

  if (mode === "FreeNonCommercial") {
    return (
      <div className="space-y-2" data-testid="booking-settlement-free">
        <Badge variant="secondary">{t("booking360.settlement.freeNonCommercial")}</Badge>
        <p className="text-xs text-nx-ink-2">{t("booking360.paymentStatus.FreeNonCommercial")}</p>
      </div>
    );
  }

  if (mode === "ExternalSettlement") {
    const isVerified = extStatus === "ExternallyConfirmed";
    return (
      <div className="space-y-3" data-testid="booking-settlement-external">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="outline">{t("booking360.settlement.externalSettlement")}</Badge>
          {isVerified ? (
            <Badge className="border border-success/30 bg-success/10 text-success">
              <CheckCircle2 className="me-1 size-3.5" aria-hidden="true" />
              {t("booking360.paymentStatus.ExternallyConfirmed")}
            </Badge>
          ) : (
            <Badge className="border border-warning/30 bg-warning/10 text-warning">
              <Clock className="me-1 size-3.5" aria-hidden="true" />
              {t("booking360.paymentStatus.PendingExternalReference")}
            </Badge>
          )}
        </div>

        <Alert variant={isVerified ? "info" : "warning"}>
          <AlertDescription className="text-xs">
            {isVerified
              ? t("booking360.settlement.externalConfirmedNotice", {
                  reference: reservation.externalSettlementReference ?? "—",
                })
              : t("booking360.settlement.externalPendingNotice")}
          </AlertDescription>
        </Alert>

        {canConfirmExternal && (
          <div className="space-y-2.5 rounded-nx-md border border-nx-line bg-nx-raised p-3">
            <div className="space-y-1">
              <Label htmlFor="booking-ext-ref" className="text-xs">
                {t("booking360.settlement.referenceLabel")}
              </Label>
              <Input
                id="booking-ext-ref"
                data-testid="booking-external-ref-input"
                maxLength={200}
                value={reference}
                disabled={submitting}
                placeholder={t("booking360.settlement.referencePlaceholder")}
                onChange={(e) => setReference(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="booking-ext-notes" className="text-xs">
                {t("booking360.settlement.notesLabel")}
              </Label>
              <Textarea
                id="booking-ext-notes"
                maxLength={500}
                rows={2}
                value={notes}
                disabled={submitting}
                placeholder={t("booking360.settlement.notesPlaceholder")}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <Button
              type="button"
              size="sm"
              data-testid="booking-confirm-external-btn"
              loading={submitting}
              disabled={submitting || !reference.trim()}
              onClick={async () => {
                const ok = await onConfirmExternalSettlement(
                  reference.trim(),
                  notes.trim() || undefined,
                );
                if (ok) {
                  setNotes("");
                }
              }}
            >
              {submitting
                ? t("booking360.settlement.confirming")
                : t("booking360.settlement.confirmAction")}
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (!financeEnabled) {
    return (
      <Alert variant="info" data-testid="booking-finance-disabled-notice">
        <Info className="size-4" aria-hidden="true" />
        <AlertDescription className="text-xs">
          {t("booking360.settlement.financeDisabledNotice")}
        </AlertDescription>
      </Alert>
    );
  }

  return null;
}
