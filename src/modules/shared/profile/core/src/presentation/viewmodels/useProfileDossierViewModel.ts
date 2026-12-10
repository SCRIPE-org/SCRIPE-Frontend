"use client";

/**
 * useProfileDossierViewModel
 *
 * ViewModel for the Executive Profile Dossier view.
 * Handles user bio, personal contact info, staff identifier, operational availability,
 * avatar management, and live academy switching.
 */
import { useState, useTransition } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { container } from "@modules/profile/di";
import { useActiveTenantScopeKey } from "@core/hooks/use-active-tenant-scope";
import { useAppStore } from "@core/store/useAppStore";
import { useI18n } from "@core/providers/i18n-provider";
import { toast } from "@core/ui/sileo-toast";
import type { AdminProfile } from "../../domain/entities/AdminProfile";
import type { SovereignAccountContext } from "../../domain/entities/SovereignAccountEntities";
import type { UpdateProfileRequest } from "../../domain/interfaces/IProfileRepository";
import {
  invalidateOnConcurrencyConflict,
  isConcurrencyConflictError,
  resolveProfileSaveErrorMessage,
} from "../utils/concurrency";
import {
  applyBranchSelectionToContext,
  applyBranchSelectionToProfile,
  mergeUpdatedProfileWithPrincipal,
  resolveAuthorizedBranches,
} from "../utils/branchSelection";
import { sovereignAccountKeys } from "../utils/sovereignAccountKeys";
import { isSudoCancelledError } from "../utils/sudoElevation";

/** React Query key factory for executive profile dossier queries. */
export const dossierKeys = {
  all: ["profile"] as const,
  profile: (tenantScope?: string | null) =>
    tenantScope !== undefined
      ? (["profile", "me", tenantScope ?? "platform"] as const)
      : (["profile", "me"] as const),
};

