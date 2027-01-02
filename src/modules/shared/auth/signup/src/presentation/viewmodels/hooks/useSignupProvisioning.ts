"use client";

// ═══════════════════════════════════════════════════════════════════════════
// useSignupProvisioning — Registration + Post-Signup Flow
//
// Owns: isProvisioningRef (prevents double-fire).
// Handles:
//   "active" mode  → free flow: visual provisioning steps → auth hydration → dashboard
//   "checkout" mode → paid/trial: persist state + signupRef → Stripe redirect
//   Contact Sales  → submit lead form
//
// Design:
//  - isProvisioningRef guards against double-submission (e.g., StrictMode).
//  - Password is NEVER persisted in sessionStorage.
//  - The signupRef token is stored for the finalize page's polling.
// ═══════════════════════════════════════════════════════════════════════════

import { useCallback, useEffect, useRef } from "react";
import { useRouter } from "@core/routing/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@core/providers/i18n-provider";
import { buildPostAuthEntryUrl } from "@core/common/redirect-safety";
import { getSignInGeneration } from "@core/auth/session-refresh-coordinator";
import { authContainer } from "@modules/auth/di";
import { commitSignupSession } from "../commitSignupSession";
import type {
  ISignupRepository,
  ContactSalesPayload,
} from "../../../domain/interfaces/ISignupRepository";
import { sanitizePrimaryColor } from "../../../domain/constants/signupConstants";
import type { SignupStep, SignupWizardData, SelectedPlan } from "../../../domain/entities";

/** Validates hosted Stripe/billing checkout URLs to prevent open-redirect or script-scheme injection. */
export function getSafeCheckoutUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === "https:" && parsed.hostname.length > 0) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

interface UseSignupProvisioningOptions {
  repository: ISignupRepository;
  wizardData: SignupWizardData;
  selectedPlan: SelectedPlan | null;
  language: string;
  setStep: (step: SignupStep) => void;
  setError: (msg: string) => void;
  setIsLoading: (v: boolean) => void;
  setProvisioningStep: (n: number) => void;
}

/**
 * React hook/ViewModel orchestrating state and data flows for signup provisioning.
 * Coordinates query synchronization (TanStack Query) with application client store indicators (Zustand) and returns validation fields.
 */
