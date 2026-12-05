/* eslint-disable react-hooks/exhaustive-deps */
/**
 * UserSubscriptions View
 *
 * CRUD view for managing user subscriptions to tenant plans (Tier 2).
 *
 * Architecture compliance:
 * - Zero `any` types — all parameters properly typed
 * - Zero hardcoded strings — all via t() locale keys
 * - Custom rich detail modal replaces default GenericForm read-only view
 */
"use client";

import { useMemo, useState, useCallback } from "react";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import {
  CellIdentity,
  CellStatusDot,
  CellNumeric,
  CellDate,
  type CellStatusDotTone,
} from "@core/crud";
import { useUserSubscriptionsViewModel } from "../viewmodels/useUserSubscriptionsViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import type { UserSubscription } from "../../domain/entities/UserSubscription";
import { Eye, XCircle, RefreshCw, ArrowLeftRight } from "lucide-react";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { SubscriptionDetailModal } from "../components/SubscriptionDetailModal";

const SUB_STATUS_TONE: Record<string, CellStatusDotTone> = {
  Free: "neutral",
  Trial: "info",
  Active: "success",
  PastDue: "warning",
  Cancelled: "danger",
  Expired: "neutral",
  PendingPayment: "warning",
};

/**
 * Presentation UI component rendering the user subscriptions view.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
 */
