"use client";

import { useState, useCallback } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useI18n } from "@core/providers/i18n-provider";
import { communicationContainer } from "@modules/communication/di";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useActiveTenantScopeKey } from "@core/hooks/use-active-tenant-scope";
import type {
  NotificationTarget,
  NotificationType,
  NotificationCategory,
  NotificationTargetType,
} from "../../domain/entities/Notification";
import type { SendNotificationPayload } from "../../domain/entities/NotificationRequests";

/**
 * React hook/ViewModel orchestrating state and data flows for notification sender view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useNotificationSenderViewModel() {
  const { t } = useI18n();
  const { success, error: toastError } = useEnhancedToast();
  const { notificationSenderRepository: repo } = communicationContainer;
  const tenantScope = useActiveTenantScopeKey();

  // ─── Target Search ─────────────────────────────────────────
  const [targetSearch, setTargetSearch] = useState("");
  const [selectedTargets, setSelectedTargets] = useState<NotificationTarget[]>([]);

  const targetSearchQuery = useQuery({
    queryKey: ["notification-targets", tenantScope, targetSearch],
    queryFn: () => repo.searchTargets(targetSearch),
    enabled: targetSearch.length >= 2,
    staleTime: 30_000,
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({});

  const addTarget = useCallback((target: NotificationTarget) => {
    setSelectedTargets((prev) => {
      if (prev.some((t) => t.id === target.id && t.type === target.type)) return prev;
      return [...prev, target];
    });
    setTargetSearch("");
    setFieldErrors((prev) => ({ ...prev, targets: false }));
  }, []);

  const removeTarget = useCallback((targetId: string) => {
    setSelectedTargets((prev) => prev.filter((t) => t.id !== targetId));
  }, []);

  // ─── Form State ────────────────────────────────────────────
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<NotificationType>("Info");
  const [category, setCategory] = useState<NotificationCategory>("General");
  const [actionUrl, setActionUrl] = useState("");

  // ─── Confirmation state ───────────────────────────────────
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);

  // ─── Validation state ─────────────────────────────────────
  // Moved up to fix initialization order

  // ─── Helper: Map frontend target type to backend enum ──────
  const toBackendTarget = (
    target: NotificationTarget,
  ): { target: NotificationTargetType; userId: string | null; tenantId: string | null } => {
    switch (target.type) {
      case "admin":
        return { target: "User", userId: target.id, tenantId: null };
      case "role":
        return { target: "Role", userId: target.id, tenantId: null };
      case "tenant":
        return { target: "Tenant", userId: null, tenantId: target.id };
      default:
        return { target: "User", userId: target.id, tenantId: null };
    }
  };

  // ─── Send ──────────────────────────────────────────────────
  const sendMutation = useMutation({
    mutationFn: async (targets: NotificationTarget[]) => {
      for (const t of targets) {
        const mapping = toBackendTarget(t);
        const payload: SendNotificationPayload = {
          title,
          body: message,
          target: mapping.target,
          userId: mapping.userId,
          tenantId: mapping.tenantId,
          type,
          category,
          actionUrl: actionUrl || undefined,
        };
        await repo.send(payload);
      }
    },
    onSuccess: () => {
      success({ title: t("messaging.notifications.sendSuccess") });
      resetForm();
    },
    onError: (err: Error) => {
      toastError({
        title: t("messaging.notifications.sendError"),
        description: err?.message || undefined,
      });
    },
  });

  const validateForm = useCallback((): boolean => {
    const errors: Record<string, boolean> = {};
    if (selectedTargets.length === 0) errors.targets = true;
    if (!title.trim()) errors.title = true;
    if (!message.trim()) errors.message = true;
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      toastError({
        title: t("messaging.notifications.validationError"),
      });
      return false;
    }
    return true;
  }, [selectedTargets, title, message, toastError, t]);

  const handleSend = useCallback(() => {
    if (!validateForm()) return;
    setConfirmSendOpen(true);
  }, [validateForm]);

  const confirmSend = useCallback(() => {
    setConfirmSendOpen(false);
    sendMutation.mutate(selectedTargets);
  }, [selectedTargets, sendMutation]);

  // ─── Reset Form ───────────────────────────────────────────
  const resetForm = useCallback(() => {
    setSelectedTargets([]);
    setTitle("");
    setMessage("");
    setType("Info");
    setCategory("General");
    setActionUrl("");
    setTargetSearch("");
    setFieldErrors({});
  }, []);

  // ─── Options (aligned with backend enums) ──────────────────
  const typeOptions: { value: NotificationType; label: string }[] = [
    { value: "Info", label: t("messaging.notifications.typeInfo") },
    { value: "Success", label: t("messaging.notifications.typeSuccess") },
    { value: "Warning", label: t("messaging.notifications.typeWarning") },
    { value: "Error", label: t("messaging.notifications.typeError") },
  ];

  const categoryOptions: { value: NotificationCategory; label: string }[] = [
    { value: "General", label: t("messaging.notifications.categoryGeneral") },
    { value: "Security", label: t("messaging.notifications.categorySecurity") },
    { value: "System", label: t("messaging.notifications.categorySystem") },
    { value: "Activity", label: t("messaging.notifications.categoryActivity") },
  ];

  return {
    // Target search
    targetSearch,
    setTargetSearch,
    targetResults: targetSearchQuery.data ?? [],
    isSearchingTargets: targetSearchQuery.isLoading,
    isTargetSearchError: targetSearchQuery.isError,
    selectedTargets,
    addTarget,
    removeTarget,
    // Form
    title,
    setTitle: (v: string) => {
      setTitle(v);
      setFieldErrors((p) => ({ ...p, title: false }));
    },
    message,
    setMessage: (v: string) => {
      setMessage(v);
      setFieldErrors((p) => ({ ...p, message: false }));
    },
    type,
    setType,
    category,
    setCategory,
    actionUrl,
    setActionUrl,
    // Validation
    fieldErrors,
    // Actions
    handleSend,
    confirmSend,
    confirmSendOpen,
    setConfirmSendOpen,
    isSending: sendMutation.isPending,
    resetForm,
    // Options
    typeOptions,
    categoryOptions,
    t,
  };
}
