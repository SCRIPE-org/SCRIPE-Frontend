/* eslint-disable react-hooks/exhaustive-deps */
/**
 * CustomerAccountSubscriptions View
 *
 * CRUD view for managing customer account subscriptions to tenant plans (Tier 2).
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
import { useCustomerAccountSubscriptionsViewModel } from "../viewmodels/useCustomerAccountSubscriptionsViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import type { CustomerAccountSubscription } from "../../domain/entities/CustomerAccountSubscription";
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
 * Presentation UI component rendering the customer account subscriptions view.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
 */
export function CustomerAccountSubscriptionsView() {
  useModuleLocales(() => import("../../../locales"), "customer-account-subscriptions");
  const { t } = useI18n();
  const vm = useCustomerAccountSubscriptionsViewModel();

  // ── Custom Detail Modal State ──
  // Overrides the built-in GenericCrudView view modal with a rich, sectioned layout.
  const [detailItem, setDetailItem] = useState<CustomerAccountSubscription | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const getByIdRef = vm.getById;
  const openDetail = useCallback(
    (item: CustomerAccountSubscription) => {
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

  const config: CrudConfig<CustomerAccountSubscription> = useMemo(() => {
    const statusMap: Record<string, string> = {
      Free: t("entitlements.customerAccountSubscriptions.statusFree"),
      Trial: t("entitlements.customerAccountSubscriptions.statusTrialing"),
      Active: t("entitlements.customerAccountSubscriptions.statusActive"),
      PastDue: t("entitlements.customerAccountSubscriptions.statusPastDue"),
      Cancelled: t("entitlements.customerAccountSubscriptions.statusCancelled"),
      Expired: t("entitlements.customerAccountSubscriptions.statusExpired"),
      PendingPayment: t("entitlements.customerAccountSubscriptions.statusPendingPayment"),
    };
    return {
      titleKey: "entitlements.customerAccountSubscriptions.title",
      subtitleKey: "entitlements.customerAccountSubscriptions.description",
      resource: "customer_account_subscriptions",
      integratedToolbar: true,
      enableColumnResizing: true,
      enableDensityToggle: true,
      entityTypeKey: "entitlements.customer-account-subscription",
      columns: [
        {
          key: "customerAccountName",
          label: t("entitlements.customerAccountSubscriptions.customerAccount"),
          priority: "core",
          sortable: true,
          render: (_val: unknown, sub: CustomerAccountSubscription) => (
            <CellIdentity
              primary={sub.customerAccountName || t("entitlements.customerAccountSubscriptions.detailUnknownCustomerAccount")}
              secondary={sub.customerAccountEmail || undefined}
            />
          ),
        },
        {
          key: "planName",
          label: t("entitlements.customerAccountSubscriptions.plan"),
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
          render: (_val: unknown, sub: CustomerAccountSubscription) => (
            <CellStatusDot
              tone={SUB_STATUS_TONE[sub.status] ?? "neutral"}
              label={statusMap[sub.status] || sub.status}
            />
          ),
        },
        {
          key: "startedAt",
          label: t("entitlements.customerAccountSubscriptions.startedAt"),
          priority: "secondary",
          render: (value: string) => <CellDate value={value} format="medium" muted />,
        },
        {
          key: "expiresAt",
          label: t("entitlements.customerAccountSubscriptions.expiresAt"),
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
          label: t("entitlements.customerAccountSubscriptions.daysRemaining"),
          priority: "secondary",
          numeric: true,
          align: "end",
          render: (_val: unknown, sub: CustomerAccountSubscription) => {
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
          name: "customerAccountId",
          label: t("entitlements.customerAccountSubscriptions.customerAccount"),
          type: "server-select" as const,
          required: true,
          placeholder: t("entitlements.customerAccountSubscriptions.customerAccountSearchPlaceholder"),
          searchPlaceholder: t("entitlements.customerAccountSubscriptions.customerAccountSearchPlaceholder"),
          searchType: "server" as const,
          onServerSearch: vm.searchCustomerAccounts,
          debounceMs: 300,
          noResultsText: t("common.noResults"),
          searchingText: t("common.searching"),
          description: t("entitlements.customerAccountSubscriptions.customerAccountSearchHint"),
        },
        {
          name: "tenantPlanId",
          label: t("entitlements.customerAccountSubscriptions.plan"),
          type: "select" as const,
          required: true,
          placeholder: t("entitlements.customerAccountSubscriptions.planPlaceholder"),
          options: vm.availablePlans,
        },
        {
          name: "billingCycle",
          label: t("entitlements.customerAccountSubscriptions.billingCycle"),
          type: "select" as const,
          placeholder: t("entitlements.customerAccountSubscriptions.billingCyclePlaceholder"),
          options: [
            {
              value: "Monthly",
              label: t("entitlements.customerAccountSubscriptions.billingCycleMonthly"),
            },
            {
              value: "Yearly",
              label: t("entitlements.customerAccountSubscriptions.billingCycleYearly"),
            },
            {
              value: "Lifetime",
              label: t("entitlements.customerAccountSubscriptions.billingCycleLifetime"),
            },
          ],
        },
        {
          name: "isAutoRenew",
          label: t("entitlements.customerAccountSubscriptions.autoRenew"),
          type: "switch" as const,
          defaultValue: true,
        },
        {
          name: "promotionCode",
          label: t("entitlements.customerAccountSubscriptions.promotionCode"),
          type: "text" as const,
          placeholder: t("entitlements.customerAccountSubscriptions.promotionCodePlaceholder"),
        },
        {
          name: "notes",
          label: t("entitlements.customerAccountSubscriptions.notes"),
          type: "textarea" as const,
          placeholder: t("entitlements.customerAccountSubscriptions.notesPlaceholder"),
        },
      ],
      editFields: (sub: CustomerAccountSubscription) => [
        {
          name: "newTenantPlanId",
          label: t("entitlements.customerAccountSubscriptions.plan"),
          type: "select" as const,
          required: true,
          defaultValue: sub?.tenantPlanId,
          placeholder: t("entitlements.customerAccountSubscriptions.planPlaceholder"),
          options: vm.availablePlans,
        },
        {
          name: "billingCycle",
          label: t("entitlements.customerAccountSubscriptions.billingCycle"),
          type: "select" as const,
          required: true,
          defaultValue: sub?.billingCycle ?? "Monthly",
          options: [
            {
              value: "Monthly",
              label: t("entitlements.customerAccountSubscriptions.billingCycleMonthly"),
            },
            {
              value: "Yearly",
              label: t("entitlements.customerAccountSubscriptions.billingCycleYearly"),
            },
            {
              value: "Lifetime",
              label: t("entitlements.customerAccountSubscriptions.billingCycleLifetime"),
            },
          ],
        },
        {
          name: "reason",
          label: t("entitlements.customerAccountSubscriptions.changePlanReason"),
          type: "textarea" as const,
          placeholder: t("entitlements.customerAccountSubscriptions.changePlanReasonPlaceholder"),
        },
      ],
      getItemDisplayName: (sub: CustomerAccountSubscription) =>
        sub.customerAccountName ? `${sub.planName} — ${sub.customerAccountName}` : `${sub.planName} (${sub.customerAccountId})`,
      stickyActions: true,
      getActions: (
        _vmInstance: ReturnType<typeof useCustomerAccountSubscriptionsViewModel>,
        tFn: (key: string) => string,
      ): CrudAction<CustomerAccountSubscription>[] => [
        {
          label: tFn("common.view"),
          onClick: (item: CustomerAccountSubscription) => openDetail(item),
          variant: "ghost" as const,
          icon: <Eye className="h-4 w-4" />,
        },
        {
          label: tFn("entitlements.customerAccountSubscriptions.changePlan"),
          onClick: (item: CustomerAccountSubscription) => vm.openEditModal?.(item),
          variant: "ghost" as const,
          className: "text-info hover:text-info/80",
          icon: <ArrowLeftRight className="h-4 w-4" />,
          show: (item: CustomerAccountSubscription) => item.isActive || item.isTrialing,
        },
        {
          label: tFn("entitlements.customerAccountSubscriptions.cancel"),
          onClick: (item: CustomerAccountSubscription) => vm.cancelSubscription(item.id),
          variant: "ghost" as const,
          className: "text-destructive hover:text-destructive/80",
          icon: <XCircle className="h-4 w-4" />,
          show: (item: CustomerAccountSubscription) =>
            (item.isActive || item.isPastDue) && !item.isCancelled && !item.isExpired,
        },
        {
          label: tFn("entitlements.customerAccountSubscriptions.renew"),
          onClick: (item: CustomerAccountSubscription) => vm.renewSubscription(item.id),
          variant: "ghost" as const,
          className: "text-success hover:text-success/80",
          icon: <RefreshCw className="h-4 w-4" />,
          show: (item: CustomerAccountSubscription) => item.isCancelled,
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
