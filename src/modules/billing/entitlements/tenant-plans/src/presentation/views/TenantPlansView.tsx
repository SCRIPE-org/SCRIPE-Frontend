/* eslint-disable react-hooks/exhaustive-deps */
/**
 * TenantPlans View — Elevated Tier 2
 *
 * CRUD view for managing tenant-specific pricing plans with lifecycle status,
 * pricing matrix, feature catalog, and promotions.
 *
 * Architecture compliance:
 * - Zero hardcoded user-visible strings — all via t() locale keys
 * - Typed viewmodel — no `any` types
 */
"use client";

import { useMemo, useState } from "react";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import {
  CellIdentity,
  CellStatusDot,
  CellNumeric,
  CellDate,
  type CellStatusDotTone,
} from "@core/crud";
import { useTenantPlansViewModel } from "../viewmodels/useTenantPlansViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import type { TenantPlan } from "../../domain/entities/TenantPlan";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@core/ui/dialog";
import { Pencil, Trash2, Eye, Rocket, Archive, Settings2, Columns } from "lucide-react";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useRouter } from "next/navigation";

const PLAN_STATUS_TONE: Record<string, CellStatusDotTone> = {
  Published: "success",
  Active: "success",
  Draft: "warning",
  Archived: "neutral",
};

/**
 * Presentation UI component rendering the tenant plans view.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
 */