export function useSignupProvisioning({
  repository,
  wizardData,
  selectedPlan,
  language,
  setStep,
  setError,
  setIsLoading,
  setProvisioningStep,
}: UseSignupProvisioningOptions) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useI18n();

  const isProvisioningRef = useRef(false);
  const activeAttempt = useRef<AbortController | null>(null);
  useEffect(() => () => activeAttempt.current?.abort(), []);

  // ── Registration (Review step → confirm button) ──────────────────────────
  const startProvisioning = useCallback(async () => {
    if (isProvisioningRef.current) return;
    isProvisioningRef.current = true;
    const attempt = new AbortController();
    activeAttempt.current = attempt;
    const generation = getSignInGeneration();
    function obsolete() {
      if (attempt.signal.aborted) return true;
      if (generation === getSignInGeneration()) return false;
      setIsLoading(false);
      router.replace("/");
      return true;
    }

    const isFreeFlow = (selectedPlan?.checkoutMode ?? "free") === "free";

    if (isFreeFlow) {
      setStep("provisioning");
      setProvisioningStep(0);
    } else {
      setIsLoading(true);
    }
    setError("");

    try {
      if (isFreeFlow) {
        setProvisioningStep(1);
        await new Promise((resolve) => setTimeout(resolve, 400));
        if (obsolete()) return;
        setProvisioningStep(2);
      }

      // ── CHANGE-PLAN path: existing tenant already awaiting payment ────────
      // If a signupRef is already in sessionStorage and the session is still
      // awaiting_payment, reuse the existing tenant by calling changePlan
      // instead of register (which would create a second tenant).
      if (!isFreeFlow && wizardData.editionId) {
        const existingRef = repository.getPersistedSignupRef();
        let pendingCheckoutUrl: string | undefined;
        if (existingRef) {
          try {
            const statusResult = await repository.getStatus(existingRef);
            if (obsolete()) return;
            if (statusResult.status === "awaiting_payment") {
              const billingCycleStr = wizardData.billingCycle === "Annual" ? "yearly" : "monthly";
              const changePlanResult = await repository.changePlan({
                signupRef: existingRef,
                newEditionId: wizardData.editionId,
                billingCycle: billingCycleStr,
                currency: wizardData.currency || "USD",
              });
              pendingCheckoutUrl = changePlanResult.checkoutUrl;
            }
          } catch {
            // Status check failed — fall through to normal register
          }
        }
        if (obsolete()) return;
        if (pendingCheckoutUrl !== undefined) {
          const safeCheckoutUrl = getSafeCheckoutUrl(pendingCheckoutUrl);
          if (!safeCheckoutUrl) {
            throw new Error(t("signup.errors.signupFailed") || "Signup failed. Please try again.");
          }
          const { password: _pw, ...safeData } = wizardData;
          repository.persistWizardState({ step: "review", wizardData: safeData, selectedPlan });
          window.location.href = safeCheckoutUrl;
          return;
        }
      }

      const result = await repository.register({
        editionId: wizardData.editionId,
        billingCycle: wizardData.billingCycle,
        currency: wizardData.currency || undefined,
        fullName: wizardData.fullName.trim(),
        email: wizardData.email.trim().toLowerCase(),
        password: wizardData.password,
        acceptTerms: wizardData.acceptTerms,
        marketingOptIn: wizardData.marketingOptIn,
        emailVerificationToken: wizardData.emailVerificationToken ?? "",
        workspaceName: wizardData.workspaceName.trim(),
        subdomain: wizardData.subdomain.toLowerCase(),
        username: wizardData.username.trim() || undefined,
        region: wizardData.region,
        defaultLocale: language === "ar" ? "ar" : "en",
        timezone: wizardData.timezone,
        businessType: wizardData.businessType || undefined,
        teamSize: wizardData.teamSize || undefined,
        primaryPriority: wizardData.primaryPriority || undefined,
        primaryColor: wizardData.primaryColor
          ? sanitizePrimaryColor(wizardData.primaryColor, "") || undefined
          : undefined,
      });

      // ── CHECKOUT MODE: hand off to Stripe ───────────────────────────────
      if (obsolete()) return;
      if (result.mode === "checkout") {
        const safeCheckoutUrl = getSafeCheckoutUrl(result.checkoutUrl);
        if (!safeCheckoutUrl || !result.signupRef) {
          throw new Error(t("signup.errors.signupFailed") || "Signup failed. Please try again.");
        }

        // Store ref for finalize page (survives Stripe round-trip)
        repository.persistSignupRef(result.signupRef);

        // Persist wizard state for cancel-url restoration (no password)
        const { password: _password, ...safeData } = wizardData;
        repository.persistWizardState({ step: "review", wizardData: safeData, selectedPlan });

        window.location.href = safeCheckoutUrl;
        return; // navigation in flight — do not touch state
      }

      // ── ACTIVE MODE (free): tokens issued immediately ────────────────────
      const outcome = await commitSignupSession(
        result,
        authContainer.authRepository,
        generation,
        () => attempt.signal.aborted,
      );
      if (outcome !== "committed") {
        if (!attempt.signal.aborted) router.replace(outcome === "sign_in" ? "/login" : "/");
        return;
      }

      const requireMfa = Boolean(result.requireMfaEnrollment);
      const safeRedirectPath = buildPostAuthEntryUrl({
        mustChangePassword: false,
        requireMfaEnrollment: requireMfa,
        redirect: result.redirectUrl,
      });
      // Clear stale query cache — do NOT use invalidateQueries() here because
      // it triggers immediate refetches before the refresh-token cookie is
      // fully established, causing 401 → logout race conditions. clear()
      // simply wipes old data; fresh queries will fire when the dashboard mounts.
      queryClient.clear();

      const installed = getSignInGeneration();
      setProvisioningStep(4);
      await new Promise((resolve) => setTimeout(resolve, 500));

      if (attempt.signal.aborted || installed !== getSignInGeneration()) return;
      repository.clearPersistedWizardState();
      setStep("complete");

      setTimeout(() => {
        if (!attempt.signal.aborted && installed === getSignInGeneration())
          router.replace(safeRedirectPath);
      }, 1500);
    } catch (err: unknown) {
      if (obsolete()) return;
      isProvisioningRef.current = false;
      setIsLoading(false);
      setStep(isFreeFlow ? "workspace" : "review");
      const message =
        err instanceof Error
          ? err.message
          : t("signup.errors.signupFailed") || "Signup failed. Please try again.";
      setError(message);
    }
  }, [
    wizardData,
    selectedPlan,
    language,
    repository,
    router,
    queryClient,
    setStep,
    setError,
    setIsLoading,
    setProvisioningStep,
    t,
  ]);

  // ── Contact Sales ─────────────────────────────────────────────────────────
  const editionId = wizardData.editionId;
  const businessType = wizardData.businessType;
  const teamSize = wizardData.teamSize;
  const primaryPriority = wizardData.primaryPriority;
  const submitContactSales = useCallback(
    async (
      form: Omit<
        ContactSalesPayload,
        "editionId" | "businessType" | "teamSize" | "primaryPriority"
      >,
    ): Promise<boolean> => {
      setIsLoading(true);
      setError("");
      try {
        await repository.submitContactSales({
          ...form,
          editionId,
          businessType: businessType || null,
          teamSize: teamSize || null,
          primaryPriority: primaryPriority || null,
        });
        return true;
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to submit. Please try again.");
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [editionId, businessType, teamSize, primaryPriority, repository, setIsLoading, setError],
  );

  return {
    startProvisioning,
    submitContactSales,
  };
}
