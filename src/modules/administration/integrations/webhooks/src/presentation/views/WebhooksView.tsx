/**
 * Webhooks List View
 *
 * Main list page for webhook subscription management.
 * Renders PageHeader first, then the flat-matte system health strip,
 * segmented status filter, and GenericCrudView table.
 */
"use client";

import { useState } from "react";
import Link from "@core/routing/link";
import { GenericCrudView, CellDate, CellStatusDot } from "@core/crud";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { WebhookSubscriptionListItem } from "../../domain/entities/Webhook";
import { useWebhooksViewModel, type WebhookStatusFilter } from "../viewmodels/useWebhooksViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { usePermissions } from "@core/hooks/use-permissions";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { cn } from "@core/common/utils";
import { Eye, Plus, RefreshCw, ToggleLeft, Trash2, Webhook as WebhookIcon } from "lucide-react";
import { useRouter } from "@core/routing/navigation";
import { useModuleQueryScope } from "@core/cache";
import { WebhookCreationGuide } from "../components/WebhookCreationGuide";
import { GeneratedWebhookSecretDialog } from "../components/GeneratedWebhookSecretDialog";
import { WebhookHealthDashboard } from "../components/WebhookHealthDashboard";
import { WebhookSetupGuideLink } from "../components/WebhookSetupGuideLink";
import { useModuleLocales } from "@core/hooks/use-module-locales";

const STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: WebhookStatusFilter;
  labelKey: string;
  dot: string | null;
}> = [
  { value: "all", labelKey: "webhooks.filterAll", dot: null },
  { value: "active", labelKey: "webhooks.filterActive", dot: "bg-success" },
  { value: "inactive", labelKey: "webhooks.filterInactive", dot: "bg-nx-ink-3" },
];

const SCOPE_CONFIG: Record<string, { labelKey: string; variant: "secondary" | "outline" }> = {
  platform_only: { labelKey: "webhooks.scope.platformOnly", variant: "secondary" },
  all_tenants: { labelKey: "webhooks.scope.allTenants", variant: "secondary" },
  tenant_with_children: { labelKey: "webhooks.scope.tenantWithChildren", variant: "outline" },
  tenant_only: { labelKey: "webhooks.scope.tenantOnly", variant: "outline" },
};

/**
 * Presentation UI component rendering the webhooks list view.
 */
