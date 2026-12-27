"use client";

import { useState, useCallback } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { getCrmContainer } from "@modules/crm/di";
import {
  useCrmWorkflowsStore,
  useCrmWorkflowGovernanceQuery,
  buildCrmWorkflowActorContext,
} from "@modules/crm/types";
import type {
  CrmLead,
  QualifyLeadInput,
  QualificationDecision,
  LinkContactToLeadInput,
  ConvertLeadInput,
  ConvertLeadResult,
  LeadStatus,
} from "../../domain/models/crm-lead.types";

import { stageKeyToLeadStatus, toLeadStageKey } from "../utils/leadTransitionHelpers";

const STANDARD_LEAD_STATUSES = new Set([
  "New",
  "Working",
  "Qualified",
  "Converted",
  "Disqualified",
]);

/** Manages lead qualification, contact linking, conversion, and stage-transition modals and handlers. */
export function useLeadWorkflowActions(
  items: CrmLead[],
  page: number,
  pageSize: number,
  search: string,
  statusFilter: LeadStatus | undefined,
  loadLeads: (
    page?: number,
    searchQuery?: string,
    status?: LeadStatus,
    size?: number,
  ) => Promise<void>,
  setStateItemsAndError: (items: CrmLead[], error: string | null) => void,
  setStateError: (error: string | null) => void,
  setIsSubmitting: (val: boolean) => void,
  setSubmitError: (val: string | null) => void,
) {
  const { t, language } = useI18n();
  const { crmRoles } = useCrmWorkflowGovernanceQuery();
  const [isQualifyOpen, setIsQualifyOpen] = useState(false);
  const [qualifyDefaultDecision, setQualifyDefaultDecision] =
    useState<QualificationDecision>("Qualified");
  const [isLinkContactOpen, setIsLinkContactOpen] = useState(false);
  const [isConvertOpen, setIsConvertOpen] = useState(false);
  const [activeLead, setActiveLead] = useState<CrmLead | null>(null);

  const handleSetIsQualifyOpen = useCallback(
    (open: boolean) => {
      setIsQualifyOpen(open);
      if (!open) {
        setSubmitError(null);
        setActiveLead(null);
      }
    },
    [setSubmitError],
  );

  const handleSetIsLinkContactOpen = useCallback(
    (open: boolean) => {
      setIsLinkContactOpen(open);
      if (!open) {
        setSubmitError(null);
        setActiveLead(null);
      }
    },
    [setSubmitError],
  );

  const handleSetIsConvertOpen = useCallback(
    (open: boolean) => {
      setIsConvertOpen(open);
      if (!open) {
        setSubmitError(null);
        setActiveLead(null);
      }
    },
    [setSubmitError],
  );

  const openQualifyDialog = useCallback(
    (lead: CrmLead, defaultDecision: QualificationDecision = "Qualified") => {
      setActiveLead(lead);
      setQualifyDefaultDecision(defaultDecision);
      setSubmitError(null);
      setIsQualifyOpen(true);
    },
    [setSubmitError],
  );

  const openLinkContactDialog = useCallback(
    (lead: CrmLead) => {
      setActiveLead(lead);
      setSubmitError(null);
      setIsLinkContactOpen(true);
    },
    [setSubmitError],
  );

  const openConvertDialog = useCallback(
    (lead: CrmLead) => {
      setActiveLead(lead);
      setSubmitError(null);
      setIsConvertOpen(true);
    },
    [setSubmitError],
  );

  const handleUpdateLeadStatus = useCallback(
    async (lead: CrmLead, newStatus: string): Promise<boolean> => {
      const fromKey = lead.stageKey || toLeadStageKey(lead.status);
      const toKey = toLeadStageKey(newStatus);
      const matchedStage = useCrmWorkflowsStore
        .getState()
        .getActiveWorkflow("lead")
        ?.stages?.find((s) => s.stageKey.toLowerCase() === toKey.toLowerCase());
      const resolvedStatus = stageKeyToLeadStatus(
        toKey,
        matchedStage?.labelEn || newStatus,
        lead.status,
      );
      if (lead.status === resolvedStatus && fromKey === toKey) return true;

      const actorCtx = buildCrmWorkflowActorContext({
        crmRoles,
        ownerUserId: lead.ownerUserId,
        fromStageKey: fromKey,
        toStageKey: toKey,
        estimatedAmount: lead.estimatedValue ?? null,
        locale: language === "ar" ? "ar" : "en",
      });
      const evalResult = useCrmWorkflowsStore
        .getState()
        .evaluateTransition("lead", fromKey, toKey, {
          ...actorCtx,
          hasVerifiedContact: Boolean(
            lead.organizationContactId || lead.personContactId || lead.verifiedContactId,
          ),
          canonicalContactId: lead.verifiedContactId || lead.organizationContactId || lead.personContactId || null,
          estimatedAmount: lead.estimatedValue ?? null,
          estimatedValue: lead.estimatedValue ?? null,
          targetCloseDate: null,
          disqualificationReason: lead.disqualificationReason ?? null,
          qualificationNotes:
            (lead as unknown as { qualificationNotes?: string }).qualificationNotes ?? null,
          fields: (lead as unknown as { customFields?: Record<string, unknown> }).customFields,
        });

      if (!evalResult.allowed) {
        const msg = evalResult.reason || t("crmLeads.detail.transitionBlockedTitle");
        setSubmitError(msg);
        setStateError(msg);
        return false;
      }

      const previousItems = items;
      setSubmitError(null);
      setStateItemsAndError(
        items.map((item) =>
          item.id === lead.id
            ? { ...item, status: resolvedStatus, statusName: resolvedStatus, stageKey: toKey }
            : item,
        ),
        null,
      );

      try {
        const container = getCrmContainer();
        const isCustomStage = !STANDARD_LEAD_STATUSES.has(resolvedStatus);
        if (
          typeof container.leadRepository.moveLeadStage === "function" &&
          (isCustomStage || evalResult.shouldTriggerDealConversion || lead.status !== "Converted")
        ) {
          const moved = await container.leadRepository.moveLeadStage({
            leadId: lead.id,
            targetStageKey: toKey,
            reason: "Kanban stage step transition",
            expectedRowVersion: lead.rowVersion,
          });
          if (evalResult.shouldTriggerDealConversion || moved?.triggerDealConversion) {
            openConvertDialog(moved ?? lead);
          }
        } else {
          await container.leadRepository.updateLead({
            leadId: lead.id,
            markWorking: resolvedStatus === "Working",
            targetStatus: (STANDARD_LEAD_STATUSES.has(resolvedStatus)
              ? resolvedStatus
              : "Working") as LeadStatus,
            expectedRowVersion: lead.rowVersion,
          });
          if (evalResult.shouldTriggerDealConversion) {
            openConvertDialog(lead);
          }
        }
        await loadLeads(page, search, statusFilter, pageSize);
        return true;
      } catch (err) {
        if (evalResult.shouldTriggerDealConversion) {
          openConvertDialog(lead);
          return false;
        }
        const errMsg = err instanceof Error ? err.message : "Failed to update lead status";
        setSubmitError(errMsg);
        setStateItemsAndError(previousItems, errMsg);
        return false;
      }
    },
    [
      crmRoles,
      items,
      language,
      page,
      pageSize,
      search,
      statusFilter,
      loadLeads,
      openConvertDialog,
      setStateError,
      setStateItemsAndError,
      setSubmitError,
      t,
    ],
  );

  const runDialogMutation = useCallback(
    async <T>(
      op: () => Promise<T>,
      closeDialog: () => void,
      fallbackError: string,
    ): Promise<T | null> => {
      setIsSubmitting(true);
      setSubmitError(null);
      try {
        const result = await op();
        setIsSubmitting(false);
        closeDialog();
        setActiveLead(null);
        loadLeads(page, search, statusFilter, pageSize);
        return result;
      } catch (err) {
        setIsSubmitting(false);
        setSubmitError(err instanceof Error ? err.message : fallbackError);
        return null;
      }
    },
    [loadLeads, page, pageSize, search, statusFilter, setIsSubmitting, setSubmitError],
  );

  const handleQualifyLead = useCallback(
    async (input: QualifyLeadInput): Promise<boolean> => {
      const res = await runDialogMutation(
        () => getCrmContainer().leadRepository.qualifyLead(input),
        () => setIsQualifyOpen(false),
        "Failed to qualify lead",
      );
      return res !== null;
    },
    [runDialogMutation],
  );

  const handleLinkContact = useCallback(
    async (input: LinkContactToLeadInput): Promise<boolean> => {
      const res = await runDialogMutation(
        () => getCrmContainer().leadRepository.linkContact(input),
        () => setIsLinkContactOpen(false),
        "Failed to link contact or organization",
      );
      return res !== null;
    },
    [runDialogMutation],
  );

  const handleConvertLead = useCallback(
    (input: ConvertLeadInput): Promise<ConvertLeadResult | null> =>
      runDialogMutation(
        () => getCrmContainer().leadRepository.convertLead(input),
        () => setIsConvertOpen(false),
        "Failed to convert lead",
      ),
    [runDialogMutation],
  );

  const lookupCandidateContacts = useCallback(
    async (query?: string, canonicalContactKind?: "Organization" | "Person") => {
      const container = getCrmContainer();
      return container.accountRepository.lookupCandidateContacts(query, canonicalContactKind);
    },
    [],
  );

  return {
    isQualifyOpen,
    qualifyDefaultDecision,
    isLinkContactOpen,
    isConvertOpen,
    activeLead,
    setActiveLead,
    setIsQualifyOpen: handleSetIsQualifyOpen,
    setIsLinkContactOpen: handleSetIsLinkContactOpen,
    setIsConvertOpen: handleSetIsConvertOpen,
    openQualifyDialog,
    openLinkContactDialog,
    openConvertDialog,
    handleUpdateLeadStatus,
    handleQualifyLead,
    handleLinkContact,
    handleConvertLead,
    lookupCandidateContacts,
  };
}
