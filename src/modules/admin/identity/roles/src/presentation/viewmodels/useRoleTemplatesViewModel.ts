"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "@core/common/query-keys";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { isSudoCancelledError } from "@core/store/useSudoStore";
import { identityContainer } from "@modules/identity/di";
import type {
  CreateRoleFromTemplateRequest,
  RoleTemplate,
} from "../../domain/entities/RoleRequests";

/**
 * TanStack Query ViewModel loading Edition-gated curated role templates
 * and provisioning tenant roles with bound per-action RecordScope defaults.
 */
export function useRoleTemplatesViewModel(enabled = true) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId() ?? undefined;
  const { success, error: toastError, info: toastInfo } = useEnhancedToast();
  const { roleRepository } = identityContainer;

  const templatesQuery = useQuery<RoleTemplate[]>({
    queryKey: ["identity", "role-templates", tenantId ?? "current"],
    queryFn: () =>
      roleRepository.getTemplates ? roleRepository.getTemplates() : Promise.resolve([]),
    enabled,
    staleTime: 60_000,
  });

  const createMutation = useMutation<string, Error, CreateRoleFromTemplateRequest>({
    mutationFn: async (request) => {
      if (!roleRepository.createFromTemplate) {
        throw new Error("Role template provisioning is not available.");
      }
      return roleRepository.createFromTemplate(
        tenantId && !request.tenantId ? { ...request, tenantId } : request,
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.roles.all });
      if (tenantId) {
        await queryClient.invalidateQueries({ queryKey: qk.roles.active(tenantId) });
      }
      success?.({
        title: t("roles.createdFromTemplateTitle"),
        description: t("roles.createdFromTemplateDescription"),
      });
    },
    onError: (err) => {
      if (isSudoCancelledError(err)) {
        toastInfo?.({
          title: t("profile.sudo.cancelledTitle"),
          description: t("profile.sudo.cancelledDescription"),
        });
        return;
      }
      toastError?.({
        title: t("roles.createFromTemplateFailedTitle"),
        description: err.message || t("roles.createFromTemplateFailedDescription"),
      });
    },
  });

  return {
    templates: templatesQuery.data ?? [],
    isLoadingTemplates: templatesQuery.isLoading,
    createFromTemplate: createMutation.mutateAsync,
    isCreatingFromTemplate: createMutation.isPending,
  };
}
