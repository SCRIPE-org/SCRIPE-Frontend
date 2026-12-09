"use client";

import React from "react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import type { EnrollmentSettlementMode } from "../../domain/entities/AcademyEnrollment";

interface AcademyEnrollmentSettlementFieldsProps {
  financeEnabled: boolean;
  settlementMode: EnrollmentSettlementMode;
  externalSettlementReference: string;
  onSettlementModeChange: (mode: EnrollmentSettlementMode) => void;
  onExternalReferenceChange: (value: string) => void;
  t: (key: string) => string;
}

/**
 * Capability-aware settlement mode selector and optional external receipt field
 * rendered inside the Academy enrollment creation dialog.
 */
export function AcademyEnrollmentSettlementFields({
  financeEnabled,
  settlementMode,
  externalSettlementReference,
  onSettlementModeChange,
  onExternalReferenceChange,
  t,
}: AcademyEnrollmentSettlementFieldsProps) {
  return (
    <div className="space-y-3 rounded-lg border border-nx-line bg-nx-raised/50 p-3">
      {!financeEnabled && (
        <Alert>
          <AlertDescription>
            {t("academyEnrollments.settlementFinanceUnavailableHint")}
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="enrollment-settlement-mode">
          {t("academyEnrollments.settlementModeLabel")}
        </Label>
        <Select
          value={settlementMode}
          onValueChange={(value) => onSettlementModeChange(value as EnrollmentSettlementMode)}
        >
          <SelectTrigger id="enrollment-settlement-mode">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {financeEnabled && (
              <SelectItem value="NativeFinance">
                {t("academyEnrollments.settlementNativeFinance")}
              </SelectItem>
            )}
            {!financeEnabled && (
              <SelectItem value="ExternalSettlement">
                {t("academyEnrollments.settlementExternal")}
              </SelectItem>
            )}
            <SelectItem value="FreeNonCommercial">
              {t("academyEnrollments.settlementFree")}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settlementMode === "ExternalSettlement" && (
        <div className="space-y-1.5">
          <Label htmlFor="enrollment-external-ref">
            {t("academyEnrollments.externalRefLabel")}
          </Label>
          <Input
            id="enrollment-external-ref"
            value={externalSettlementReference}
            onChange={(e) => onExternalReferenceChange(e.target.value)}
            placeholder={t("academyEnrollments.externalRefPlaceholder")}
            maxLength={200}
          />
        </div>
      )}
    </div>
  );
}