export function UserSubscriptionsView() {
  useModuleLocales(() => import("../../../locales"), "user-subscriptions");
  const { t } = useI18n();
  const vm = useUserSubscriptionsViewModel();

  // ── Custom Detail Modal State ──
  // Overrides the built-in GenericCrudView view modal with a rich, sectioned layout.
  const [detailItem, setDetailItem] = useState<UserSubscription | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const getByIdRef = vm.getById;
  const openDetail = useCallback(
    (item: UserSubscription) => {
      // Fetch the full detail record (GetById) for comprehensive data
      getByIdRef(item.id)
        .then((fullItem) => {
          setDetailItem(fullItem ?? item);
          setDetailOpen(true);
        })
        .catch(() => {
          setDetailItem(item);
          setDetailOpen(true);
        });
    },
    [getByIdRef],
  );

  const config: CrudConfig<UserSubscription> = useMemo(() => {
    const statusMap: Record<string, string> = {
      Free: t("entitlements.userSubscriptions.statusFree"),
      Trial: t("entitlements.userSubscriptions.statusTrialing"),
      Active: t("entitlements.userSubscriptions.statusActive"),
      PastDue: t("entitlements.userSubscriptions.statusPastDue"),
      Cancelled: t("entitlements.userSubscriptions.statusCancelled"),
      Expired: t("entitlements.userSubscriptions.statusExpired"),
      PendingPayment: t("entitlements.userSubscriptions.statusPendingPayment"),
    };
    return {
      titleKey: "entitlements.userSubscriptions.title",
      subtitleKey: "entitlements.userSubscriptions.description",
      resource: "user_subscriptions",
      integratedToolbar: true,
      enableColumnResizing: true,
      enableDensityToggle: true,
      entityTypeKey: "entitlements.user-subscription",
      columns: [
        {
          key: "userName",
          label: t("entitlements.userSubscriptions.user"),
          priority: "core",
          sortable: true,
          render: (_val: unknown, sub: UserSubscription) => (
            <CellIdentity
              primary={sub.userName || t("entitlements.userSubscriptions.detailUnknownUser")}
              secondary={sub.userEmail || undefined}
            />
          ),
        },
        {
          key: "planName",
          label: t("entitlements.userSubscriptions.plan"),
          priority: "core",
          groupable: true,
          sortable: true,
          render: (value: string) => <span className="font-medium text-nx-ink">{value}</span>,
        },
        {
          key: "status",
          label: t("common.status"),
          priority: "core",
          groupable: true,
          render: (_val: unknown, sub: UserSubscription) => (
            <CellStatusDot
              tone={SUB_STATUS_TONE[sub.status] ?? "neutral"}
              label={statusMap[sub.status] || sub.status}
            />
          ),
        },
        {
          key: "startedAt",
          label: t("entitlements.userSubscriptions.startedAt"),
          priority: "secondary",
          render: (value: string) => <CellDate value={value} format="medium" muted />,
        },
        {
          key: "expiresAt",
          label: t("entitlements.userSubscriptions.expiresAt"),
          priority: "secondary",
          render: (value: string | undefined) =>
            value ? (
              <CellDate value={value} format="medium" muted />
            ) : (
              <span className="text-sm text-nx-ink-3 tabular-nums">∞</span>
            ),
        },
        {
          key: "daysRemaining",
          label: t("entitlements.userSubscriptions.daysRemaining"),
          priority: "secondary",
          numeric: true,
          align: "end",
          render: (_val: unknown, sub: UserSubscription) => {
            if (sub.daysRemaining == null) {
              return <span className="text-sm text-nx-ink-3 tabular-nums">∞</span>;
            }
            return (
              <CellNumeric
                value={sub.daysRemaining}
                suffix="d"
                tone={sub.isExpiringSoon ? "negative" : "default"}
              />
            );
          },
        },
        {
          key: "createdAt",
          label: t("common.createdAt"),
          priority: "detail",
          render: (value: string) => <CellDate value={value} format="medium" muted />,
        },
      ],
      createFields: [
        {
          name: "userId",
          label: t("entitlements.userSubscriptions.user"),
          type: "server-select" as const,
          required: true,
          placeholder: t("entitlements.userSubscriptions.userSearchPlaceholder"),
          searchPlaceholder: t("entitlements.userSubscriptions.userSearchPlaceholder"),
          searchType: "server" as const,
          onServerSearch: vm.searchUsers,
          debounceMs: 300,
          noResultsText: t("common.noResults"),
          searchingText: t("common.searching"),
          description: t("entitlements.userSubscriptions.userSearchHint"),
        },
        {
          name: "tenantPlanId",
          label: t("entitlements.userSubscriptions.plan"),
          type: "select" as const,
          required: true,
          placeholder: t("entitlements.userSubscriptions.planPlaceholder"),
          options: vm.availablePlans,
        },
        {
          name: "billingCycle",
          label: t("entitlements.userSubscriptions.billingCycle"),
          type: "select" as const,
          placeholder: t("entitlements.userSubscriptions.billingCyclePlaceholder"),
          options: [
            {
              value: "Monthly",
              label: t("entitlements.userSubscriptions.billingCycleMonthly"),
            },
            {
              value: "Yearly",
              label: t("entitlements.userSubscriptions.billingCycleYearly"),
            },
            {
              value: "Lifetime",
              label: t("entitlements.userSubscriptions.billingCycleLifetime"),
            },
          ],
        },
        {
          name: "isAutoRenew",
          label: t("entitlements.userSubscriptions.autoRenew"),
          type: "switch" as const,
          defaultValue: true,
        },
        {
          name: "promotionCode",
          label: t("entitlements.userSubscriptions.promotionCode"),
          type: "text" as const,
          placeholder: t("entitlements.userSubscriptions.promotionCodePlaceholder"),
        },
        {
          name: "notes",
          label: t("entitlements.userSubscriptions.notes"),
          type: "textarea" as const,
          placeholder: t("entitlements.userSubscriptions.notesPlaceholder"),
        },
      ],
      editFields: (sub: UserSubscription) => [
        {
          name: "newTenantPlanId",
          label: t("entitlements.userSubscriptions.plan"),
          type: "select" as const,
          required: true,
          defaultValue: sub?.tenantPlanId,
          placeholder: t("entitlements.userSubscriptions.planPlaceholder"),
          options: vm.availablePlans,
        },
        {
          name: "billingCycle",
          label: t("entitlements.userSubscriptions.billingCycle"),
          type: "select" as const,
          required: true,
          defaultValue: sub?.billingCycle ?? "Monthly",
          options: [
            {
              value: "Monthly",
              label: t("entitlements.userSubscriptions.billingCycleMonthly"),
            },
            {
              value: "Yearly",
              label: t("entitlements.userSubscriptions.billingCycleYearly"),
            },
            {
              value: "Lifetime",
              label: t("entitlements.userSubscriptions.billingCycleLifetime"),
            },
          ],
        },
        {
          name: "reason",
          label: t("entitlements.userSubscriptions.changePlanReason"),
          type: "textarea" as const,
          placeholder: t("entitlements.userSubscriptions.changePlanReasonPlaceholder"),
        },
      ],
      getItemDisplayName: (sub: UserSubscription) =>
        sub.userName ? `${sub.planName} — ${sub.userName}` : `${sub.planName} (${sub.userId})`,
      stickyActions: true,
      getActions: (
        _vmInstance: ReturnType<typeof useUserSubscriptionsViewModel>,
        tFn: (key: string) => string,
      ): CrudAction<UserSubscription>[] => [
        {
          label: tFn("common.view"),
          onClick: (item: UserSubscription) => openDetail(item),
          variant: "ghost" as const,
          icon: <Eye className="h-4 w-4" />,
        },
        {
          label: tFn("entitlements.userSubscriptions.changePlan"),
          onClick: (item: UserSubscription) => vm.openEditModal?.(item),
          variant: "ghost" as const,
          className: "text-info hover:text-info/80",
          icon: <ArrowLeftRight className="h-4 w-4" />,
          show: (item: UserSubscription) => item.isActive || item.isTrialing,
        },
        {
          label: tFn("entitlements.userSubscriptions.cancel"),
          onClick: (item: UserSubscription) => vm.cancelSubscription(item.id),
          variant: "ghost" as const,
          className: "text-destructive hover:text-destructive/80",
          icon: <XCircle className="h-4 w-4" />,
          show: (item: UserSubscription) =>
            (item.isActive || item.isPastDue) && !item.isCancelled && !item.isExpired,
        },
        {
          label: tFn("entitlements.userSubscriptions.renew"),
          onClick: (item: UserSubscription) => vm.renewSubscription(item.id),
          variant: "ghost" as const,
          className: "text-success hover:text-success/80",
          icon: <RefreshCw className="h-4 w-4" />,
          show: (item: UserSubscription) => item.isCancelled,
        },
      ],
    };
  }, [t, openDetail]);

  return (
    <>
      <GenericCrudView viewModel={vm} config={config} />
      <SubscriptionDetailModal
        open={detailOpen}
        onOpenChange={setDetailOpen}
        subscription={detailItem}
      />
    </>
  );
}
