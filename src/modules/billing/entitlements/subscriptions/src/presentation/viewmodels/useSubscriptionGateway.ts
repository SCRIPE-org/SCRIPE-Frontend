import { useMutation } from "@tanstack/react-query";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { entitlementsContainer } from "@modules/entitlements/di";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import type { SubscriptionListItem } from "../../domain/entities/Subscription";

interface GatewayOptions {
  tenantId: string;
  tenantAdminEmail: string | undefined;
  targetSubscription: SubscriptionListItem | undefined;
  invalidate: () => Promise<void>;
}

/** The subscription view remounts on tenant change. Never present a late portal or checkout result. */
export function useSubscriptionGateway({
  tenantId,
  tenantAdminEmail,
  targetSubscription,
  invalidate,
}: GatewayOptions) {
  const { billingRepository } = entitlementsContainer;
  const { t } = useI18n();
  const { success, error: showError } = useEnhancedToast();
  const mounted = useRef(false);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const notifyError = (err: Error) => {
    if (mounted.current) showError({ title: t("common.error"), description: err.message });
  };
  // ── Billing dialog state ──
  const [showCheckoutDialog, setShowCheckoutDialog] = useState(false);
  const [showCancelGatewayDialog, setShowCancelGatewayDialog] = useState(false);
  const [showGatewayDialog, setShowGatewayDialog] = useState(false);
  const [gatewayAction, setGatewayAction] = useState<"generate" | "send" | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState("");
  const [checkoutQrCode, setCheckoutQrCode] = useState<string | null>(null);
  const [checkoutEmailSent, setCheckoutEmailSent] = useState(false);
  const [cancelImmediately, setCancelImmediately] = useState(false);
  // ─── Billing mutations ──────────────────────────────
  const checkoutMutation = useMutation({
    mutationFn: async (options?: { sendToEmail?: string; gatewayOverride?: string }) => {
      // Allow checkout for both active and pending-payment subscriptions
      if (!targetSubscription) throw new Error("No active subscription");
      const result = await billingRepository.createCheckoutSession(tenantId, {
        editionId: targetSubscription.editionId,
        subscriptionType: targetSubscription.type,
        currency: targetSubscription.currency,
        promoCode: targetSubscription.appliedPromoCode,
        successUrl: `${window.location.origin}/entitlements/subscriptions?checkout=success`,
        cancelUrl: `${window.location.origin}/entitlements/subscriptions?checkout=canceled`,
        generateQrCode: true,
        sendToEmail: options?.sendToEmail,
        gatewayOverride: options?.gatewayOverride,
      });
      return result;
    },
    onSuccess: (result) => {
      if (!mounted.current) {
        void invalidate();
        return;
      }
      setCheckoutUrl(result.url);
      setCheckoutQrCode(result.qrCodeBase64 ?? null);
      setCheckoutEmailSent(result.emailSent ?? false);
      setShowCheckoutDialog(true);
      invalidate();
      success({ title: t("billing.checkoutSuccess"), description: "" });
    },
    onError: notifyError,
  });

  const portalMutation = useMutation({
    mutationFn: async () => {
      const result = await billingRepository.createBillingPortal(tenantId, window.location.href);
      return result;
    },
    onSuccess: (result) => {
      if (!mounted.current) return;
      let parsed: URL | null = null;
      if (result.url && result.url.trim().length > 0) {
        try {
          const candidate = new URL(result.url, window.location.origin);
          if (candidate.protocol === "https:" || candidate.protocol === "http:") {
            parsed = candidate;
          }
        } catch {
          parsed = null;
        }
      }
      if (!parsed) {
        showError({
          title: t("common.error"),
          description: t("billing.errors.invalidPortalUrl"),
        });
        return;
      }
      window.open(parsed.toString(), "_blank", "noopener,noreferrer");
      success({
        title: t("billing.portalSuccess"),
        description: t("billing.dialogs.portalOpened"),
      });
    },
    onError: notifyError,
  });

  const cancelGatewayMutation = useMutation({
    mutationFn: async (immediately: boolean) => {
      await billingRepository.cancelGatewaySubscription(tenantId, immediately);
    },
    onSuccess: () => {
      invalidate();
      if (!mounted.current) return;
      setShowCancelGatewayDialog(false);
      setCancelImmediately(false);
      success({ title: t("billing.cancelSuccess"), description: "" });
    },
    onError: notifyError,
  });

  const submitCancelGateway = useCallback(() => {
    cancelGatewayMutation.mutate(cancelImmediately);
  }, [cancelGatewayMutation, cancelImmediately]);

  return {
    // Billing actions — dual mode: generate only vs generate & send
    openGatewaySelection: (action: "generate" | "send") => {
      setGatewayAction(action);
      setShowGatewayDialog(true);
    },
    handleGatewaySelected: (gateway: string) => {
      setShowGatewayDialog(false);
      if (gatewayAction === "generate") {
        checkoutMutation.mutate({ gatewayOverride: gateway });
      } else if (gatewayAction === "send") {
        const targetEmail = tenantAdminEmail;
        if (!targetEmail) {
          showError({
            title: t("common.error"),
            description: t("billing.errors.noAdminEmail"),
          });
          return;
        }
        checkoutMutation.mutate({ sendToEmail: targetEmail, gatewayOverride: gateway });
      }
    },
    generatePaymentLink: () => checkoutMutation.mutate(undefined), // Fallback if no gateway selection
    sendPaymentLink: (email?: string) => {
      // Fallback if no gateway selection
      const targetEmail = email || tenantAdminEmail;
      if (!targetEmail) {
        showError({
          title: t("common.error"),
          description: t("billing.errors.noAdminEmail"),
        });
        return;
      }
      checkoutMutation.mutate({ sendToEmail: targetEmail });
    },
    tenantAdminEmail,
    isSendingPaymentLink: checkoutMutation.isPending,
    openBillingPortal: () => portalMutation.mutate(),
    isOpeningPortal: portalMutation.isPending,
    submitCancelGateway,
    isCancelingGateway: cancelGatewayMutation.isPending,

    // Billing dialog state
    showCheckoutDialog,
    setShowCheckoutDialog,
    showCancelGatewayDialog,
    setShowCancelGatewayDialog,
    showGatewayDialog,
    setShowGatewayDialog,
    checkoutUrl,
    checkoutQrCode,
    checkoutEmailSent,
    cancelImmediately,
    setCancelImmediately,
  };
}
