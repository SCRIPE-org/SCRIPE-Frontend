"use client";

import React from "react";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { AlertTriangle, Building2 } from "lucide-react";
import { CustomFieldsSection } from "@core/crud/customFieldsExtension";
import { CrmEntitySearchSelect, type CrmEntitySearchItem } from "@modules/crm/shared";
import type { CreateOpportunityInput, DealKind } from "../../domain/entities/OpportunityEntity";

/** Lookup option representing a Contacts organization/account for an Opportunity. */
export interface OpportunityContactOption {
  canonicalContactId: string;
  accountId?: string;
  label: string;
  subtitle?: string;
}

/** Selectable initial pipeline stage option when creating an Opportunity. */
export interface OpportunityStageOption {
  stageKey: string;
  labelEn: string;
  labelAr?: string | null;
  requiresContact?: boolean;
}

/** Props for `CreateOpportunityContactStageFields`. */
export interface CreateOpportunityContactStageFieldsProps {
  t: (key: string, params?: Record<string, any>) => string;
  isRtl: boolean;
  formData: CreateOpportunityInput;
  onChangeFormData: React.Dispatch<React.SetStateAction<CreateOpportunityInput>>;
  stageOptions: OpportunityStageOption[];
  selectedContactLabel?: string;
  onSelectContact: (val: string, selectedItem?: CrmEntitySearchItem) => void;
  isProposalOrLater: boolean;
  errors: Record<string, string>;
  customFieldValues: Record<string, unknown>;
  onCustomFieldChange: (key: string, val: unknown) => void;
  isSubmitting: boolean;
}

/** Contact linkage, stage selection, and custom field controls inside `CreateOpportunityDialog`. */
export function CreateOpportunityContactStageFields({
  t,
  isRtl,
  formData,
  onChangeFormData,
  stageOptions,
  selectedContactLabel,
  onSelectContact,
  isProposalOrLater,
  errors,
  customFieldValues,
  onCustomFieldChange,
  isSubmitting,
}: CreateOpportunityContactStageFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="opp-stage">{t("crmOpportunities.dialogs.create.stageLabel")}</Label>
          <Select
            value={formData.targetStageKey}
            onValueChange={(val) => onChangeFormData((prev) => ({ ...prev, targetStageKey: val }))}
          >
            <SelectTrigger id="opp-stage">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {stageOptions.map((st) => (
                <SelectItem key={st.stageKey} value={st.stageKey}>
                  {isRtl && st.labelAr ? st.labelAr : st.labelEn}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="opp-deal-kind">
            {t("crmOpportunities.dialogs.create.dealKindLabel")}
          </Label>
          <Select
            value={formData.dealKind}
            onValueChange={(val) =>
              onChangeFormData((prev) => ({ ...prev, dealKind: val as DealKind }))
            }
          >
            <SelectTrigger id="opp-deal-kind">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="NewBusiness">
                {t("crmOpportunities.dealKind.newBusiness")}
              </SelectItem>
              <SelectItem value="Expansion">{t("crmOpportunities.dealKind.expansion")}</SelectItem>
              <SelectItem value="Renewal">{t("crmOpportunities.dealKind.renewal")}</SelectItem>
              <SelectItem value="Services">{t("crmOpportunities.dealKind.services")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="opp-contact-id" className="flex items-center gap-1.5">
          <Building2 className="size-3.5 text-nx-accent" />
          <span>{t("crmOpportunities.dialogs.create.contactIdLabel")}</span>
          {isProposalOrLater && <span className="text-destructive">*</span>}
        </Label>
        <CrmEntitySearchSelect
          id="opp-contact-id"
          data-testid="create-opp-contact-select"
          entityKind="canonicalContact"
          value={formData.canonicalContactId || ""}
          initialLabel={selectedContactLabel || undefined}
          onChange={onSelectContact}
          placeholder={t("crmOpportunities.dialogs.create.contactIdPlaceholder")}
          enableQuickCreate
          quickCreateDefaultKind="account"
          allowClear
        />
        {errors.canonicalContactId && <p className="text-xs text-destructive">{errors.canonicalContactId}</p>}
        {isProposalOrLater && !formData.canonicalContactId && (
          <p className="text-xs text-nx-warning-strong flex items-center gap-1 mt-1">
            <AlertTriangle className="size-3" />
            {t("crmOpportunities.dialogs.create.contactRequiredHint", {
              defaultValue:
                "Advancing to Proposal or Negotiation requires a linked Account or Contact.",
            })}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="opp-close-date">
          {t("crmOpportunities.dialogs.create.closeDateLabel")}
        </Label>
        <Input
          id="opp-close-date"
          type="date"
          value={formData.targetCloseDate || ""}
          onChange={(e) =>
            onChangeFormData((prev) => ({ ...prev, targetCloseDate: e.target.value }))
          }
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="opp-rationale">{t("crmOpportunities.dialogs.create.rationaleLabel")}</Label>
        <Textarea
          id="opp-rationale"
          placeholder={t("crmOpportunities.dialogs.create.rationalePlaceholder")}
          value={formData.directCreateRationale || ""}
          onChange={(e) =>
            onChangeFormData((prev) => ({ ...prev, directCreateRationale: e.target.value }))
          }
          rows={2}
        />
      </div>

      <CustomFieldsSection
        entityTypeKey="crm.opportunity"
        entityDisplayName={t("crmOpportunities.title") || "Commercial Opportunity"}
        values={customFieldValues}
        onChange={onCustomFieldChange}
        disabled={isSubmitting}
      />
    </>
  );
}
