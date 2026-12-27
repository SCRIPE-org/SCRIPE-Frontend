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
import { AlertCircle, ArrowRightCircle } from "lucide-react";
import { useCrmCurrency, type CrmEntitySearchItem } from "@modules/crm/shared";
import { useCrmWorkflowsStore } from "@modules/crm/types";
import type {
  CrmLead,
  ConvertLeadInput,
  ConvertLeadResult,
  DealKind,
  LinkContactToLeadInput,
} from "../../domain/entities/LeadEntity";
import {
  buildLeadConversionStageOptions,
  buildLeadQuickCreateDefaults,
} from "../utils/leadTransitionHelpers";
import { ConvertLeadFormFields } from "./ConvertLeadFormFields";
import { LeadVerificationStatusBanner } from "./LeadVerificationStatusBanner";

interface ConvertLeadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead: CrmLead | null;
  onLinkContactBeforeConvert?: (input: LinkContactToLeadInput) => Promise<CrmLead | null>;
  onSubmit: (input: ConvertLeadInput) => Promise<ConvertLeadResult | null>;
  isSubmitting?: boolean;
  submitError?: string | null;
}

/** Modal dialog for converting a qualified CRM Lead into a commercial Opportunity. */
export function ConvertLeadDialog({
  open,
  onOpenChange,
  lead,
  onLinkContactBeforeConvert,
  onSubmit,
  isSubmitting = false,
  submitError,
}: ConvertLeadDialogProps) {
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const { baseCurrency, defaultDealCurrency, getConversionPreview } = useCrmCurrency();
  const activeDealWorkflow = useCrmWorkflowsStore((s) => s.getActiveWorkflow("deal"));

  const conversionStageOptions = buildLeadConversionStageOptions(
    activeDealWorkflow,
    isRtl,
    t("crmLeads.conversion.contactRequiredSuffix"),
    t("crmLeads.conversion.initialStageSuffix"),
  );

  const defaultConversionStageKey = conversionStageOptions[0]?.key || "";
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState(0);
  const [currency, setCurrency] = useState(defaultDealCurrency || "SAR");
  const [targetStageKey, setTargetStageKey] = useState(defaultConversionStageKey);
  const [dealKind, setDealKind] = useState<DealKind>("NewBusiness");
  const [closeDate, setCloseDate] = useState("");
  const [rationale, setRationale] = useState("");
  const [accountContactId, setAccountContactId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [canonicalContactId, setCanonicalContactId] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [prevSyncKey, setPrevSyncKey] = useState("");

  const syncKey =
    open && lead ? `${lead.id}:${lead.rowVersion ?? ""}:${defaultConversionStageKey}` : "";
  if (syncKey && syncKey !== prevSyncKey && lead) {
    setPrevSyncKey(syncKey);
    setTitle(lead.title || `${lead.companyName || lead.fullName || "New"} Deal`);
    setAmount(lead.estimatedValue ?? 0);
    setCurrency(lead.currency || defaultDealCurrency || "SAR");
    setTargetStageKey(defaultConversionStageKey);
    setDealKind("NewBusiness");
    setCloseDate("");
    setRationale("");
    setAccountContactId(lead.organizationContactId ?? "");
    setAccountId(lead.accountId ?? "");
    setCanonicalContactId(lead.personContactId ?? "");
    setValidationError(null);
  } else if (!open && prevSyncKey !== "") {
    setPrevSyncKey("");
  }

  const conversionPreview = getConversionPreview(amount, currency);
  const dealKinds: { key: DealKind; label: string }[] = [
    { key: "NewBusiness", label: t("crmLeads.conversion.dealKinds.newBusiness") },
    { key: "Expansion", label: t("crmLeads.conversion.dealKinds.expansion") },
    { key: "Renewal", label: t("crmLeads.conversion.dealKinds.renewal") },
    { key: "Services", label: t("crmLeads.conversion.dealKinds.services") },
  ];

  const hasVerifiedOrAutoContact = Boolean(
    accountContactId ||
    accountId ||
    canonicalContactId ||
    lead?.verifiedContactId ||
    lead?.organizationContactId ||
    lead?.personContactId ||
    lead?.companyName?.trim() ||
    lead?.fullName?.trim() ||
    lead?.firstName?.trim(),
  );

  const selectedStageMeta = conversionStageOptions.find((s) => s.key === targetStageKey);
  const lacksContactForTargetStage = Boolean(
    selectedStageMeta?.requiresContact && !hasVerifiedOrAutoContact,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead) return;
    if (!title.trim()) {
      return setValidationError(t("crmLeads.conversion.titleRequired"));
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return setValidationError(t("crmLeads.conversion.amountRequired"));
    }
    if (lacksContactForTargetStage) {
      return setValidationError(t("crmLeads.conversion.contactRequiredForStage"));
    }
    setValidationError(null);

    let activeRowVersion = lead.rowVersion ?? "";
    const pickedNewLink =
      accountContactId !== (lead.organizationContactId ?? "") ||
      canonicalContactId !== (lead.personContactId ?? "") ||
      accountId !== (lead.accountId ?? "");
    if (
      pickedNewLink &&
      onLinkContactBeforeConvert &&
      (accountContactId || canonicalContactId || accountId)
    ) {
      const updatedLead = await onLinkContactBeforeConvert({
        leadId: lead.id,
        organizationContactId: accountContactId || undefined,
        personContactId: canonicalContactId || undefined,
        accountId: accountId || undefined,
        createMissingContacts: true,
        expectedRowVersion: activeRowVersion,
      });
      if (!updatedLead) return;
      activeRowVersion = updatedLead.rowVersion ?? activeRowVersion;
    }

    const result = await onSubmit({
      leadId: lead.id,
      opportunityTitle: title.trim(),
      estimatedAmount: amount,
      currencyCode: currency,
      targetStageKey,
      targetCloseDate: closeDate ? new Date(closeDate).toISOString() : undefined,
      dealKind,
      directCreateRationale: rationale.trim() || undefined,
      expectedRowVersion: activeRowVersion,
    });
    if (result) onOpenChange(false);
  };

  const isConvertible =
    lead?.status === "Qualified" || lead?.status === "New" || lead?.status === "Working";
  const isQualified = lead?.status === "Qualified";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-lg bg-nx-surface border-nx-line"
        dir={isRtl ? "rtl" : "ltr"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-nx-ink font-heading flex items-center gap-2">
              <ArrowRightCircle className="size-4 text-nx-accent" />
              <span>{t("crmLeads.conversion.dialogTitle")}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-nx-ink-2">
              {t("crmLeads.conversion.dialogDescription")}
            </DialogDescription>
          </DialogHeader>

          <LeadVerificationStatusBanner
            lead={lead}
            isConvertible={isConvertible}
            isQualified={isQualified}
            hasVerifiedOrAutoContact={hasVerifiedOrAutoContact}
            t={t}
          />

          {(submitError || validationError) && (
            <Alert variant="destructive" className="py-2 px-3">
              <AlertCircle className="size-4" />
              <AlertDescription className="text-xs">
                {submitError || validationError}
              </AlertDescription>
            </Alert>
          )}

          <ConvertLeadFormFields
            t={t}
            title={title}
            onTitleChange={setTitle}
            amount={amount}
            onAmountChange={setAmount}
            currency={currency}
            onCurrencyChange={setCurrency}
            baseCurrency={baseCurrency}
            conversionPreview={conversionPreview}
            closeDate={closeDate}
            onCloseDateChange={setCloseDate}
            targetStageKey={targetStageKey}
            onTargetStageKeyChange={setTargetStageKey}
            conversionStageOptions={conversionStageOptions}
            dealKind={dealKind}
            onDealKindChange={setDealKind}
            dealKinds={dealKinds}
            accountContactId={accountContactId}
            accountId={accountId}
            initialAccountLabel={
              lead?.organizationDisplayName || lead?.accountDisplayName || undefined
            }
            accountQuickCreateDefaults={buildLeadQuickCreateDefaults(lead, "account")}
            onAccountChange={(val: string, item?: CrmEntitySearchItem) => {
              setAccountContactId(val);
              setAccountId(item?.accountId || "");
            }}
            canonicalContactId={canonicalContactId}
            initialContactLabel={lead?.personDisplayName || undefined}
            contactQuickCreateDefaults={buildLeadQuickCreateDefaults(lead, "contact")}
            onContactChange={setCanonicalContactId}
            rationale={rationale}
            onRationaleChange={setRationale}
          />

          <DialogFooter className="pt-3 border-t border-nx-line gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="h-8 text-xs border-nx-line bg-nx-surface text-nx-ink"
            >
              {t("crmLeads.actions.cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting || !isConvertible}
              className="h-8 text-xs font-bold gap-1.5"
            >
              <ArrowRightCircle className="size-3.5" />
              <span>
                {isSubmitting
                  ? t("crmLeads.conversion.converting")
                  : t("crmLeads.conversion.convert")}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
