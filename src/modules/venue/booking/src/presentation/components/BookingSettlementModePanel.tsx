"use client";

import React from "react";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import type { CommercialSettlementMode } from "../../domain/entities/Booking";

interface BookingSettlementModePanelProps {
  t: (key: string, values?: Record<string, string | number>) => string;
  financeEnabled: boolean;
  catalogPricingEnabled: boolean;
  settlementMode: CommercialSettlementMode;
  externalSettlementReference: string;
  disabled?: boolean;
  onSettlementModeChange: (mode: CommercialSettlementMode) => void;
  onExternalSettlementReferenceChange: (ref: string) => void;
}

/**
 * Capability-aware Commercial Settlement Mode picker for booking confirmation.
 * Hides NativeFinance when `Finance.Enabled` is false and surfaces `FreeNonCommercial`
 * when `CatalogPricing.Enabled` is false.
 */
export function BookingSettlementModePanel({
  t,
  financeEnabled,
  catalogPricingEnabled,
  settlementMode,
  externalSettlementReference,
  disabled = false,
  onSettlementModeChange,
  onExternalSettlementReferenceChange,
}: BookingSettlementModePanelProps) {
  return (
    <div className="border-nx-line space-y-3 rounded-xl border bg-nx-raised p-4">
      <div className="space-y-1.5">
        <Label htmlFor="booking-settlement-mode">{t("booking.settlement.modeLabel")}</Label>
        <Select
          value={settlementMode}
          disabled={disabled}
          onValueChange={(val) => onSettlementModeChange(val as CommercialSettlementMode)}
        >
          <SelectTrigger
            id="booking-settlement-mode"
            data-testid="booking-settlement-mode-select"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {financeEnabled && (
              <SelectItem value="NativeFinance">
                {t("booking.settlement.nativeFinance")}
              </SelectItem>
            )}
            {!financeEnabled && (
              <SelectItem value="ExternalSettlement">
                {t("booking.settlement.externalSettlement")}
              </SelectItem>
            )}
            {!catalogPricingEnabled && (
              <SelectItem value="FreeNonCommercial">
                {t("booking.settlement.freeNonCommercial")}
              </SelectItem>
            )}
          </SelectContent>
        </Select>
      </div>

      {settlementMode === "ExternalSettlement" && (
        <div className="space-y-1.5">
          <Label htmlFor="booking-ext-settlement-ref">
            {t("booking.settlement.referenceLabel")}
          </Label>
          <Input
            id="booking-ext-settlement-ref"
            data-testid="booking-confirm-ext-ref-input"
            maxLength={200}
            value={externalSettlementReference}
            disabled={disabled}
            placeholder={t("booking.settlement.referencePlaceholder")}
            onChange={(e) => onExternalSettlementReferenceChange(e.target.value)}
          />
        </div>
      )}
    </div>
  );
}
