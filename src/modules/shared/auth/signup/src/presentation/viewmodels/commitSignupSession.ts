import type { IAuthRepository } from "@modules/auth/core/domain/interfaces/IAuthRepository";
import type { SignupResult } from "../../domain/entities";
import {
  getSessionAuthGeneration,
  recordRefreshSuccess,
} from "@core/auth/session-refresh-coordinator";
import { clearActivePrincipalKey } from "@core/common/active-principal";
import { getSafeRedirectPath } from "@core/common/redirect-safety";
import { authBroadcast } from "@core/common/broadcast-auth";
import { secureTokenService } from "@core/common/secure-token-service";
import { useAppStore } from "@core/store/useAppStore";

/** Completed signup creates an operational owner. A consumed signup must never be replayed to fill a missing profile. */
export async function commitSignupSession(
  result: Pick<SignupResult, "accessToken" | "user"> &
    Partial<Pick<SignupResult, "requireMfaEnrollment" | "tenantCode" | "redirectUrl">>,
  auth: Pick<IAuthRepository, "getCurrentPrincipal">,
  generation: number,
  cancelled?: () => boolean,
): Promise<"committed" | "sign_in" | "superseded"> {
  const stale = () => cancelled?.() || generation !== getSessionAuthGeneration();
  if (stale()) return "superseded";
  const token = result.accessToken;
  if (!token?.trim()) return "sign_in";

  let owner = result.user;
  if (!owner) {
    try {
      owner = await auth.getCurrentPrincipal("user", token);
    } catch {
      return stale() ? "superseded" : "sign_in";
    }
  }
  if (stale()) return "superseded";
  if (
    !owner?.id?.trim() ||
    !owner.tenantId?.trim() ||
    owner.principalType !== "user" ||
    !owner.isOperationalUser
  )
    return "sign_in";

  const policy = {
    requireMfaEnrollment: Boolean(result.requireMfaEnrollment),
    mustChangePassword: false,
    tenantCode: result.tenantCode || null,
    defaultRedirectPath: getSafeRedirectPath(result.redirectUrl, "/"),
    subscriptionStatus: null,
    gracePhase: null,
    editionName: null,
  };
  if (!secureTokenService.setAccessToken(token)) return "sign_in";
  authBroadcast.rotateSessionInstanceId();
  recordRefreshSuccess();
  const installed = getSessionAuthGeneration();
  const previous = useAppStore.getState();
  try {
    previous.setAuth(owner, owner.permissions ?? [], owner.roles ?? [], true, "user", policy);
  } catch {
    // Zustand may throw after notifying subscribers. Never hydrate an older record's grants.
    if (installed !== getSessionAuthGeneration()) return "superseded";
    clearActivePrincipalKey();
  }
  if (installed !== getSessionAuthGeneration()) return "superseded";
  const current = useAppStore.getState();
  if (
    current === previous ||
    current.user !== owner ||
    current.principalType !== "user" ||
    !current.isAuthenticated ||
    current.isAuthTransitioning ||
    secureTokenService.getAccessToken() !== token ||
    current.requireMfaEnrollment !== policy.requireMfaEnrollment ||
    current.mustChangePassword !== policy.mustChangePassword ||
    current.tenantCode !== policy.tenantCode ||
    current.defaultRedirectPath !== policy.defaultRedirectPath ||
    current.subscriptionStatus !== policy.subscriptionStatus ||
    current.gracePhase !== policy.gracePhase ||
    current.editionName !== policy.editionName
  ) {
    current.logout();
    return "sign_in";
  }
  return "committed";
}
