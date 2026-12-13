"use client";

import { useState } from "react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { GenericForm, type FieldConfig } from "@core/ui/forms/generic-form";
import { useI18n } from "@core/providers/i18n-provider";
import type { AccountingPeriod, AccountingPeriodInput } from "../../domain/entities/AccountingPeriod";

interface Props {
  legalEntityId: string;
  period?: AccountingPeriod;
  onSubmit: (input: AccountingPeriodInput) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

/** Form for creating or editing an open fiscal accounting period. */
export function AccountingPeriodForm({
  legalEntityId,
  period,
  onSubmit,
  onCancel,
  isLoading,
}: Props) {
  const { t } = useI18n();
  const [formError, setFormError] = useState<string | null>(null);
  const [currentYear] = useState(() => new Date().getFullYear());

  const fields: FieldConfig[] = [
    { name: "code", label: t("financePeriods.code"), type: "text", required: true, maxLength: 32 },
    { name: "nameEn", label: t("financePeriods.nameEn"), type: "text", required: true, maxLength: 200 },
    { name: "nameAr", label: t("financePeriods.nameAr"), type: "text", required: true, maxLength: 200 },
    { name: "fiscalYear", label: t("financePeriods.fiscalYear"), type: "number", required: true, min: 1900, max: 2999 },
    { name: "periodNumber", label: t("financePeriods.periodNumber"), type: "number", required: true, min: 1, max: 24 },
    { name: "startDate", label: t("financePeriods.startDate"), type: "date", required: true },
    { name: "endDate", label: t("financePeriods.endDate"), type: "date", required: true },
  ];

  return (
    <div className="space-y-3">
      {formError && (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}
      <GenericForm
        fields={fields}
        initialValues={{
          code: period?.code ?? `${currentYear}-01`,
          nameEn: period?.nameEn ?? "",
          nameAr: period?.nameAr ?? "",
          fiscalYear: period?.fiscalYear ?? currentYear,
          periodNumber: period?.periodNumber ?? 1,
          startDate: period?.startDate ?? `${currentYear}-01-01`,
          endDate: period?.endDate ?? `${currentYear}-01-31`,
        }}
        isLoading={isLoading}
        onCancel={onCancel}
        onSubmit={async (data) => {
          setFormError(null);
          const fiscalYear = Number(data.fiscalYear);
          const periodNumber = Number(data.periodNumber);
          const startDate = String(data.startDate ?? "").trim().slice(0, 10);
          const endDate = String(data.endDate ?? "").trim().slice(0, 10);
          if (fiscalYear < 1900 || fiscalYear > 2999) {
            setFormError(t("financePeriods.fiscalYearRange"));
            return;
          }
          if (periodNumber < 1 || periodNumber > 24) {
            setFormError(t("financePeriods.periodNumberRange"));
            return;
          }
          if (!startDate || !endDate || endDate < startDate) {
            setFormError(t("financePeriods.dateRangeInvalid"));
            return;
          }
          try {
            await onSubmit({
              legalEntityId,
              code: String(data.code).trim(),
              nameEn: String(data.nameEn).trim(),
              nameAr: String(data.nameAr).trim(),
              fiscalYear,
              periodNumber,
              startDate,
              endDate,
              rowVersion: period?.rowVersion ?? 0,
            });
          } catch (err) {
            setFormError(err instanceof Error && err.message ? err.message : t("financePeriods.actionError"));
          }
        }}
      />
    </div>
  );
}