/** ViewModel managing executive profile details, avatars, availability, and branch switching. */
export function useProfileDossierViewModel() {
  const profileRepo = container.profileRepository;
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const tenantScope = useActiveTenantScopeKey();
  const profileQueryKey = dossierKeys.profile(tenantScope);
  const contextQueryKey = sovereignAccountKeys.context(tenantScope);
  const requireMfaEnrollment = useAppStore((s) => s.requireMfaEnrollment);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [branchSelection, setBranchSelection] = useState<{
    tenantScope: string;
    branchId: string;
  } | null>(null);
  const [, startTransition] = useTransition();

  // Fetch admin profile (single shared query across ProfileLayout and all child views)
  const {
    data: profile,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: profileQueryKey,
    queryFn: async () => {
      const data = await profileRepo.getProfile();
      if (!data.staffCode) {
        data.staffCode = `#SCR-${data.id.slice(0, 6).toUpperCase()}`;
      }
      if (!data.clubAffiliation) {
        data.clubAffiliation = "";
      }
      if (!data.activeBranchName) {
        data.activeBranchName = "";
      }
      if (!data.editionName) {
        data.editionName = "";
      }
      if (data.isAvailableForOperations === undefined) {
        data.isAvailableForOperations = true;
      }
      if (!data.securityScore) {
        let score = 50;
        if (data.isTwoFactorEnabled) score += 30;
        if (!data.isPasswordExpired) score += 20;
        data.securityScore = score;
      }
      if (!data.availableAcademies) {
        data.availableAcademies = [];
      }
      return data;
    },
    enabled: !requireMfaEnrollment,
    staleTime: 60 * 1000,
  });

  // Update profile mutation
  const updateMutation = useMutation({
    mutationFn: (data: UpdateProfileRequest) =>
      profileRepo.updateProfile({
        ...data,
        rowVersion: data.rowVersion ?? profile?.rowVersion,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(profileQueryKey, (prev: AdminProfile | undefined) =>
        mergeUpdatedProfileWithPrincipal(prev, updated),
      );
      // Synchronize updated name/avatar with Zustand auth store
      const currentUser = useAppStore.getState().user;
      if (currentUser && updated) {
        const patch = {
          firstName: updated.firstName || currentUser.firstName,
          lastName: updated.lastName || currentUser.lastName,
          profileImageUrl: updated.profileImageUrl ?? currentUser.profileImageUrl,
        };
        useAppStore
          .getState()
          .setUser(
            typeof currentUser.update === "function"
              ? currentUser.update(patch)
              : ({ ...currentUser, ...patch } as typeof currentUser),
          );
      }
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    },
    onError: (err) => {
      if (invalidateOnConcurrencyConflict(queryClient, profileQueryKey, err)) {
        toast.warning(resolveProfileSaveErrorMessage(err, t));
      }
    },
  });

  // Upload avatar mutation
  const avatarMutation = useMutation({
    mutationFn: (file: File) => profileRepo.uploadAvatar(file),
    onSuccess: (res) => {
      queryClient.setQueryData(profileQueryKey, (prev: AdminProfile | undefined) =>
        prev ? { ...prev, profileImageUrl: res.profileImageUrl } : prev,
      );
    },
  });

  // Remove avatar mutation
  const removeAvatarMutation = useMutation({
    mutationFn: () => profileRepo.removeAvatar(),
    onSuccess: () => {
      queryClient.setQueryData(profileQueryKey, (prev: AdminProfile | undefined) =>
        prev ? { ...prev, profileImageUrl: null } : prev,
      );
    },
  });

  // Toggle operational availability & persist to DB
  const toggleAvailability = (available: boolean) => {
    const previous = queryClient.getQueryData<AdminProfile>(profileQueryKey);
    const current = previous ?? profile;
    queryClient.setQueryData(profileQueryKey, (prev: AdminProfile | undefined) =>
      prev ? { ...prev, isAvailableForOperations: available } : prev,
    );
    if (current) {
      updateMutation.mutate(
        {
          firstName: current.firstName || "",
          lastName: current.lastName || "",
          phoneNumber: current.phoneNumber || "",
          bio: current.bio,
          activeBranchId: current.activeBranchId ?? undefined,
          activeBranchName: current.activeBranchName,
          isAvailableForOperations: available,
          rowVersion: current.rowVersion,
        },
        {
          onError: () => {
            if (previous !== undefined) {
              queryClient.setQueryData(profileQueryKey, previous);
            } else {
              void queryClient.invalidateQueries({ queryKey: profileQueryKey });
            }
          },
        },
      );
    }
  };

  // Switch active operational branch & persist canonical branchId to DB
  const switchAcademy = (branchId: string) => {
    const previous = queryClient.getQueryData<AdminProfile>(profileQueryKey);
    const previousContext = queryClient.getQueryData<SovereignAccountContext>(contextQueryKey);
    const previousSelection = branchSelection;
    const current = previous ?? profile;
    const resolvedOptions = resolveAuthorizedBranches(current);
    const selected = resolvedOptions.find((b) => b.id === branchId);
    if (!current || !selected || !selected.id || !selected.name) {
      return;
    }

    const updatedAcademies = resolvedOptions.map((b) => ({
      ...b,
      isCurrent: b.id === selected.id,
    }));

    startTransition(() => {
      setBranchSelection({ tenantScope, branchId: selected.id });
      queryClient.setQueryData(profileQueryKey, (prev: AdminProfile | undefined) =>
        applyBranchSelectionToProfile(prev, selected, updatedAcademies),
      );
      queryClient.setQueryData(contextQueryKey, (prevCtx: SovereignAccountContext | undefined) =>
        applyBranchSelectionToContext(prevCtx, selected),
      );
    });

    updateMutation.mutate(
      {
        firstName: current.firstName || "",
        lastName: current.lastName || "",
        phoneNumber: current.phoneNumber || "",
        bio: current.bio,
        activeBranchId: selected.id,
        activeBranchName: selected.name,
        isAvailableForOperations: current.isAvailableForOperations,
        rowVersion: current.rowVersion,
      },
      {
        onSuccess: () => {
          setBranchSelection(null);
          void queryClient.invalidateQueries({ queryKey: contextQueryKey });
          void queryClient.invalidateQueries({
            queryKey: sovereignAccountKeys.dossier(tenantScope),
          });
          void queryClient.invalidateQueries({
            queryKey: sovereignAccountKeys.governance(tenantScope),
          });
        },
        onError: (err) => {
          startTransition(() => {
            setBranchSelection(previousSelection);
            if (previous !== undefined) {
              queryClient.setQueryData(profileQueryKey, previous);
            } else {
              void queryClient.invalidateQueries({ queryKey: profileQueryKey });
            }
            if (previousContext !== undefined) {
              queryClient.setQueryData(contextQueryKey, previousContext);
            } else {
              void queryClient.invalidateQueries({ queryKey: contextQueryKey });
            }
          });
          if (!isConcurrencyConflictError(err) && !isSudoCancelledError(err)) {
            toast.error(resolveProfileSaveErrorMessage(err, t));
          }
        },
      },
    );
  };

  const selectedAcademyId =
    (branchSelection && branchSelection.tenantScope === tenantScope
      ? branchSelection.branchId
      : "") ||
    profile?.principalContext?.activeBranchId ||
    profile?.activeBranchId ||
    profile?.principalContext?.availableBranches.find((b) => b.isCurrent)?.branchId ||
    profile?.availableAcademies?.find((a) => a.isCurrent)?.id ||
    "";

  return {
    profile,
    isLoading,
    error: error?.message ?? null,
    refetch,

    // Profile updates
    updateProfile: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    updateError:
      updateMutation.error && !isSudoCancelledError(updateMutation.error)
        ? resolveProfileSaveErrorMessage(updateMutation.error, t)
        : null,
    profileSuccess,

    // Avatar
    uploadAvatar: avatarMutation.mutateAsync,
    isUploadingAvatar: avatarMutation.isPending,
    removeAvatar: removeAvatarMutation.mutateAsync,
    isRemovingAvatar: removeAvatarMutation.isPending,

    // Availability & Academy
    toggleAvailability,
    switchAcademy,
    selectedAcademyId,
  };
}
