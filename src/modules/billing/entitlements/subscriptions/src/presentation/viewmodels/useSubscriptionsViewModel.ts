/* eslint-disable react-hooks/exhaustive-deps */
// FILE-EXCEPTION: file length
/**
 * @file useSubscriptionsViewModel.ts
 * @description ViewModel managing tenant edition subscriptions lifecycle (assign, change, suspend, resume, cancel).
 * Exposes billing portals, payment flows, and promo codes. Uses runtime DI registry decoupling.
 */

"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { entitlementsContainer } from "@modules/entitlements/di";
import { getTenantRepository } from "@core/services/module-bridges";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useSessionAuthorizationSync } from "@core/hooks/use-session-authorization-sync";
import { useI18n } from "@core/providers/i18n-provider";
import { useState, useCallback, useEffect, useMemo } from "react";
import { parseLocalizedNumber } from "@core/utils/number-parser";
import type { EditionPromotionData } from "@modules/entitlements/core";

/**
 * React hook/ViewModel orchestrating state and data flows for subscriptions view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useSubscriptionsViewModel(tenantId: string) {
  const { subscriptionRepository, editionRepository, billingRepository } = entitlementsContainer;
  const queryClient = useQueryClient();
  const syncSessionAuthorization = useSessionAuthorizationSync();
  const { success, error: showError } = useEnhancedToast();
  const { t } = useI18n();

  // ─── Dialog state ───────────────────────────────────
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showChangeDialog, setShowChangeDialog] = useState(false);
  const [showSuspendDialog, setShowSuspendDialog] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showConvertDialog, setShowConvertDialog] = useState(false);
  const [showCurrencyDialog, setShowCurrencyDialog] = useState(false);
  const [newCurrency, setNewCurrency] = useState("USD");
  // ── Billing dialog state ──
  const [showCheckoutDialog, setShowCheckoutDialog] = useState(false);
  const [showCancelGatewayDialog, setShowCancelGatewayDialog] = useState(false);
  const [showGatewayDialog, setShowGatewayDialog] = useState(false);
  const [gatewayAction, setGatewayAction] = useState<"generate" | "send" | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState("");
  const [checkoutQrCode, setCheckoutQrCode] = useState<string | null>(null);
  const [checkoutEmailSent, setCheckoutEmailSent] = useState(false);
  const [cancelImmediately, setCancelImmediately] = useState(false);

  // ─── Form state ─────────────────────────────────────
  const [selectedEditionId, setSelectedEditionId] = useState("");
  const [subscriptionType, setSubscriptionType] = useState("Monthly");
  const [endDate, setEndDate] = useState("");
  const [expiryBehavior, setExpiryBehavior] = useState("Fallback");
  const [suspendReason, setSuspendReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [useFallback, setUseFallback] = useState(false);
  const [convertType, setConvertType] = useState("Monthly");
  const [promoCode, setPromoCode] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [selectedPromotionId, setSelectedPromotionId] = useState<string | null>(null);
  const [refundType, setRefundType] = useState("None");
  const [customRefundAmount, setCustomRefundAmount] = useState<string>("");
  const [skipPayment, setSkipPayment] = useState(false);

  // ─── Query keys ─────────────────────────────────────
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const queryKey = ["entitlements", "subscriptions", tenantId, sortBy ?? "", sortDirection];

  const handleSortChange = (column: string, direction: "asc" | "desc") => {
    setSortBy(column);
    setSortDirection(direction);
  };

  // ─── Fetch subscriptions ────────────────────────────
  const subscriptionsQuery = useQuery({
    queryKey,
    queryFn: () =>
      subscriptionRepository.getByTenant(
        tenantId,
        sortBy ? { sortBy, sortDirection } : undefined
      ),
    enabled: !!tenantId,
  });

  // ─── Fetch tenant detail (for admin email) ─────────
  // Resolved through the core bridge. This used to read the runtime component registry, whose
  // `tenantRepository` key is registered by the `@modules/identity` barrel — a barrel no route
  // imports — so the guard below was permanently false and the admin email never loaded.
  const tenantQuery = useQuery({
    queryKey: ["tenant", tenantId],
    queryFn: async () => {
      const tenantRepository = await getTenantRepository();
      return tenantRepository.getById(tenantId);
    },
    enabled: !!tenantId,
  });
  const tenantAdminEmail = tenantQuery.data?.adminEmail;
  const isInternalTenant = Boolean(tenantQuery.data?.isInternal);

  const items = subscriptionsQuery.data ?? [];
  const activeSubscription = items.find((s) => s.status === "Active" || s.status === "Trialing");
  const suspendedSubscription = items.find((s) => s.status === "Suspended");
  const pendingPaymentSubscription = items.find((s) => s.status === "PendingPayment");
  const isTrialing = activeSubscription?.status === "Trialing";
  const isDowngraded = activeSubscription?.isDowngraded ?? false;

  // GAP-I: Detect if this is a free edition (totalAmount = 0 or no amount), never classify Internal as Free
  const isFreeEdition =
    !isInternalTenant && activeSubscription ? (activeSubscription.totalAmount ?? 0) === 0 : false;

  // ─── Invalidation helper ────────────────────────────
  const invalidate = useCallback(async () => {
    queryClient.invalidateQueries({ queryKey });
    // Cross-invalidate: refresh tenant detail page and subscription card
    queryClient.invalidateQueries({ queryKey: ["tenant-subscriptions", tenantId] });
    queryClient.invalidateQueries({ queryKey: ["tenant", tenantId] });
    queryClient.invalidateQueries({ queryKey: ["tenant-entitlements", tenantId] });
    queryClient.invalidateQueries({ queryKey: ["tenants"] });
    await syncSessionAuthorization(tenantId);
  }, [queryClient, queryKey, syncSessionAuthorization, tenantId]);

  // ─── Reset form ─────────────────────────────────────
  const resetForm = useCallback(() => {
    setSelectedEditionId("");
    setSubscriptionType("Monthly");
    setEndDate("");
    setExpiryBehavior("Fallback");
    setSuspendReason("");
    setCancelReason("");
    setUseFallback(false);
    setConvertType("Monthly");
    setPromoCode("");
    setCurrency("USD");
    setSelectedPromotionId(null);
    setRefundType("None");
    setCustomRefundAmount("");
    setSkipPayment(false);
  }, []);

  // ─── Auto-calculate endDate on type change ────────
  useEffect(() => {
    queueMicrotask(() => {
      const now = new Date();
      switch (subscriptionType) {
        case "Monthly":
          now.setDate(now.getDate() + 30);
          setEndDate(now.toISOString().split("T")[0]);
          break;
        case "Yearly":
          now.setDate(now.getDate() + 365);
          setEndDate(now.toISOString().split("T")[0]);
          break;
        case "Trial":
          now.setDate(now.getDate() + 14);
          setEndDate(now.toISOString().split("T")[0]);
          break;
        case "Lifetime":
        default:
          setEndDate("");
          break;
      }
    });
  }, [subscriptionType]);

  // ─── Mutation helper ─────────────────────────────────
  const useActionMutation = <T>(
    mutationFn: (params: T) => Promise<unknown>,
    successKey: string,
    descKey: string,
    onDone?: () => void
  ) =>
    useMutation({
      mutationFn,
      onSuccess: async () => {
        await invalidate();
        success({ title: t(successKey), description: t(descKey) });
        onDone?.();
        resetForm();
      },
      onError: (err: Error) => showError({ title: t("common.error"), description: err.message }),
    });

  // ── Downgrade impact: fetch when Change dialog is open with a target edition ──
  const downgradeImpactQuery = useQuery({
    queryKey: ["entitlements", "subscriptions", tenantId, "downgrade-impact", selectedEditionId],
    queryFn: () => subscriptionRepository.getDowngradeImpact(tenantId, selectedEditionId),
    enabled: showChangeDialog && !!selectedEditionId && !!tenantId,
    staleTime: 30_000,
  });

  // ── Fetch promotions for selected edition ───────────────────
  const promotionsQuery = useQuery({
    queryKey: ["entitlements", "editions", selectedEditionId, "promotions"],
    queryFn: () => editionRepository.getPromotions(selectedEditionId),
    enabled: !!selectedEditionId,
  });

  const allPromotions: EditionPromotionData[] = promotionsQuery.data ?? [];

  // Filter promotions by billing cycle and active status
  const availablePromotions = useMemo((): EditionPromotionData[] => {
    return allPromotions.filter((p) => {
      if (!p.isActive) return false;
      // Check expiry
      if (p.validUntil && new Date(p.validUntil) < new Date()) return false;
      // Check not started
      if (p.validFrom && new Date(p.validFrom) > new Date()) return false;
      // Check redemption limit
      if (p.maxRedemptions != null && p.currentRedemptions >= p.maxRedemptions) return false;
      // Filter by applicable billing cycle
      if (p.applicableCycle) {
        if (p.applicableCycle !== subscriptionType) return false;
      }
      return true;
    });
  }, [allPromotions, subscriptionType]);

  // Get the selected promotion object
  const selectedPromotion = useMemo(() => {
    if (!selectedPromotionId) return null;
    return availablePromotions.find((p) => p.id === selectedPromotionId) ?? null;
  }, [selectedPromotionId, availablePromotions]);

  // Does the selected promotion require a code?
  const requiresPromoCode = selectedPromotion?.requiresCode ?? false;

  // Reset promotion when edition or subscription type changes
  useEffect(() => {
    queueMicrotask(() => {
      setSelectedPromotionId(null);
      setPromoCode("");
    });
  }, [selectedEditionId, subscriptionType]);

  // ─── Mutations ──────────────────────────────────────

  const assignMutation = useActionMutation(
    (params: {
      editionId: string;
      type: string;
      endDate?: string;
      expiryBehavior?: string;
      promoCode?: string;
      currency?: string;
      promotionId?: string;
      skipPayment?: boolean;
    }) => subscriptionRepository.assign(tenantId, params),
    "entSubscriptions.assigned",
    "entSubscriptions.assignedDesc",
    () => setShowAssignDialog(false)
  );

  const changeMutation = useActionMutation(
    (params: {
      editionId: string;
      type: string;
      promoCode?: string;
      currency?: string;
      promotionId?: string;
    }) => subscriptionRepository.change(tenantId, params),
    "entSubscriptions.changed",
    "entSubscriptions.changedDesc",
    () => setShowChangeDialog(false)
  );

  const renewMutation = useActionMutation(
    (type: string) => subscriptionRepository.renew(tenantId, type),
    "entSubscriptions.renewed",
    "entSubscriptions.renewedDesc"
  );

  const convertMutation = useActionMutation(
    (type: string) => subscriptionRepository.convertTrial(tenantId, type),
    "entSubscriptions.converted",
    "entSubscriptions.convertedDesc",
    () => setShowConvertDialog(false)
  );

  const suspendMutation = useActionMutation(
    (params: {
      reason: string;
      useFallback: boolean;
      refundType: string;
      customRefundAmount?: number;
    }) =>
      subscriptionRepository.suspend(
        tenantId,
        params.reason,
        params.useFallback,
        params.refundType,
        params.customRefundAmount
      ),
    "entSubscriptions.suspended",
    "entSubscriptions.suspendedDesc",
    () => setShowSuspendDialog(false)
  );

  const resumeMutation = useActionMutation(
    (type?: string) => subscriptionRepository.resume(tenantId, type),
    "entSubscriptions.resumed",
    "entSubscriptions.resumedDesc"
  );

  const cancelMutation = useActionMutation(
    (params: {
      reason?: string;
      useFallback: boolean;
      refundType: string;
      customRefundAmount?: number;
    }) =>
      subscriptionRepository.cancel(
        tenantId,
        params.reason,
        params.useFallback,
        params.refundType,
        params.customRefundAmount
      ),
    "entSubscriptions.canceled",
    "entSubscriptions.canceledDesc",
    () => setShowCancelDialog(false)
  );

  const resyncMutation = useActionMutation(
    () => subscriptionRepository.resync(tenantId),
    "entSubscriptions.resynced",
    "entSubscriptions.resyncedDesc"
  );

  const revokeMutation = useActionMutation(
    (id: string) => subscriptionRepository.revoke(id),
    "entSubscriptions.revoked",
    "entSubscriptions.revokedDesc"
  );

  const changeCurrencyMutation = useActionMutation(
    (cur: string) => subscriptionRepository.changeCurrency(tenantId, cur),
    "entSubscriptions.currencyChanged",
    "entSubscriptions.currencyChangedDesc",
    () => setShowCurrencyDialog(false)
  );

  // ─── Submit helpers ─────────────────────────────────
  const submitAssign = useCallback(() => {
    assignMutation.mutate({
      editionId: selectedEditionId,
      type: subscriptionType,
      endDate: endDate || undefined,
      expiryBehavior,
      promoCode: requiresPromoCode ? promoCode || undefined : undefined,
      currency: currency || undefined,
      promotionId: selectedPromotionId || undefined,
      skipPayment: skipPayment || undefined,
    });
  }, [
    assignMutation,
    selectedEditionId,
    subscriptionType,
    endDate,
    expiryBehavior,
    promoCode,
    currency,
    selectedPromotionId,
    requiresPromoCode,
    skipPayment,
  ]);

  const submitChange = useCallback(() => {
    changeMutation.mutate({
      editionId: selectedEditionId,
      type: subscriptionType,
      promoCode: requiresPromoCode ? promoCode || undefined : undefined,
      currency: currency || undefined,
      promotionId: selectedPromotionId || undefined,
    });
  }, [
    changeMutation,
    selectedEditionId,
    subscriptionType,
    promoCode,
    currency,
    selectedPromotionId,
    requiresPromoCode,
  ]);

  const submitSuspend = useCallback(() => {
    const parsed = customRefundAmount ? parseLocalizedNumber(customRefundAmount) : undefined;
    suspendMutation.mutate({
      reason: suspendReason,
      useFallback,
      refundType,
      customRefundAmount: parsed && parsed > 0 ? parsed : undefined,
    });
  }, [suspendMutation, suspendReason, useFallback, refundType, customRefundAmount]);

  const submitCancel = useCallback(() => {
    const parsed = customRefundAmount ? parseLocalizedNumber(customRefundAmount) : undefined;
    cancelMutation.mutate({
      reason: cancelReason,
      useFallback,
      refundType,
      customRefundAmount: parsed && parsed > 0 ? parsed : undefined,
    });
  }, [cancelMutation, cancelReason, useFallback, refundType, customRefundAmount]);

  const submitConvert = useCallback(() => {
    convertMutation.mutate(convertType);
  }, [convertMutation, convertType]);

  // ─── Billing mutations ──────────────────────────────
  const checkoutMutation = useMutation({
    mutationFn: async (options?: { sendToEmail?: string; gatewayOverride?: string }) => {
      // Allow checkout for both active and pending-payment subscriptions
      const targetSubscription = activeSubscription ?? pendingPaymentSubscription;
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
      setCheckoutUrl(result.url);
      setCheckoutQrCode(result.qrCodeBase64 ?? null);
      setCheckoutEmailSent(result.emailSent ?? false);
      setShowCheckoutDialog(true);
      invalidate();
      success({ title: t("billing.checkoutSuccess"), description: "" });
    },
    onError: (err: Error) => showError({ title: t("common.error"), description: err.message }),
  });

  const portalMutation = useMutation({
    mutationFn: async () => {
      const result = await billingRepository.createBillingPortal(tenantId, window.location.href);
      return result;
    },
    onSuccess: (result) => {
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
    onError: (err: Error) => showError({ title: t("common.error"), description: err.message }),
  });

  const cancelGatewayMutation = useMutation({
    mutationFn: async (immediately: boolean) => {
      await billingRepository.cancelGatewaySubscription(tenantId, immediately);
    },
    onSuccess: () => {
      invalidate();
      setShowCancelGatewayDialog(false);
      setCancelImmediately(false);
      success({ title: t("billing.cancelSuccess"), description: "" });
    },
    onError: (err: Error) => showError({ title: t("common.error"), description: err.message }),
  });

  const submitCancelGateway = useCallback(() => {
    cancelGatewayMutation.mutate(cancelImmediately);
  }, [cancelGatewayMutation, cancelImmediately]);

  // ─── Public interface ───────────────────────────────
  return {
    // Data
    items,
    isLoading: subscriptionsQuery.isLoading,
    error: subscriptionsQuery.error,
    hasActiveSubscription: !!activeSubscription,
    hasSuspendedSubscription: !!suspendedSubscription,
    hasPendingPaymentSubscription: !!pendingPaymentSubscription,
    isFreeEdition,
    isInternalTenant,
    isTrialing,
    isDowngraded,
    activeSubscription,
    pendingPaymentSubscription,

    // Assign dialog
    showAssignDialog,
    setShowAssignDialog,
    submitAssign,
    isAssigning: assignMutation.isPending,

    // Change dialog
    showChangeDialog,
    setShowChangeDialog,
    submitChange,
    isChanging: changeMutation.isPending,
    downgradeImpact: downgradeImpactQuery.data ?? null,
    isLoadingDowngradeImpact: downgradeImpactQuery.isLoading,

    // Suspend dialog
    showSuspendDialog,
    setShowSuspendDialog: (open: boolean) => {
      setShowSuspendDialog(open);
      if (!open) resetForm(); // Reset shared state on dialog close
    },
    submitSuspend,
    isSuspending: suspendMutation.isPending,
    suspendReason,
    setSuspendReason,

    // Cancel dialog
    showCancelDialog,
    setShowCancelDialog: (open: boolean) => {
      setShowCancelDialog(open);
      if (!open) resetForm(); // Reset shared state on dialog close
    },
    submitCancel,
    isCanceling: cancelMutation.isPending,
    cancelReason,
    setCancelReason,

    // Convert trial dialog
    showConvertDialog,
    setShowConvertDialog,
    submitConvert,
    isConverting: convertMutation.isPending,
    convertType,
    setConvertType,

    // Resume (no dialog — direct action)
    resumeSubscription: () => resumeMutation.mutate(undefined),
    isResuming: resumeMutation.isPending,

    // Renew (direct action)
    renewSubscription: (type: string) => renewMutation.mutate(type),
    isRenewing: renewMutation.isPending,

    // Resync (direct action)
    resyncPermissions: () => resyncMutation.mutate(undefined as never),
    isResyncing: resyncMutation.isPending,

    // Revoke
    revokeSubscription: revokeMutation.mutate,
    isRevoking: revokeMutation.isPending,

    // Change Currency
    showCurrencyDialog,
    setShowCurrencyDialog,
    newCurrency,
    setNewCurrency,
    submitChangeCurrency: () => changeCurrencyMutation.mutate(newCurrency),
    isChangingCurrency: changeCurrencyMutation.isPending,

    // Shared form state
    selectedEditionId,
    setSelectedEditionId,
    subscriptionType,
    setSubscriptionType,
    endDate,
    setEndDate,
    expiryBehavior,
    setExpiryBehavior,
    useFallback,
    setUseFallback,
    promoCode,
    setPromoCode,
    currency,
    setCurrency,
    skipPayment,
    setSkipPayment,

    // Smart promotion picker
    availablePromotions,
    selectedPromotionId,
    setSelectedPromotionId,
    selectedPromotion,
    requiresPromoCode,
    isLoadingPromotions: promotionsQuery.isLoading,

    // Refund options (for suspend/cancel)
    refundType,
    setRefundType,
    customRefundAmount,
    setCustomRefundAmount,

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
    sortBy,
    sortDirection,
    handleSortChange,
  };
}