export function WebhooksView() {
  useModuleLocales(() => import("../../../locales"), "webhooks");

  const { t } = useI18n();
  const router = useRouter();
  const { hasPermission } = usePermissions();
  const canView =
    usePermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_VIEW) &&
    hasPermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_VIEW);
  const canCreate =
    usePermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_CREATE) &&
    hasPermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_CREATE);

  const {
    vm,
    statusFilter,
    setStatusFilter,
    getConfigBase,
    handleToggle,
    healthSummary,
    isLoadingHealth,
  } = useWebhooksViewModel(canView);
  const configBase = getConfigBase();

  const { tenantScope, epoch } = useModuleQueryScope({ requireAuth: true });
  const scopeKey = JSON.stringify([tenantScope, epoch]);
  const [showCreateGuide, setShowCreateGuide] = useState(false);
  const [createdReveal, setCreatedReveal] = useState<{
    scopeKey: string;
    id: string;
    secret: string;
  } | null>(null);
  if (createdReveal !== null && createdReveal.scopeKey !== scopeKey) {
    setCreatedReveal(null);
  }
  const activeReveal = createdReveal?.scopeKey === scopeKey ? createdReveal : null;

  const config: CrudConfig<WebhookSubscriptionListItem> = {
    titleKey: "webhooks.title",
    subtitleKey: "webhooks.description",
    resource: "webhooks",
    entityTypeKey: "integrations.webhook-subscription",
    integratedToolbar: true,
    hidePageHeader: true,
    customTableProps: {
      className:
        "[&_thead_th]:bg-nx-raised/60 [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:text-nx-ink-3 [&[data-density=default]_tbody_td]:py-2.5",
    },
    customHeaderContent: (
      <div className="flex min-w-0 flex-col gap-4">
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 flex-1 basis-60 items-start gap-3">
            <span
              aria-hidden="true"
              className="grid size-11 shrink-0 place-items-center rounded-nx-lg border border-nx-line bg-nx-raised text-nx-ink"
            >
              <WebhookIcon className="size-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold leading-tight text-nx-ink">
                {t("webhooks.title")}
              </h1>
              <p className="mt-0.5 text-sm leading-snug text-nx-ink-2">
                {t("webhooks.description")}
              </p>
            </div>
          </div>
          <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:ms-auto sm:w-auto sm:justify-end">
            <WebhookSetupGuideLink />
            {canView && (
              <Button
                type="button"
                variant="outline"
                size="default"
                className="gap-2 bg-nx-surface px-4 font-medium"
                onClick={vm.refreshItems}
              >
                <RefreshCw aria-hidden="true" className="size-4" strokeWidth={1.75} />
                {t("common.refresh")}
              </Button>
            )}
            {canCreate && (
              <Button
                type="button"
                size="default"
                className="gap-2 px-4 font-semibold"
                onClick={() => setShowCreateGuide(true)}
              >
                <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
                {t("webhooks.create")}
              </Button>
            )}
          </div>
        </header>

        {canView && <WebhookHealthDashboard summary={healthSummary} isLoading={isLoadingHealth} />}

        {canView && (
          <fieldset
            aria-label={t("webhooks.filterByStatus")}
            className="inline-flex w-full min-w-0 flex-wrap items-center gap-1 rounded-nx-md border border-nx-line bg-nx-surface p-1 sm:w-auto sm:self-start"
          >
            {STATUS_FILTER_OPTIONS.map((option) => {
              const active = statusFilter === option.value;
              return (
                <Button
                  key={option.value}
                  type="button"
                  variant="ghost"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(option.value)}
                  className={cn(
                    "h-8 min-h-8 gap-1.5 rounded-nx-sm border px-3 text-xs transition-colors duration-nx-micro max-sm:min-h-9 max-sm:flex-1",
                    active
                      ? "border-nx-line-hi bg-nx-raised font-semibold text-nx-ink hover:bg-nx-raised"
                      : "border-transparent font-medium text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink",
                  )}
                >
                  {option.dot && (
                    <span
                      aria-hidden="true"
                      className={cn("size-1.5 shrink-0 rounded-full", option.dot)}
                    />
                  )}
                  <span>{t(option.labelKey)}</span>
                </Button>
              );
            })}
          </fieldset>
        )}
      </div>
    ),
    columns: [
      {
        key: "url",
        label: t("webhooks.url"),
        sortable: true,
        priority: "core",
        render: (_val: unknown, item: WebhookSubscriptionListItem) => (
          <div className="flex min-w-0 max-w-[300px] flex-col gap-0.5">
            {item.description ? (
              <Link
                href={`/integrations/webhooks/${item.id}`}
                title={item.description}
                className="truncate text-sm font-medium text-nx-ink hover:underline"
              >
                <bdi>{item.description}</bdi>
              </Link>
            ) : null}
            <Link
              href={`/integrations/webhooks/${item.id}`}
              title={item.url}
              className="min-w-0 truncate hover:underline"
            >
              <bdi
                dir="ltr"
                className={
                  item.description
                    ? "font-mono text-xs text-nx-ink-2"
                    : "font-mono text-xs font-medium text-nx-ink"
                }
              >
                {item.url}
              </bdi>
            </Link>
          </div>
        ),
      },
      {
        key: "scope",
        label: t("webhooks.scope.label"),
        priority: "secondary",
        render: (_val: unknown, item: WebhookSubscriptionListItem) => {
          const cfg = SCOPE_CONFIG[item.scope] ?? SCOPE_CONFIG.tenant_only;
          return (
            <div className="flex flex-col items-start gap-0.5">
              <Badge variant={cfg.variant} className="text-xs font-normal">
                {t(cfg.labelKey)}
              </Badge>
              {item.tenantName && (
                <span
                  className="max-w-[140px] truncate text-xs text-nx-ink-3"
                  title={item.tenantName}
                >
                  <bdi>{item.tenantName}</bdi>
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: "events",
        label: t("webhooks.events"),
        priority: "secondary",
        render: (_val: unknown, item: WebhookSubscriptionListItem) => {
          const count = item.events.length;
          const label =
            count === 1
              ? t("webhooks.eventCount", { count })
              : t("webhooks.eventCountPlural", { count });
          return (
            <span className="inline-flex rounded-nx-sm border border-nx-line bg-nx-raised px-2 py-0.5 text-xs font-medium tabular-nums text-nx-ink-2">
              {label}
            </span>
          );
        },
      },
      {
        key: "isActive",
        label: t("webhooks.statusLabel"),
        priority: "core",
        render: (_val: unknown, item: WebhookSubscriptionListItem) => {
          if (item.isAutoDisabled) {
            return (
              <CellStatusDot
                label={t("webhooks.status.autoDisabled")}
                tone="warning"
                className="leading-normal [&>span:last-child]:py-0.5"
              />
            );
          }
          return (
            <CellStatusDot
              label={t(item.isActive ? "webhooks.status.active" : "webhooks.status.inactive")}
              tone={item.isActive ? "success" : "neutral"}
              className="leading-normal [&>span:last-child]:py-0.5"
            />
          );
        },
      },
      {
        key: "successRate",
        label: t("webhooks.stats.successRate"),
        priority: "secondary",
        numeric: true,
        render: (_val: unknown, item: WebhookSubscriptionListItem) => {
          if (item.totalDeliveries === 0) {
            return <span className="text-sm text-nx-ink-3">—</span>;
          }
          const rate = item.successRate;
          const color =
            rate >= 95 ? "text-success" : rate >= 80 ? "text-warning" : "text-destructive";
          return (
            <div className="flex items-center justify-end gap-2">
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-nx-raised-2">
                <div
                  className={`h-full rounded-full ${
                    rate >= 95 ? "bg-success" : rate >= 80 ? "bg-warning" : "bg-destructive"
                  }`}
                  style={{ width: `${Math.min(rate, 100)}%` }}
                />
              </div>
              <bdi dir="ltr" className={`text-xs font-semibold tabular-nums ${color}`}>
                {rate.toFixed(1)}%
              </bdi>
            </div>
          );
        },
      },
      {
        key: "lastDeliveryAt",
        label: t("webhooks.lastDelivery"),
        priority: "detail",
        render: (_val: unknown, item: WebhookSubscriptionListItem) => (
          <CellDate value={item.lastDeliveryAt} format="datetime" muted />
        ),
      },
    ],
    createFields: configBase.createFields || [],
    editFields: configBase.editFields || [],
    createInitialValues: configBase.createInitialValues,
    editInitialValues: configBase.editInitialValues,
    getItemDisplayName: configBase.getItemDisplayName,
    deleteService: configBase.deleteService,
    permissions: configBase.permissions,
    onCreateClick: () => setShowCreateGuide(true),
    getActions: (
      _vmInstance: unknown,
      tFn: (key: string) => string,
      handleDeleteFn?: (item: WebhookSubscriptionListItem) => void,
    ): CrudAction<WebhookSubscriptionListItem>[] => [
      {
        label: tFn("common.view"),
        onClick: (item: WebhookSubscriptionListItem) =>
          router.push(`/integrations/webhooks/${item.id}`),
        variant: "ghost" as const,
        icon: <Eye className="h-4 w-4" aria-hidden="true" />,
      },
      {
        label: tFn("webhooks.toggleStatus"),
        onClick: (item: WebhookSubscriptionListItem) => handleToggle(item.id),
        variant: "ghost" as const,
        icon: <ToggleLeft className="h-4 w-4" aria-hidden="true" />,
        requiredPermission: "webhooks.update",
      },
      {
        label: tFn("common.delete"),
        onClick: (item: WebhookSubscriptionListItem) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/90",
        icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
        requiredPermission: "webhooks.delete",
        confirmTitle: tFn("webhooks.deleteConfirmTitle"),
        confirmDescription: tFn("webhooks.deleteConfirmDesc"),
        confirmVariant: "destructive" as const,
      },
    ],
  };

  return (
    <div className="space-y-4">
      {showCreateGuide ? (
        <WebhookCreationGuide
          onCancel={() => setShowCreateGuide(false)}
          onSuccess={(created) => {
            setShowCreateGuide(false);
            vm.refreshItems();
            if (created?.secret) {
              setCreatedReveal({ scopeKey, id: created.id, secret: created.secret });
            }
          }}
        />
      ) : (
        <GenericCrudView viewModel={vm} config={config} />
      )}

      <GeneratedWebhookSecretDialog
        secret={activeReveal?.secret ?? null}
        onClose={() => setCreatedReveal(null)}
        onViewWebhook={
          activeReveal
            ? () => {
                const id = activeReveal.id;
                setCreatedReveal(null);
                router.push(`/integrations/webhooks/${id}`);
              }
            : undefined
        }
      />
    </div>
  );
}
