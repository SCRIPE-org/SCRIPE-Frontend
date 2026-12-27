import { useState } from "react";
import { getSessionAuthGeneration } from "@core/auth/session-refresh-coordinator";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { useServices } from "@core/providers/service-provider";
import { useRouter } from "@core/routing/navigation";
import { useAppStore } from "@core/store/useAppStore";
import { container } from "@modules/profile/di";
import type { Enable2FAResult } from "../../domain/interfaces/IProfileRepository";

export function useCustomerAccountEnrollment() {
  const { authRepository } = useServices();
  const router = useRouter();
  const [generation] = useState(getSessionAuthGeneration);
  const accountId = useAppStore((state) => state.user?.id);
  const tenantId = useAppStore((state) => state.user?.tenantId);
  // Keep one-time setup material out of query caches and persisted state.
  const [setup, setSetup] = useState<Enable2FAResult | null>(null);
  const [pending, setPending] = useState<"begin" | "confirm" | "refresh" | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [failed, setFailed] = useState(false);

  function isCurrent() {
    const current = useAppStore.getState();
    return (
      current.isAuthenticated &&
      !current.isAuthTransitioning &&
      current.principalType === "customer_account" &&
      current.user?.id === accountId &&
      current.user?.tenantId === tenantId &&
      generation === getSessionAuthGeneration()
    );
  }

  async function begin() {
    if (!isCurrent() || pending || confirmed || setup) return;
    setPending("begin");
    setFailed(false);
    try {
      const data = await container.securityRepository.enableCustomerAccount2FA();
      if (isCurrent()) setSetup(data);
    } catch {
      if (isCurrent()) setFailed(true);
    } finally {
      setPending(null);
    }
  }

  async function confirm(code: string) {
    if (!isCurrent() || !setup || pending || confirmed) throw new Error();
    setPending("confirm");
    try {
      await container.securityRepository.confirmCustomerAccount2FA(code);
      if (!isCurrent()) throw new Error();
      setConfirmed(true);
    } finally {
      setPending(null);
    }
  }

  async function finish() {
    if (!isCurrent() || pending) return;
    setSetup(null);
    if (!confirmed) return;
    setPending("refresh");
    setFailed(false);
    try {
      const session = await authRepository.refreshToken();
      if (!isCurrent()) return;
      if (session.kind !== "ok" || session.value.requireMfaEnrollment !== false) {
        setFailed(true);
        return;
      }
      useAppStore.getState().setRequireMfaEnrollment(false);
      useNavigationStore.getState().clearRouteData();
      useNavigationStore.getState().reset();
      router.replace("/");
    } catch {
      if (isCurrent()) setFailed(true);
    } finally {
      setPending(null);
    }
  }

  return { setup, pending, failed, confirmed, begin, confirm, finish };
}
