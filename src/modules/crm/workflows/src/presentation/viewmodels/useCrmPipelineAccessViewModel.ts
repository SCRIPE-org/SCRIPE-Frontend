"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { qk } from "@core/common/query-keys";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { getCrmContainer } from "@modules/crm/di";
import { useCrmTenantScope, useSafeQueryClient } from "@modules/crm/shared";
import type { CrmWorkflowDefinition } from "../../domain/constants/crmWorkflowDefaults";
import type {
  CrmPipelineAccessLevel,
  CrmPipelineAccessMode,
  CrmPipelineAccessPrincipalKind,
} from "../../domain/models/crm-workflow.types";
import { useCrmWorkflowsStore } from "../stores/useCrmWorkflowsStore";

/** ViewModel managing CRM pipeline access mode (`Standard` / `Restricted`) and ACL entries. */
export function useCrmPipelineAccessViewModel(
  workflow: CrmWorkflowDefinition | null,
  open: boolean,
) {
  const { t } = useI18n();
  const { tenantId } = useCrmTenantScope();
  const queryClient = useSafeQueryClient();
  const { success: showSuccess, error: showError } = useEnhancedToast();
  const saveWorkflowAndSync = useCrmWorkflowsStore((s) => s.saveWorkflowAndSync);

  const [principalKind, setPrincipalKind] = useState<CrmPipelineAccessPrincipalKind>("User");
  const [principalId, setPrincipalId] = useState<string>("");
  const [principalLabel, setPrincipalLabel] = useState<string>("");
  const [accessLevel, setAccessLevel] = useState<CrmPipelineAccessLevel>("Participant");
  const [accessMode, setAccessMode] = useState<CrmPipelineAccessMode>(
    workflow?.accessMode ?? "Standard",
  );
  const [isUpdatingMode, setIsUpdatingMode] = useState(false);

  const pipelineId = workflow?.backendPipelineId || workflow?.id || "";
  const aclQueryKey = ["crm", "pipeline-access", tenantId, pipelineId] as const;

  const accessQuery = useQuery(
    {
      queryKey: aclQueryKey,
      queryFn: () => getCrmContainer().workflowRepository.getPipelineAccess(pipelineId),
      enabled: Boolean(open && pipelineId),
      staleTime: 30_000,
    },
    queryClient,
  );

  const grantMutation = useMutation(
    {
      mutationFn: async () => {
        if (!pipelineId || !principalId) {
          throw new Error(t("crmWorkflows.pipelinesPage.accessControl.principalRequiredError"));
        }
        return getCrmContainer().workflowRepository.upsertPipelineAccess(pipelineId, {
          principalKind,
          principalId,
          accessLevel,
        });
      },
      onSuccess: async () => {
        setPrincipalId("");
        setPrincipalLabel("");
        await queryClient.invalidateQueries({ queryKey: aclQueryKey });
        showSuccess(t("crmWorkflows.pipelinesPage.accessControl.grantSavedToast"));
      },
      onError: (err: unknown) => {
        showError(
          err instanceof Error
            ? err.message
            : t("crmWorkflows.pipelinesPage.accessControl.grantFailedError"),
        );
      },
    },
    queryClient,
  );

  const revokeMutation = useMutation(
    {
      mutationFn: async (entryId: string) =>
        getCrmContainer().workflowRepository.revokePipelineAccess(pipelineId, entryId),
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: aclQueryKey });
        showSuccess(t("crmWorkflows.pipelinesPage.accessControl.grantRevokedToast"));
      },
      onError: (err: unknown) => {
        showError(
          err instanceof Error
            ? err.message
            : t("crmWorkflows.pipelinesPage.accessControl.revokeFailedError"),
        );
      },
    },
    queryClient,
  );

  const handleAccessModeChange = async (nextMode: CrmPipelineAccessMode) => {
    if (!workflow) return;
    setAccessMode(nextMode);
    setIsUpdatingMode(true);
    try {
      await saveWorkflowAndSync({
        ...workflow,
        accessMode: nextMode,
      });
      await queryClient.invalidateQueries({ queryKey: qk.crm.pipelines(tenantId) });
      showSuccess(t("crmWorkflows.pipelinesPage.accessControl.modeUpdatedToast"));
    } catch (err: unknown) {
      setAccessMode(workflow.accessMode ?? "Standard");
      showError(
        err instanceof Error
          ? err.message
          : t("crmWorkflows.pipelinesPage.accessControl.modeUpdateFailedError"),
      );
    } finally {
      setIsUpdatingMode(false);
    }
  };

  return {
    entries: accessQuery.data ?? [],
    isLoadingEntries: accessQuery.isLoading,
    accessMode: workflow?.accessMode ?? accessMode,
    isUpdatingMode,
    principalKind,
    setPrincipalKind: (kind: CrmPipelineAccessPrincipalKind) => {
      setPrincipalKind(kind);
      setPrincipalId("");
      setPrincipalLabel("");
    },
    principalId,
    principalLabel,
    setPrincipalSelection: (id: string, label?: string) => {
      setPrincipalId(id);
      setPrincipalLabel(label ?? "");
    },
    accessLevel,
    setAccessLevel,
    isGranting: grantMutation.isPending,
    isRevoking: revokeMutation.isPending,
    handleGrant: () => grantMutation.mutate(),
    handleRevoke: (entryId: string) => revokeMutation.mutate(entryId),
    handleAccessModeChange,
  };
}
