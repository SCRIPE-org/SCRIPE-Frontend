/**
 * Pure state-transition helpers for validated operational branch selection in Account caches.
 */
import type { UserProfile } from "../../domain/entities/UserProfile";
import type { SovereignAccountContext } from "../../domain/entities/SovereignAccountEntities";

/** Resolved selectable branch item normalized across principalContext and profile caches. */
export interface AuthorizedBranchOption {
  id: string;
  name: string;
  isCurrent: boolean;
}

/** Resolves authorized branch options strictly from principalContext (when present) or profile branches. */
export function resolveAuthorizedBranches(profile?: UserProfile | null): AuthorizedBranchOption[] {
  if (!profile) return [];
  if (profile.principalContext) {
    return profile.principalContext.availableBranches.map((b) => ({
      id: b.branchId,
      name: b.branchName,
      isCurrent: b.isCurrent,
    }));
  }
  return profile.availableAcademies ?? [];
}

/** Applies an authorized branch selection onto cached UserProfile without altering memberships. */
export function applyBranchSelectionToProfile(
  prev: UserProfile | undefined,
  selected: AuthorizedBranchOption,
  updatedAcademies: AuthorizedBranchOption[],
): UserProfile | undefined {
  if (!prev) return prev;
  return {
    ...prev,
    activeBranchId: selected.id,
    activeBranchName: selected.name,
    availableAcademies: updatedAcademies,
    ...(prev.principalContext
      ? {
          principalContext: {
            ...prev.principalContext,
            activeBranchId: selected.id,
            activeBranchName: selected.name,
            availableBranches: prev.principalContext.availableBranches.map((b) => ({
              ...b,
              isCurrent: b.branchId === selected.id,
            })),
          },
        }
      : {}),
  };
}

/** Applies an authorized branch selection onto cached SovereignAccountContext for HUD parity. */
export function applyBranchSelectionToContext(
  prevCtx: SovereignAccountContext | undefined,
  selected: AuthorizedBranchOption,
): SovereignAccountContext | undefined {
  if (!prevCtx) return prevCtx;
  return {
    ...prevCtx,
    activeBranchName: selected.name,
    ...(prevCtx.principalContext
      ? {
          principalContext: {
            ...prevCtx.principalContext,
            activeBranchId: selected.id,
            activeBranchName: selected.name,
            availableBranches: prevCtx.principalContext.availableBranches.map((b) => ({
              ...b,
              isCurrent: b.branchId === selected.id,
            })),
          },
        }
      : {}),
  };
}

/** Merges an updated profile DTO back into React Query cache while preserving synced principal branches. */
export function mergeUpdatedProfileWithPrincipal(
  prev: UserProfile | undefined,
  updated: UserProfile,
): UserProfile {
  const merged = { ...prev, ...updated };
  if (updated.principalContext) return merged;
  if (prev?.principalContext && updated.activeBranchId) {
    return {
      ...merged,
      principalContext: {
        ...prev.principalContext,
        activeBranchId: updated.activeBranchId,
        activeBranchName: updated.activeBranchName ?? prev.principalContext.activeBranchName,
        availableBranches: prev.principalContext.availableBranches.map((b) => ({
          ...b,
          isCurrent: b.branchId === updated.activeBranchId,
        })),
      },
    };
  }
  return merged;
}
