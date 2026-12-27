"use client";

import type { CrmCustomFieldDefinition } from "@modules/crm/shared";
import type { CrmWorkflowTransition } from "./CrmWorkflowCanvas2D";

/** Counts configured required fields, flags, and catalog rules on a workflow transition. */
export function countTransitionRules(tr: CrmWorkflowTransition): number {
  let count = tr.requiredFields.length;
  if (tr.requireReason) count += 1;
  if (tr.requireNote) count += 1;
  if (tr.restrictToRoles && tr.restrictToRoles.length > 0) count += 1;
  if (tr.triggerDealConversion) count += 1;
  if (tr.autoCreateWorkTask) count += 1;
  if (tr.catalogRules && tr.catalogRules.length > 0) count += tr.catalogRules.length;
  return count;
}

/** Formats a system or custom exit-gate field key into a localized display label. */
export function formatExitFieldLabel(
  fieldKey: string,
  t: (k: string) => string,
  isAr: boolean,
  crmCustomFields: CrmCustomFieldDefinition[],
): string {
  if (fieldKey.startsWith("custom:")) {
    const cfKey = fieldKey.replace("custom:", "");
    const found = crmCustomFields.find((f) => f.key === cfKey);
    return found ? (isAr ? found.labelAr : found.labelEn) : cfKey;
  }
  const map: Record<string, string> = {
    canonicalContactId: t("crmWorkflows.pipelinesPage.exitFieldContactId"),
    contactId: t("crm.transitionDialog.contactLabel"),
    accountId: t("crm.transitionDialog.accountLabel"),
    ownerUserId: t("crm.transitionDialog.ownerUserLabel"),
    estimatedAmount: t("crmWorkflows.pipelinesPage.exitFieldEstimatedAmount"),
    discountPercent: t("crm.transitionDialog.discountPercentLabel"),
    nextStepSummary: t("crm.transitionDialog.nextStepSummaryLabel"),
    targetCloseDate: t("crmWorkflows.pipelinesPage.exitFieldTargetCloseDate"),
    primaryContactRole: t("crmWorkflows.pipelinesPage.exitFieldPrimaryContactRole"),
    solutionFitConfirmed: t("crmWorkflows.pipelinesPage.exitFieldSolutionFitConfirmed"),
    qualificationNotes: t("crmWorkflows.pipelinesPage.exitFieldQualificationNotes"),
    disqualificationReasonCode: t("crmWorkflows.pipelinesPage.exitFieldDisqualificationReasonCode"),
    leadPhoneOrEmail: t("crmWorkflows.pipelinesPage.exitFieldLeadPhoneOrEmail"),
    leadSource: t("crmWorkflows.pipelinesPage.exitFieldLeadSource"),
    leadBantNotes: t("crmWorkflows.pipelinesPage.exitFieldLeadBantNotes"),
    leadAccountOrContact: t("crmWorkflows.pipelinesPage.exitFieldLeadAccountOrContact"),
  };
  return map[fieldKey] ?? fieldKey;
}
