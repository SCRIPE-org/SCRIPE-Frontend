import { useAppStore } from "@core/store/useAppStore";
import { appLogger } from "@core/common/logger";
import { toTransientAuthRefreshError } from "@core/auth/auth-failure-classifier";
import { markAdoptedTokenPendingPolicyVerification } from "@core/auth/session-refresh-coordinator";
import type { GuardServices } from "./use-guard-session";

type Principal = NonNullable<
  Awaited<ReturnType<GuardServices["authRepository"]["getCurrentPrincipal"]>>
>;

export function commitGuardPrincipal(
  commitAuth: GuardServices["setAuth"],
  user: Principal,
  token: string | null | undefined,
) {
  const permissions = (user.permissions ?? []) as Parameters<GuardServices["setAuth"]>[1];
  const roles = user.roles ?? [];
  const previous = useAppStore.getState();
  const previousUser = previous.user;
  try {
    commitAuth(user, permissions, roles);
    return null;
  } catch (error) {
    // Zustand can throw during persistence after installing the exact principal object.
    // An older record with the same ID may carry different permissions or tenant scope.
    const state = useAppStore.getState();
    if (
      state.isAuthenticated &&
      state.user === user &&
      (previous !== state || previousUser !== user)
    ) {
      appLogger.warn("[RouteGuard] Principal updated in memory but persistence failed", error);
      return null;
    }
    if (token) markAdoptedTokenPendingPolicyVerification(token);
    return toTransientAuthRefreshError(
      error instanceof Error ? error : new Error("Failed to commit principal in memory"),
    );
  }
}
