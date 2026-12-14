"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { qk } from "@core/common/query-keys";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { getCrmContainer } from "@modules/crm/di";
import { useCrmTenantScope, useSafeQueryClient } from "@modules/crm/shared";
import type { CrmWorkflowDefinition } from "../../domain/constants/crmWorkflowDefaults";
import type {
  CrmPipelineAccessEntry,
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
  const { t, language } = useI18n();
  const isAr = language === "ar";
  const { tenantId, cacheScope: crmCacheScope, isScopeReady = true } = useCrmTenantScope();
  const cacheScope = crmCacheScope ?? tenantId;
  const queryClient = useSafeQueryClient();
  const { success: showSuccess, error: showError } = useEnhancedToast();
  const saveWorkflowAndSync = useCrmWorkflowsStore((s) => s.saveWorkflowAndSync);

  const [principalKind, setPrincipalKind] = useState<CrmPipelineAccessPrincipalKind>("User");
  const [principalId, setPrincipalId] = useState<string>("");
  const [principalLabel, setPrincipalLabel] = useState<string>("");
  const [cachedLabels, setCachedLabels] = useState<Record<string, string>>({});
  const [accessLevel, setAccessLevel] = useState<CrmPipelineAccessLevel>("Participant");
  const [accessMode, setAccessMode] = useState<CrmPipelineAccessMode>(
    workflow?.accessMode ?? "Standard",
  );
  const [isUpdatingMode, setIsUpdatingMode] = useState(false);
  const [confirmRestrictedOpen, setConfirmRestrictedOpen] = useState(false);

  const pipelineId = workflow?.backendPipelineId || workflow?.id || "";
  const aclQueryKey = ["crm", "pipeline-access", cacheScope, pipelineId] as const;

  const accessQuery = useQuery(
    {
      queryKey: aclQueryKey,
      queryFn: () => getCrmContainer().workflowRepository.getPipelineAccess(pipelineId),
      enabled: Boolean(open && pipelineId && isScopeReady),
      staleTime: 30_000,
    },
    queryClient,
  );

  const assigneesLookupQuery = useQuery(
    {
      queryKey: ["crm", "pipeline-access-principals", cacheScope],
      queryFn: async () => {
        const repo = getCrmContainer().settingsRepository;
        if (typeof repo?.lookupAssignees !== "function") return [];
        return repo.lookupAssignees("", "all", 100);
      },
      enabled: Boolean(open && pipelineId && isScopeReady),
      staleTime: 60_000,
    },
    queryClient,
  );

  const assigneeCandidates = assigneesLookupQuery.data;
  const lookupLabelById = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of assigneeCandidates ?? []) {
      const name = isAr && item.displayNameAr ? item.displayNameAr : item.displayName;
      if (item.id && name) {
        map.set(item.id, name);
      }
    }
    return map;
  }, [assigneeCandidates, isAr]);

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
        if (principalId && principalLabel) {
          setCachedLabels((prev) => ({ ...prev, [principalId]: principalLabel }));
        }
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

  const applyAccessModeChange = async (nextMode: CrmPipelineAccessMode) => {
    if (!workflow) return;
    setAccessMode(nextMode);
    setConfirmRestrictedOpen(false);
    setIsUpdatingMode(true);
    try {
      await saveWorkflowAndSync({
        ...workflow,
        accessMode: nextMode,
      });
      await queryClient.invalidateQueries({ queryKey: qk.crm.pipelines(cacheScope) });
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

  const entries = accessQuery.data ?? [];

  const handleAccessModeChange = async (nextMode: CrmPipelineAccessMode) => {
    if (!workflow) return;
    if (nextMode === "Restricted" && !accessQuery.isLoading && entries.length === 0) {
      setConfirmRestrictedOpen(true);
      return;
    }
    await applyAccessModeChange(nextMode);
  };

  const resolveEntryLabel = (entry: CrmPipelineAccessEntry): string => {
    return (
      entry.principalDisplayName?.trim() ||
      cachedLabels[entry.principalId] ||
      lookupLabelById.get(entry.principalId) ||
      t("crmWorkflows.pipelinesPage.accessControl.unknownPrincipalLabel")
    );
  };

  return {
    entries,
    isLoadingEntries: accessQuery.isLoading,
    isAccessLoadError: accessQuery.isError,
    refetchAccess: () => accessQuery.refetch(),
    accessMode: workflow?.accessMode ?? accessMode,
    isUpdatingMode,
    confirmRestrictedOpen,
    setConfirmRestrictedOpen,
    confirmRestrictedWithEmptyAcl: () => applyAccessModeChange("Restricted"),
    resolveEntryLabel,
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