export function TenantPlansView() {
  const router = useRouter();
  useModuleLocales(() => import("../../../locales"), "tenant-plans");
  const { t } = useI18n();
  const vm = useTenantPlansViewModel();
  const [confirmAction, setConfirmAction] = useState<{
    type: "publish" | "archive";
    plan: TenantPlan;
  } | null>(null);

  const handleConfirmAction = () => {
    if (!confirmAction) return;
    if (confirmAction.type === "publish") {
      vm.publishPlan(confirmAction.plan.id);
    } else {
      vm.archivePlan(confirmAction.plan.id);
    }
    setConfirmAction(null);
  };

  const config: CrudConfig<TenantPlan> = useMemo(
    () => ({
      titleKey: "entitlements.tenantPlans.title",
      subtitleKey: "entitlements.tenantPlans.description",
      resource: "tenant_plans",
      integratedToolbar: true,
      enableColumnResizing: true,
      enableDensityToggle: true,
      stickyActions: true,
      entityTypeKey: "entitlements.tenant-plan",
      customActions: [
        {
          label: t("entitlements.tenantPlans.comparison.heroTitle"),
          onClick: async () => {
            router.push("/entitlements/tenant-plans/compare");
          },
          variant: "outline" as const,
          icon: <Columns className="h-4 w-4" />,
        },
      ],
      onCreateClick: () => router.push("/entitlements/tenant-plans/create"),
      columns: [
        {
          key: "name",
          label: t("entitlements.tenantPlans.planName"),
          priority: "core",
          sortable: true,
          render: (_val: unknown, plan: TenantPlan) => (
            <CellIdentity
              primary={plan.name}
              leading={
                plan.color ? (
                  <span
                    className="block h-3 w-3 rounded-full ring-1 ring-nx-line"
                    style={{ backgroundColor: plan.color }}
                  />
                ) : undefined
              }
              trailing={
                plan.badgeText ? (
                  <Badge variant="outline" className="text-xs">
                    {plan.badgeText}
                  </Badge>
                ) : undefined
              }
            />
          ),
        },
        {
          key: "status",
          label: t("common.status"),
          priority: "core",
          groupable: true,
          render: (_val: unknown, plan: TenantPlan) => (
            <CellStatusDot
              tone={PLAN_STATUS_TONE[plan.status] ?? "neutral"}
              label={plan.status}
            />
          ),
        },
        {
          key: "pricing",
          label: t("entitlements.tenantPlans.pricing"),
          priority: "core",
          numeric: true,
          align: "end",
          render: (_val: unknown, plan: TenantPlan) => (
            <span className="text-sm font-medium tabular-nums text-success">
              {plan.formattedStartingPrice}
            </span>
          ),
        },
        {
          key: "cycles",
          label: t("entitlements.tenantPlans.billingCycles"),
          priority: "detail",
          render: (_val: unknown, plan: TenantPlan) => (
            <div className="flex flex-wrap gap-1">
              {plan.supportedCycles.map((cycle) => (
                <Badge key={cycle} variant="outline" className="text-xs">
                  {cycle}
                </Badge>
              ))}
              {plan.supportedCycles.length === 0 && (
                <span className="text-xs text-nx-ink-3">—</span>
              )}
            </div>
          ),
        },
        {
          key: "maxUsers",
          label: t("entitlements.tenantPlans.maxUsers"),
          priority: "secondary",
          numeric: true,
          align: "end",
          render: (_val: unknown, plan: TenantPlan) => (
            <span className="tabular-nums">{plan.maxUsersDisplay}</span>
          ),
        },
        {
          key: "activeSubscriberCount",
          label: t("entitlements.tenantPlans.subscribers"),
          priority: "secondary",
          numeric: true,
          align: "end",
          render: (_val: unknown, plan: TenantPlan) => (
            <CellNumeric
              value={plan.activeSubscriberCount}
              tone={plan.hasActiveSubscribers ? "default" : "muted"}
              emphasize={plan.hasActiveSubscribers}
            />
          ),
        },
        {
          key: "tierLevel",
          label: t("entitlements.tenantPlans.tier"),
          priority: "detail",
          numeric: true,
          align: "end",
          render: (_val: unknown, plan: TenantPlan) => <CellNumeric value={plan.tierLevel} />,
        },
        {
          key: "trialDays",
          label: t("entitlements.tenantPlans.trialDays"),
          priority: "detail",
          numeric: true,
          align: "end",
          render: (_val: unknown, plan: TenantPlan) =>
            plan.hasTrial ? (
              <CellNumeric value={plan.trialDays} suffix="d" />
            ) : (
              <CellNumeric value={null} />
            ),
        },
        {
          key: "createdAt",
          label: t("common.createdAt"),
          priority: "detail",
          render: (value: string) => <CellDate value={value} format="medium" muted />,
        },
      ],
      getItemDisplayName: (plan: TenantPlan) => plan.name,
      deleteService: (id: string) => vm.deleteItem(id),
      getActions: (
        vmInstance: ReturnType<typeof useTenantPlansViewModel>,
        tFn: (key: string) => string,
        handleDeleteFn: ((item: TenantPlan) => void) | undefined
      ): CrudAction<TenantPlan>[] => [
        {
          label: tFn("common.view"),
          onClick: (item: TenantPlan) => {
            router.push(`/entitlements/tenant-plans/${item.id}`);
          },
          variant: "ghost" as const,
          icon: <Eye className="h-4 w-4" />,
        },
        {
          label: tFn("entitlements.tenantPlans.managePlan"),
          onClick: (item: TenantPlan) => vmInstance.navigateToDetail(item.id),
          variant: "ghost" as const,
          icon: <Settings2 className="h-4 w-4" />,
        },
        {
          label: tFn("common.edit"),
          onClick: (item: TenantPlan) => {
            router.push(`/entitlements/tenant-plans/${item.id}/edit`);
          },
          variant: "ghost" as const,
          icon: <Pencil className="h-4 w-4" />,
          show: (item: TenantPlan) => !item.isArchived,
        },
        {
          label: tFn("entitlements.tenantPlans.publish"),
          onClick: (item: TenantPlan) => setConfirmAction({ type: "publish", plan: item }),
          variant: "ghost" as const,
          className: "text-success hover:text-success/80",
          icon: <Rocket className="h-4 w-4" />,
          show: (item: TenantPlan) => item.isDraft,
        },
        {
          label: tFn("entitlements.tenantPlans.archive"),
          onClick: (item: TenantPlan) => setConfirmAction({ type: "archive", plan: item }),
          variant: "ghost" as const,
          className: "text-nx-warning-strong hover:text-nx-warning-strong hover:opacity-80",
          icon: <Archive className="h-4 w-4" />,
          show: (item: TenantPlan) => item.isPublished,
        },
        {
          label: tFn("common.delete"),
          onClick: (item: TenantPlan) => handleDeleteFn?.(item),
          variant: "ghost" as const,
          className: "text-destructive hover:text-destructive/80",
          icon: <Trash2 className="h-4 w-4" />,
          show: (item: TenantPlan) => item.isDraft && !item.hasActiveSubscribers,
        },
      ],
    }),

    [t]
  );

  return (
    <>
      <GenericCrudView viewModel={vm} config={config} />

      {/* Publish / Archive Confirmation Dialog */}
      <Dialog open={!!confirmAction} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {confirmAction?.type === "publish" ? (
                <>
                  <Rocket className="h-4 w-4 text-success" />{" "}
                  {t("entitlements.tenantPlans.publish")}
                </>
              ) : (
                <>
                  <Archive className="h-4 w-4 text-nx-warning-strong" />{" "}
                  {t("entitlements.tenantPlans.archive")}
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.type === "publish"
                ? t("entitlements.tenantPlans.publishDesc")
                : t("entitlements.tenantPlans.archiveDesc")}
              <span className="mt-1 block font-medium text-nx-ink">{confirmAction?.plan.name}</span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmAction(null)}>
              {t("common.cancel")}
            </Button>
            <Button
              onClick={handleConfirmAction}
              loading={vm.isPublishing || vm.isArchiving}
              className={
                confirmAction?.type === "publish"
                  ? "bg-success text-success-foreground hover:bg-success/90"
                  : "bg-warning text-warning-foreground hover:bg-warning/90"
              }
            >
              {confirmAction?.type === "publish"
                ? t("entitlements.tenantPlans.publish")
                : t("entitlements.tenantPlans.archive")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
