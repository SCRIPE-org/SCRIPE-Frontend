"use client";

import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { qk } from "@core/common/query-keys";
import { getCrmContainer } from "@modules/crm/di";
import { useCrmTenantScope, useSafeQueryClient } from "@modules/crm/shared";
import {
  getCustomFieldsExtension,
  normalizeCustomFieldValuesForSave,
} from "@core/crud/customFieldsExtension";
import type {
  OpportunityDetailResult,
  MoveOpportunityStageInput,
  CloseOpportunityInput,
  ReopenOpportunityInput,
  AssignOpportunityOwnerInput,
  PipelineDefinition,
  DealContactRole,
  CrmOpportunityApprovalDecision,
  RecordOpportunityApprovalInput,
} from "../../domain/entities/OpportunityEntity";
import {
  lookupOpportunityContactOptions,
  persistOpportunityContactRole,
} from "../utils/opportunityViewModelHelpers";

/** Detail ViewModel hook for Deal 360 powered by TanStack Query v5. */
export function useOpportunityDetailViewModel(opportunityId: string, enabled = true) {
  const safeQueryClient = useSafeQueryClient();
  const { tenantId, cacheScope: crmCacheScope, isScopeReady = true } = useCrmTenantScope();
  const cacheScope = crmCacheScope ?? tenantId;
  const [isAssignOwnerOpen, setIsAssignOwnerOpen] = useState(false);
  const [fulfillmentOverride, setFulfillmentOverride] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRecordingApproval, setIsRecordingApproval] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const detailQuery = useQuery<OpportunityDetailResult>(
    {
      queryKey: qk.crm.opportunityDetail(cacheScope, opportunityId),
      queryFn: () => getCrmContainer().opportunityRepository.getOpportunityById(opportunityId),
      enabled: enabled && isScopeReady && Boolean(opportunityId),
      staleTime: 30_000,
    },
    safeQueryClient,
  );

  const pipelineQuery = useQuery<PipelineDefinition[], Error, PipelineDefinition | null>(
    {
      queryKey: qk.crm.pipelines(cacheScope, "deal"),
      queryFn: async () => {
        const wfRepo = getCrmContainer().workflowRepository;
        return typeof wfRepo?.getPipelines === "function" ? wfRepo.getPipelines("deal") : [];
      },
      select: (pipes) => pipes.find((p) => p.isDefault) ?? pipes[0] ?? null,
      enabled: enabled && isScopeReady,
      staleTime: 60_000,
    },
    safeQueryClient,
  );

  const rolesQuery = useQuery<DealContactRole[]>(
    {
      queryKey: [...qk.crm.opportunityDetail(cacheScope, opportunityId), "roles"],
      queryFn: async () => {
        const repo = getCrmContainer().opportunityRepository;
        return typeof repo?.getContactRoles === "function"
          ? repo.getContactRoles(opportunityId)
          : [];
      },
      enabled: enabled && isScopeReady && Boolean(opportunityId),
      staleTime: 30_000,
    },
    safeQueryClient,
  );

  const approvalsQuery = useQuery<CrmOpportunityApprovalDecision[]>(
    {
      queryKey: [...qk.crm.opportunityDetail(cacheScope, opportunityId), "approvals"],
      queryFn: async () => {
        const repo = getCrmContainer().opportunityRepository;
        return typeof repo?.getApprovals === "function" ? repo.getApprovals(opportunityId) : [];
      },
      enabled: enabled && isScopeReady && Boolean(opportunityId),
      staleTime: 15_000,
    },
    safeQueryClient,
  );

  const fulfillmentQuery = useQuery<boolean>(
    {
      queryKey: qk.crm.activities(cacheScope, {
        opportunityId,
        activityKind: "FulfillmentRequested",
      }),
      queryFn: async () => {
        const actRepo = getCrmContainer().activityRepository;
        if (typeof actRepo?.getActivities !== "function") return false;
        const res = await actRepo.getActivities({
          opportunityId,
          activityKind: "FulfillmentRequested",
          page: 1,
          pageSize: 5,
        });
        return Boolean(
          (res.items && res.items.length > 0) || (res.totalCount && res.totalCount > 0),
        );
      },
      enabled: enabled && isScopeReady && Boolean(opportunityId),
      staleTime: 30_000,
    },
    safeQueryClient,
  );

  const invalidateDetail = useCallback(async () => {
    await safeQueryClient.invalidateQueries({
      queryKey: qk.crm.opportunityDetail(cacheScope, opportunityId),
    });
    await safeQueryClient.invalidateQueries({ queryKey: qk.crm.activities(cacheScope) });
    await safeQueryClient.invalidateQueries({ queryKey: qk.crm.opportunitiesList(cacheScope) });
  }, [cacheScope, opportunityId, safeQueryClient]);

  const runDetailMutation = useCallback(
    async (op: () => Promise<void>, fallbackError: string) => {
      setIsSubmitting(true);
      setSubmitError(null);
      try {
        await op();
        await invalidateDetail();
        setIsSubmitting(false);
        return true;
      } catch (err: unknown) {
        setIsSubmitting(false);
        setSubmitError(err instanceof Error ? err.message : fallbackError);
        return false;
      }
    },
    [invalidateDetail],
  );

  const handleMoveStage = (input: MoveOpportunityStageInput) =>
    runDetailMutation(async () => {
      await getCrmContainer().opportunityRepository.moveStage(input);
      if (input.customFieldValues && Object.keys(input.customFieldValues).length > 0) {
        try {
          const normalized = normalizeCustomFieldValuesForSave(input.customFieldValues);
          if (Object.keys(normalized).length > 0) {
            await getCustomFieldsExtension()?.saveValues(
              "crm.opportunity",
              input.opportunityId,
              normalized,
            );
          }
        } catch {
          /* non-blocking custom fields write */
        }
      }
    }, "Failed to move stage");

  const handleCloseOpportunity = (input: CloseOpportunityInput) =>
    runDetailMutation(
      () =>
        getCrmContainer()
          .opportunityRepository.closeOpportunity(input)
          .then(() => undefined),
      "Failed to close opportunity",
    );

  const handleReopenOpportunity = (input: ReopenOpportunityInput) =>
    runDetailMutation(
      () =>
        getCrmContainer()
          .opportunityRepository.reopenOpportunity(input)
          .then(() => undefined),
      "Failed to reopen opportunity",
    );

  const handleAssignOwner = (input: AssignOpportunityOwnerInput) =>
    runDetailMutation(
      () =>
        getCrmContainer()
          .opportunityRepository.assignOwner(input)
          .then(() => undefined),
      "Failed to assign owner",
    );

  const handleRequestFulfillment = async (): Promise<boolean> => {
    const opp = detailQuery.data?.opportunity;
    if (!opp) return false;
    setSubmitError(null);
    try {
      const actRepo = getCrmContainer().activityRepository;
      if (typeof actRepo?.createActivity !== "function") {
        setSubmitError("Activity repository is unavailable for fulfillment dispatch.");
        return false;
      }
      await actRepo.createActivity({
        activityKind: "FulfillmentRequested",
        summary: `HQ Commercial Fulfillment Handoff Requested: ${opp.title}`,
        bodyText: `Commercial deal (${opp.dealKind} - ${opp.currencyCode} ${opp.estimatedAmount ?? 0}) submitted for platform tenant provisioning & contract activation.`,
        opportunityId: opp.id,
        accountId: opp.accountId ?? undefined,
        containsPii: false,
      });
      setFulfillmentOverride(true);
      await invalidateDetail();
      return true;
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to dispatch HQ fulfillment handoff.",
      );
      return false;
    }
  };

  const handleAddContactRole = async (input: {
    canonicalContactId: string;
    contactName: string;
    stakeholderRole: DealContactRole["stakeholderRole"];
    isPrimary: boolean;
    influenceNotes?: string;
  }) => {
    const opp = detailQuery.data?.opportunity;
    if (!opp) return;
    setSubmitError(null);
    try {
      await persistOpportunityContactRole(getCrmContainer().opportunityRepository, opp.id, input);
      await invalidateDetail();
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Unable to add stakeholder role");
    }
  };

  const handleRemoveContactRole = async (roleId: string) => {
    const opp = detailQuery.data?.opportunity;
    if (!opp) return;
    setSubmitError(null);
    try {
      const repo = getCrmContainer().opportunityRepository;
      if (typeof repo?.removeContactRole === "function")
        await repo.removeContactRole(opp.id, roleId);
      await invalidateDetail();
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Unable to remove stakeholder role");
    }
  };

  const handleRecordApproval = async (input: RecordOpportunityApprovalInput): Promise<boolean> => {
    const repo = getCrmContainer().opportunityRepository;
    if (typeof repo?.recordApproval !== "function") {
      setSubmitError("Opportunity approvals repository is unavailable.");
      return false;
    }
    setIsRecordingApproval(true);
    setSubmitError(null);
    try {
      await repo.recordApproval(input);
      await invalidateDetail();
      setIsRecordingApproval(false);
      return true;
    } catch (err: unknown) {
      setIsRecordingApproval(false);
      setSubmitError(err instanceof Error ? err.message : "Failed to record commercial approval.");
      return false;
    }
  };

  return {
    loading: detailQuery.isLoading,
    error: detailQuery.error instanceof Error ? detailQuery.error.message : null,
    data: detailQuery.data ?? null,
    pipeline: pipelineQuery.data ?? null,
    contactRoles: rolesQuery.data ?? [],
    approvals: approvalsQuery.data ?? [],
    loadData: () => detailQuery.refetch().then(() => undefined),
    lookupContactOptions: (query?: string) =>
      lookupOpportunityContactOptions(getCrmContainer().accountRepository, query),
    isAssignOwnerOpen,
    setIsAssignOwnerOpen,
    fulfillmentRequested: fulfillmentOverride || Boolean(fulfillmentQuery.data),
    isSubmitting,
    isRecordingApproval,
    submitError,
    setSubmitError,
    handleMoveStage,
    handleCloseOpportunity,
    handleReopenOpportunity,
    handleAssignOwner,
    handleRequestFulfillment,
    handleAddContactRole,
    handleRemoveContactRole,
    handleRecordApproval,
  };
}
