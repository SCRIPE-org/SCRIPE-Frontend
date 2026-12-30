import { useMutation, type QueryClient } from "@tanstack/react-query";
import type { IUserGroupRepository } from "../../domain/interfaces/IUserGroupRepository";

export interface UserGroupCascadeDialogState {
  open: boolean;
  ids: string[];
  isPending: boolean;
}

export interface UserGroupStatusDialogState extends UserGroupCascadeDialogState {
  isActive: boolean;
}

interface UseUserGroupCascadeMutationsOptions {
  repo: IUserGroupRepository;
  queryClient: QueryClient;
  listsQueryKey: readonly unknown[];
  syncAuthorizationSafely: () => Promise<void>;
  handleMutationError: (err: unknown) => void;
  success: (payload: { title: string; description: string }) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

/**
 * Encapsulates bulk activate, deactivate, and delete mutations for user groups
 * with optional `cascadeUsers` propagation and post-mutation authorization sync.
 */
export function useUserGroupCascadeMutations({
  repo,
  queryClient,
  listsQueryKey,
  syncAuthorizationSafely,
  handleMutationError,
  success,
  t,
}: UseUserGroupCascadeMutationsOptions) {
  const bulkActivateMutation = useMutation({
    mutationFn: ({ ids, cascadeUsers }: { ids: string[]; cascadeUsers: boolean }) =>
      repo.bulkActivate(ids, cascadeUsers),
    onSuccess: async (count) => {
      queryClient.invalidateQueries({ queryKey: listsQueryKey });
      await syncAuthorizationSafely();
      success({
        title: t("userGroups.bulkActivatedTitle"),
        description: t("userGroups.bulkActivatedDesc", { count }),
      });
    },
    onError: handleMutationError,
  });

  const bulkDeactivateMutation = useMutation({
    mutationFn: ({ ids, cascadeUsers }: { ids: string[]; cascadeUsers: boolean }) =>
      repo.bulkDeactivate(ids, cascadeUsers),
    onSuccess: async (count) => {
      queryClient.invalidateQueries({ queryKey: listsQueryKey });
      await syncAuthorizationSafely();
      success({
        title: t("userGroups.bulkDeactivatedTitle"),
        description: t("userGroups.bulkDeactivatedDesc", { count }),
      });
    },
    onError: handleMutationError,
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: ({ ids, cascadeUsers }: { ids: string[]; cascadeUsers: boolean }) =>
      repo.bulkDelete(ids, cascadeUsers),
    onSuccess: async (count) => {
      queryClient.invalidateQueries({ queryKey: listsQueryKey });
      await syncAuthorizationSafely();
      success({
        title: t("userGroups.bulkDeletedTitle"),
        description: t("userGroups.bulkDeletedDesc", { count }),
      });
    },
    onError: handleMutationError,
  });

  return {
    bulkActivateMutation,
    bulkDeactivateMutation,
    bulkDeleteMutation,
  };
}
