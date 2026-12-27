"use client";

import { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Alert, AlertDescription } from "@core/ui/alert";
import { AlertCircle } from "lucide-react";
import { useCrmCurrency, type CrmEntitySearchItem } from "@modules/crm/shared";
import { useCrmWorkflowsStore } from "@modules/crm/types";
import type { CreateOpportunityInput } from "../../domain/entities/OpportunityEntity";
import {
  CreateOpportunityContactStageFields,
  type OpportunityContactOption,
  type OpportunityStageOption,
} from "./CreateOpportunityContactStageFields";
import { CreateOpportunityTitleAmountFields } from "./CreateOpportunityTitleAmountFields";
import { OpportunityConversionPreviewBanner } from "./OpportunityConversionPreviewBanner";

/** Re-exported contact lookup option type for opportunity creation forms. */
export type { OpportunityContactOption };

/** Props for `CreateOpportunityDialog`. */
export interface CreateOpportunityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: CreateOpportunityInput) => Promise<boolean>;
  onLookupContacts?: (search?: string) => Promise<OpportunityContactOption[]>;
  initialAccountId?: string;
  initialContactId?: string;
  initialContactLabel?: string;
  initialStageKey?: string;
  isSubmitting?: boolean;
  submitError?: string | null;
}

/** Modal dialog for creating a new commercial Opportunity with contact and currency preview. */
export function CreateOpportunityDialog({
  open,
  onOpenChange,
  onSubmit,
  initialAccountId,
  initialContactId,
  initialContactLabel,
  initialStageKey,
  isSubmitting = false,
  submitError,
}: CreateOpportunityDialogProps) {
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const { baseCurrency, defaultDealCurrency, getConversionPreview } = useCrmCurrency();
  const activeDealWorkflow = useCrmWorkflowsStore((s) => s.getActiveWorkflow("deal"));

  const stageOptions: OpportunityStageOption[] = (activeDealWorkflow?.stages ?? [])
    .filter((s) => s.category !== "done" && s.category !== "lost")
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => ({
      stageKey: s.stageKey,
      labelEn: s.labelEn,
      labelAr: s.labelAr,
      requiresContact: Boolean(s.requiresVerifiedContact || s.requiredExitFields?.includes("canonicalContactId")),
    }));
  const defaultStageKey = stageOptions[0]?.stageKey || "default.discovery";

  const [formData, setFormData] = useState<CreateOpportunityInput>({
    title: "",
    estimatedAmount: 0,
    currencyCode: defaultDealCurrency || baseCurrency || "SAR",
    targetStageKey: defaultStageKey,
    targetCloseDate: "",
    dealKind: "NewBusiness",
    directCreateRationale: "",
    canonicalContactId: initialContactId || "",
    accountId: initialAccountId || "",
  });

  const [selectedContactLabel, setSelectedContactLabel] = useState(initialContactLabel || "");
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [prevOpenSyncKey, setPrevOpenSyncKey] = useState("");

  const syncKey = open
    ? `${defaultStageKey}:${initialStageKey ?? ""}:${defaultDealCurrency}:${baseCurrency}:${initialAccountId ?? ""}:${initialContactId ?? ""}:${initialContactLabel ?? ""}`
    : "";
  if (syncKey && syncKey !== prevOpenSyncKey) {
    setPrevOpenSyncKey(syncKey);
    const requestedStage =
      initialStageKey && stageOptions.some((s) => s.stageKey === initialStageKey)
        ? initialStageKey
        : undefined;
    const hasStage = stageOptions.some((s) => s.stageKey === formData.targetStageKey);
    setFormData((prev) => ({
      ...prev,
      currencyCode: prev.currencyCode || defaultDealCurrency || baseCurrency || "SAR",
      targetStageKey: requestedStage ?? (hasStage ? prev.targetStageKey : defaultStageKey),
      canonicalContactId: initialContactId || prev.canonicalContactId || "",
      accountId: initialAccountId || prev.accountId || "",
    }));
    if (initialContactLabel) setSelectedContactLabel(initialContactLabel);
  } else if (!open && prevOpenSyncKey !== "") {
    setPrevOpenSyncKey("");
  }

  const selectedStage = stageOptions.find((s) => s.stageKey === formData.targetStageKey);
  const isStageContactRequired = Boolean(
    selectedStage?.requiresContact ||
    formData.targetStageKey === "default.proposal" ||
    formData.targetStageKey === "default.negotiation",
  );

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!formData.title?.trim()) errs.title = t("crmOpportunities.dialogs.create.titleRequired");
    if (
      formData.estimatedAmount == null ||
      isNaN(formData.estimatedAmount) ||
      formData.estimatedAmount < 0
    ) {
      errs.estimatedAmount = t("crmOpportunities.dialogs.create.amountRequired");
    }
    if (isStageContactRequired && !formData.canonicalContactId?.trim() && !formData.accountId?.trim()) {
      errs.canonicalContactId = t("crmOpportunities.dialogs.create.contactRequiredError");
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSelectContact = (selectedContactId: string, item?: CrmEntitySearchItem) => {
    if (!selectedContactId) {
      setSelectedContactLabel("");
      setFormData((prev) => ({ ...prev, canonicalContactId: "", accountId: "" }));
      return;
    }
    setSelectedContactLabel(item ? (isRtl && item.labelAr ? item.labelAr : item.label) : "");
    setFormData((prev) => ({
      ...prev,
      canonicalContactId: item?.canonicalContactId || selectedContactId,
      accountId: item?.accountId || undefined,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload: CreateOpportunityInput = {
      title: formData.title.trim(),
      estimatedAmount: Number(formData.estimatedAmount),
      currencyCode:
        formData.currencyCode?.trim().toUpperCase() || defaultDealCurrency || baseCurrency || "SAR",
      targetStageKey: formData.targetStageKey || defaultStageKey,
      targetCloseDate: formData.targetCloseDate
        ? new Date(formData.targetCloseDate).toISOString()
        : undefined,
      dealKind: formData.dealKind || "NewBusiness",
      directCreateRationale: formData.directCreateRationale?.trim() || undefined,
      canonicalContactId: formData.canonicalContactId?.trim() || undefined,
      accountId: formData.accountId?.trim() || undefined,
      customFieldValues,
    };

    const success = await onSubmit(payload);
    if (success) {
      onOpenChange(false);
      setFormData({
        title: "",
        estimatedAmount: 0,
        currencyCode: defaultDealCurrency || baseCurrency || "SAR",
        targetStageKey: defaultStageKey,
        targetCloseDate: "",
        dealKind: "NewBusiness",
        directCreateRationale: "",
        canonicalContactId: "",
        accountId: "",
      });
      setSelectedContactLabel("");
      setCustomFieldValues({});
      setErrors({});
    }
  };

  const isProposalOrLater = isStageContactRequired;
  const preview = getConversionPreview(formData.estimatedAmount || 0, formData.currencyCode);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto" dir={isRtl ? "rtl" : "ltr"}>
        <DialogHeader>
          <DialogTitle>{t("crmOpportunities.dialogs.create.title")}</DialogTitle>
          <DialogDescription>{t("crmOpportunities.dialogs.create.description")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {submitError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}

          <CreateOpportunityTitleAmountFields
            t={t}
            formData={formData}
            defaultDealCurrency={defaultDealCurrency || "SAR"}
            errors={errors}
            onChangeFormData={setFormData}
          />

          {preview.isDifferentCurrency && (
            <OpportunityConversionPreviewBanner
              baseCurrency={preview.baseCurrency}
              formattedConverted={preview.formattedConverted}
              rateSummary={preview.rateSummary}
              label={t("crmOpportunities.dialogs.create.autoConvertedToBase")}
            />
          )}

          <CreateOpportunityContactStageFields
            t={t}
            isRtl={isRtl}
            formData={formData}
            onChangeFormData={setFormData}
            stageOptions={stageOptions}
            selectedContactLabel={selectedContactLabel}
            onSelectContact={handleSelectContact}
            isProposalOrLater={isProposalOrLater}
            errors={errors}
            customFieldValues={customFieldValues}
            onCustomFieldChange={(key, val) =>
              setCustomFieldValues((prev) => ({ ...prev, [key]: val }))
            }
            isSubmitting={isSubmitting}
          />

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {t("crmOpportunities.actions.cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? t("crmOpportunities.actions.saving")
                : t("crmOpportunities.dialogs.create.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
