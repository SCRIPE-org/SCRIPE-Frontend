/**
 * Webhooks Flagship Command Center & List View
 *
 * Orchestrates the 5-card KPI ribbon (with inline ECharts sparkline),
 * circuit-breaker alert, semantic status pill tabs, environment filter,
 * zero-secret GenericCrudView table, and Bottom 3-Card Intelligence Deck.
 */
"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Gauge,
  Pencil,
  Plus,
  Radio,
  RefreshCw,
  ToggleLeft,
  Trash2,
  Eye,
  Webhook as WebhookIcon,
} from "lucide-react";
import {
  GenericCrudView,
  CellAvatar,
  CellDate,
  CellIdentity,
  CellStatusDot,
  UsageMeterCell,
} from "@core/crud";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { usePermissions } from "@core/hooks/use-permissions";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useRouter } from "@core/routing/navigation";
import { useModuleQueryScope } from "@core/cache";
import { resolveIntlLocale } from "@core/common/utils";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { CopyIdInline } from "@core/ui/copy-id-inline";
import { ScripeSparkline } from "@core/ui/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { StatGrid, type StatGridItem } from "@core/ui/stat-card";
import { StatusPillTabs, type StatusPillTabItem } from "@core/ui/status-pill-tabs";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import type { WebhookSubscriptionListItem } from "../../domain/entities/Webhook";
import {
  WEBHOOK_ENVIRONMENTS,
  extractSafeWebhookHost,
  type WebhookEnvironment,
} from "../../domain/entities/WebhookMetadata";
import {
  useWebhooksViewModel,
  type WebhookEnvironmentFilter,
  type WebhookStatusFilter,
} from "../viewmodels/useWebhooksViewModel";
import { useWebhookDashboardSummary } from "../viewmodels/useWebhookDashboardSummary";
import { webhookEventLabel } from "../webhookEventLabel";
import {
  formatCompactCount,
  resolveWebhookEnvironmentBadgeVariant,
  resolveWebhookIcon,
  resolveWebhookIconTone,
} from "../webhookVisualMeta";
import { WebhookCreationGuide } from "../components/WebhookCreationGuide";
import { GeneratedWebhookSecretDialog } from "../components/GeneratedWebhookSecretDialog";
import { WebhookSetupGuideLink } from "../components/WebhookSetupGuideLink";
import { WebhookIntelligenceDeck } from "../components/WebhookIntelligenceDeck";

const DASHBOARD_DAYS = 30;

const SCOPE_CONFIG: Record<string, { labelKey: string; variant: "secondary" | "outline" }> = {
  platform_only: { labelKey: "webhooks.scope.platformOnly", variant: "secondary" },
  all_tenants: { labelKey: "webhooks.scope.allTenants", variant: "secondary" },
  tenant_with_children: { labelKey: "webhooks.scope.tenantWithChildren", variant: "outline" },
  tenant_only: { labelKey: "webhooks.scope.tenantOnly", variant: "outline" },
};

function isStatusFilter(value: string): value is WebhookStatusFilter {
  return value === "all" || value === "active" || value === "auto_disabled" || value === "inactive";
}

function isEnvironmentFilter(value: string): value is WebhookEnvironmentFilter {
  return (
    value === "all" ||
    (WEBHOOK_ENVIRONMENTS as readonly string[]).includes(value as WebhookEnvironment)
  );
}

/**
 * Presentation UI component rendering the flagship Webhooks Command Center view.
 */
export function WebhooksView() {
  useModuleLocales(() => import("../../../locales"), "webhooks");

  const { t, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const router = useRouter();
  const { hasPermission } = usePermissions();
  const canView =
    usePermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_VIEW) &&
    hasPermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_VIEW);
  const canCreate =
    usePermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_CREATE) &&
    hasPermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_CREATE);
  const isWebhookFieldRestricted = useIsFieldRestricted("webhooks");
  const isIntegrationFieldRestricted = useIsFieldRestricted("integrations");
  const isFieldRestricted = (field: string) =>
    isWebhookFieldRestricted(field) || isIntegrationFieldRestricted(field);
  const isUrlRestricted = isFieldRestricted("url");
  const isNameRestricted = isFieldRestricted("name");
  const isDescriptionRestricted = isFieldRestricted("description");
  const isEventsRestricted = isFieldRestricted("events");
  const isOwnerRestricted = isFieldRestricted("ownerName") || isFieldRestricted("ownerUserId");

  const {
    vm,
    statusFilter,
    setStatusFilter,
    environmentFilter,
    setEnvironmentFilter,
    getConfigBase,
    handleToggle,
    healthSummary,
    isLoadingHealth,
  } = useWebhooksViewModel(canView);
  const configBase = getConfigBase();

  const activeEnvParam = environmentFilter === "all" ? undefined : environmentFilter;
  const dashboard = useWebhookDashboardSummary(DASHBOARD_DAYS, activeEnvParam, canView);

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

  const summary = dashboard.summary;
  const kpiLoading =
    canView && dashboard.isLoading && isLoadingHealth && !summary && !healthSummary;

  const totalEndpoints = summary?.totalEndpoints ?? healthSummary?.totalEndpoints ?? 0;
  const activeEndpoints = summary?.activeEndpoints ?? healthSummary?.activeEndpoints ?? 0;
  const disabledEndpoints = summary?.disabledEndpoints ?? healthSummary?.disabledEndpoints ?? 0;
  const autoDisabledEndpoints =
    summary?.autoDisabledEndpoints ?? healthSummary?.autoDisabledEndpoints ?? 0;
  const inactiveEndpoints = Math.max(0, disabledEndpoints - autoDisabledEndpoints);
  const activePct = totalEndpoints > 0 ? Math.round((activeEndpoints / totalEndpoints) * 100) : 0;

  const activeDays = summary?.days ?? DASHBOARD_DAYS;
  const totalDeliveries = summary?.totalDeliveriesPeriod ?? healthSummary?.last24hTotal ?? 0;
  const hasTraffic = totalDeliveries > 0;
  const successRate = summary?.successRatePct ?? healthSummary?.systemSuccessRate ?? 0;
  const failedOrDlq = summary
    ? summary.deadLetteredCount > 0
      ? summary.deadLetteredCount
      : summary.failedCount
    : (healthSummary?.totalDeadLettered ?? 0);
  const retryingCount = summary?.retryingCount ?? healthSummary?.totalRetrying ?? 0;
  const avgLatency = summary?.avgLatencyMs ?? healthSummary?.avgLatencyMs ?? 0;

  const sparklineValues = (summary?.dailyTrend ?? []).map(
    (point) => point.total ?? point.delivered + point.failed,
  );
  const sparklineLabels = (summary?.dailyTrend ?? []).map((point) => point.date);

  const kpiItems: StatGridItem[] = [
    {
      id: "active-endpoints",
      label: t("webhooks.flagship.kpi.activeEndpoints"),
      value: numbers.format(activeEndpoints),
      icon: Radio,
      featured: true,
      isLoading: kpiLoading,
      subtitle: t("webhooks.flagship.kpi.ofTotal", { pct: activePct }),
      progress: {
        value: activePct,
        max: 100,
        label: t("webhooks.flagship.kpi.ofTotal", { pct: activePct }),
      },
    },
    {
      id: "success-rate",
      label: t("webhooks.flagship.kpi.successRate"),
      value: hasTraffic ? <bdi dir="ltr">{successRate.toFixed(1)}%</bdi> : "—",
      icon: CheckCircle2,
      isLoading: kpiLoading,
      tone: !hasTraffic
        ? "neutral"
        : successRate >= 95
          ? "success"
          : successRate >= 80
            ? "warning"
            : "danger",
      subtitle: summary
        ? t("webhooks.flagship.kpi.daysWindow", { days: activeDays })
        : t("webhooks.health.system"),
      progress: hasTraffic
        ? {
            value: successRate,
            max: 100,
            variant: successRate >= 95 ? "default" : successRate >= 80 ? "warning" : "danger",
          }
        : undefined,
    },
    {
      id: "total-deliveries",
      label: t("webhooks.flagship.kpi.totalDeliveries", { days: activeDays }),
      value: formatCompactCount(totalDeliveries, language),
      icon: Activity,
      isLoading: kpiLoading,
      trend:
        summary?.deltaPct != null && Number.isFinite(summary.deltaPct)
          ? { value: Number(summary.deltaPct.toFixed(1)) }
          : undefined,
      sparkline: (
        <ScripeSparkline
          values={sparklineValues}
          labels={sparklineLabels}
          ariaLabel={t("webhooks.flagship.kpi.sparklineAria")}
          periodColumnLabel={t("webhooks.flagship.kpi.sparklinePeriod")}
          valueColumnLabel={t("webhooks.flagship.kpi.sparklineValue")}
          valueFormatter={(v) => numbers.format(v)}
          height={40}
        />
      ),
    },
    {
      id: "failed-dead-letters",
      label: t("webhooks.flagship.kpi.failedDeadLetters"),
      value: numbers.format(failedOrDlq),
      icon: AlertTriangle,
      isLoading: kpiLoading,
      tone: failedOrDlq > 0 ? "danger" : "neutral",
      subtitle:
        failedOrDlq > 0 ? t("webhooks.health.needsAttention") : t("webhooks.health.allClear"),
      action:
        failedOrDlq > 0
          ? {
              label: t("webhooks.flagship.kpi.viewAction"),
              onClick: () =>
                setStatusFilter(autoDisabledEndpoints > 0 ? "auto_disabled" : "inactive"),
            }
          : undefined,
    },
    {
      id: "avg-latency",
      label: t("webhooks.flagship.kpi.avgLatency"),
      value: avgLatency > 0 ? <bdi dir="ltr">{numbers.format(Math.round(avgLatency))}</bdi> : "—",
      suffix: avgLatency > 0 ? t("webhooks.flagship.kpi.msUnit") : undefined,
      icon: Gauge,
      isLoading: kpiLoading,
      subtitle:
        retryingCount > 0
          ? t("webhooks.flagship.kpi.retryingHint", { count: retryingCount })
          : t("webhooks.health.idle"),
    },
  ];

  const countsKnown = Boolean(summary || healthSummary);
  const statusPillItems: StatusPillTabItem[] = [
    {
      key: "all",
      label: t("webhooks.flagship.statusPills.all"),
      count: countsKnown ? totalEndpoints : undefined,
      tone: "neutral",
    },
    {
      key: "active",
      label: t("webhooks.flagship.statusPills.active"),
      count: countsKnown ? activeEndpoints : undefined,
      tone: "success",
    },
    {
      key: "auto_disabled",
      label: t("webhooks.flagship.statusPills.autoDisabled"),
      count: countsKnown ? autoDisabledEndpoints : undefined,
      tone: "warning",
    },
    {
      key: "inactive",
      label: t("webhooks.flagship.statusPills.inactive"),
      count: countsKnown ? inactiveEndpoints : undefined,
      tone: "neutral",
    },
  ];

  const filteredItems = vm.items.filter((item) => {
    const isAuto = item.isAutoDisabled || dashboard.autoDisabledIds.has(item.id);
    if (statusFilter === "auto_disabled" && !isAuto) {
      return false;
    }
    if (statusFilter === "inactive" && isAuto) {
      return false;
    }
    return true;
  });

  const displayVm =
    statusFilter === "auto_disabled" || statusFilter === "inactive"
      ? {
          ...vm,
          items: filteredItems,
          pagination: {
            ...vm.pagination,
            itemsCount:
              statusFilter === "auto_disabled" && countsKnown
                ? autoDisabledEndpoints
                : statusFilter === "inactive" && countsKnown
                  ? inactiveEndpoints
                  : filteredItems.length,
          },
        }
      : vm;

  const refreshAll = () => {
    vm.refreshItems();
    dashboard.refetch();
  };

  const config: CrudConfig<WebhookSubscriptionListItem> = {
    titleKey: "webhooks.title",
    subtitleKey: "webhooks.description",
    resource: "webhooks",
    entityTypeKey: "integrations.webhook-subscription",
    integratedToolbar: true,
    hidePageHeader: true,
    stickyActions: true,
    toolbarContent: canView ? (
      <div className="flex items-center gap-2">
        <Select
          value={environmentFilter}
          onValueChange={(next) => {
            if (isEnvironmentFilter(next)) setEnvironmentFilter(next);
          }}
        >
          <SelectTrigger
            aria-label={t("webhooks.flagship.table.envFilter")}
            className="h-9 min-w-[152px] rounded-xl bg-nx-surface text-xs"
          >
            <SelectValue placeholder={t("webhooks.flagship.table.allEnvs")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("webhooks.flagship.table.allEnvs")}</SelectItem>
            {WEBHOOK_ENVIRONMENTS.map((env) => (
              <SelectItem key={env} value={env}>
                {t(`webhooks.flagship.environments.${env}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    ) : undefined,
    customHeaderContent: (
      <div className="flex min-w-0 flex-col gap-4">
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 flex-1 basis-60 items-start gap-3">
            <span
              aria-hidden="true"
              className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#133a27] bg-[#133a27] text-nx-accent-fill dark:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_32%,transparent)]"
            >
              <WebhookIcon className="size-5" strokeWidth={1.85} />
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
            <WebhookSetupGuideLink
              variant="outline"
              size="default"
              className="gap-2 bg-nx-surface px-4 font-medium"
            />
            {canView && (
              <Button
                type="button"
                variant="outline"
                size="default"
                className="gap-2 bg-nx-surface px-4 font-medium"
                onClick={refreshAll}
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

        {canView && autoDisabledEndpoints > 0 && (
          <Alert variant="warning">
            <AlertTriangle aria-hidden="true" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <AlertTitle>{t("webhooks.flagship.kpi.autoDisabledAlertTitle")}</AlertTitle>
                <AlertDescription>
                  {t("webhooks.flagship.kpi.autoDisabledAlertDesc", {
                    count: autoDisabledEndpoints,
                  })}
                </AlertDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStatusFilter("auto_disabled")}
              >
                {t("webhooks.flagship.kpi.reviewNow")}
              </Button>
            </div>
          </Alert>
        )}

        {canView && <StatGrid items={kpiItems} columns={5} layout="reference" />}

        {canView && (
          <StatusPillTabs
            items={statusPillItems}
            activeKey={statusFilter}
            loading={kpiLoading}
            ariaLabel={t("webhooks.filterByStatus")}
            onChange={(key) => {
              if (isStatusFilter(key)) setStatusFilter(key);
            }}
          />
        )}
      </div>
    ),
    customFooterContent: canView ? (
      <WebhookIntelligenceDeck
        summary={summary}
        isLoading={dashboard.isLoading}
        isUnavailable={dashboard.isUnavailable}
        canCreate={canCreate}
        days={activeDays}
        onCreateClick={() => setShowCreateGuide(true)}
        onReviewAutoDisabled={() => setStatusFilter("auto_disabled")}
      />
    ) : undefined,
    columns: [
      {
        key: "url",
        label: t("webhooks.flagship.table.endpoint"),
        sortable: true,
        priority: "core",
        width: "212px",
        minWidth: 196,
        render: (_val: unknown, item: WebhookSubscriptionListItem) => {
          const Icon = resolveWebhookIcon(item.iconKey, item.useCase);
          const isAuto = item.isAutoDisabled || dashboard.autoDisabledIds.has(item.id);
          const iconTone = isAuto
            ? "warning"
            : resolveWebhookIconTone(item.iconColor, item.useCase);
          const safeHost = isUrlRestricted ? "" : extractSafeWebhookHost(item.url);
          const secondaryText = isUrlRestricted
            ? t("webhooks.flagship.posture.restricted")
            : safeHost || "—";
          const primaryText =
            (!isNameRestricted ? item.name : null) ||
            (!isDescriptionRestricted ? item.description : null) ||
            safeHost ||
            t("webhooks.untitled");
          return (
            <CellIdentity
              className="w-full max-w-[196px]"
              icon={Icon}
              iconAppearance="plain"
              iconTone={iconTone}
              href={`/integrations/webhooks/${item.id}`}
              primary={<bdi>{primaryText}</bdi>}
              secondary={
                isUrlRestricted || !safeHost ? (
                  <span className="text-xs text-nx-ink-3">{secondaryText}</span>
                ) : (
                  <CopyIdInline
                    value={item.url}
                    displayValue={safeHost}
                    copyLabel={t("webhooks.copyUrl")}
                    copiedLabel={t("webhooks.urlCopied")}
                    className="max-w-full"
                  />
                )
              }
            />
          );
        },
      },
      {
        key: "environment",
        label: t("webhooks.flagship.table.environment"),
        priority: "secondary",
        width: "90px",
        minWidth: 88,
        render: (_val: unknown, item: WebhookSubscriptionListItem) => {
          const env = item.environment ?? "Production";
          return (
            <div className="whitespace-nowrap">
              <Badge
                variant={resolveWebhookEnvironmentBadgeVariant(env)}
                className="px-2 py-0.5 text-xs font-medium"
              >
                {t(`webhooks.flagship.environments.${env}`)}
              </Badge>
            </div>
          );
        },
      },
      {
        key: "scope",
        label: t("webhooks.flagship.table.scope"),
        priority: "secondary",
        width: "134px",
        minWidth: 130,
        render: (_val: unknown, item: WebhookSubscriptionListItem) => {
          const cfg = SCOPE_CONFIG[item.scope] ?? SCOPE_CONFIG.tenant_only;
          return (
            <div className="flex max-w-full flex-col items-start gap-0.5">
              <Badge
                variant={cfg.variant}
                className="max-w-full whitespace-nowrap border-transparent bg-[color:color-mix(in_srgb,var(--nx-raised)_85%,var(--nx-surface))] px-1.5 py-0.5 text-xs font-normal text-nx-ink-2"
              >
                {t(cfg.labelKey)}
              </Badge>
              {item.tenantName && (
                <span className="max-w-full truncate text-xs text-nx-ink-3" title={item.tenantName}>
                  <bdi>{item.tenantName}</bdi>
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: "events",
        label: t("webhooks.flagship.table.events"),
        priority: "secondary",
        width: "170px",
        minWidth: 162,
        render: (_val: unknown, item: WebhookSubscriptionListItem) => {
          if (isEventsRestricted) {
            return (
              <span className="text-xs text-nx-ink-3">
                {t("webhooks.flagship.posture.restricted")}
              </span>
            );
          }
          if (!item.events.length) {
            return <span className="text-xs text-nx-ink-3">—</span>;
          }
          const first = item.events[0]!;
          const extra = item.events.length - 1;
          return (
            <div className="flex max-w-full flex-nowrap items-center gap-1 whitespace-nowrap">
              <span className="min-w-0 max-w-[130px] truncate rounded-md bg-[color:color-mix(in_srgb,var(--nx-raised)_85%,var(--nx-surface))] px-2 py-0.5 text-xs font-normal text-nx-ink-2">
                {webhookEventLabel(t, first)}
              </span>
              {extra > 0 && (
                <span className="shrink-0 rounded-md bg-[color:color-mix(in_srgb,var(--nx-raised)_85%,var(--nx-surface))] px-1.5 py-0.5 text-xs font-medium text-nx-ink-3 tabular-nums">
                  <bdi dir="ltr">+{extra}</bdi>
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: "deliveries30d",
        label: t("webhooks.flagship.table.deliveries30d"),
        priority: "secondary",
        width: "110px",
        minWidth: 106,
        render: (_val: unknown, item: WebhookSubscriptionListItem) => {
          const usage = dashboard.usageByWebhookId.get(item.id);
          const count = usage?.deliveriesInPeriod ?? item.totalDeliveries;
          if (!count) {
            return (
              <div className="w-full">
                <span className="text-xs text-nx-ink-3">—</span>
              </div>
            );
          }
          const periodTotal = summary?.totalDeliveriesPeriod ?? 0;
          const ceiling = Math.max(periodTotal, count, 1);
          const rawSharePct = periodTotal > 0 ? (count / periodTotal) * 100 : 0;
          const shareLabel =
            periodTotal > 0
              ? Math.round(rawSharePct) === 0
                ? "<1%"
                : `${Math.round(rawSharePct)}%`
              : undefined;
          const rate = usage?.successRatePct ?? item.successRate;
          const isAuto =
            usage?.isAutoDisabled || item.isAutoDisabled || dashboard.autoDisabledIds.has(item.id);
          const variant = isAuto ? "warning" : rate < 80 ? "danger" : "default";
          return (
            <div className="w-full min-w-[82px]">
              <UsageMeterCell
                value={count}
                max={ceiling}
                variant={variant}
                primaryMetric={formatCompactCount(count, language)}
                secondaryMetric={shareLabel}
              />
            </div>
          );
        },
      },
      {
        key: "isActive",
        label: t("webhooks.flagship.table.status"),
        priority: "core",
        width: "116px",
        minWidth: 112,
        render: (_val: unknown, item: WebhookSubscriptionListItem) => {
          if (item.isAutoDisabled || dashboard.autoDisabledIds.has(item.id)) {
            return (
              <div className="whitespace-nowrap">
                <CellStatusDot
                  label={t("webhooks.status.autoDisabled")}
                  tone="warning"
                  className="leading-normal [&>span:last-child]:py-0.5"
                />
              </div>
            );
          }
          return (
            <div className="whitespace-nowrap">
              <CellStatusDot
                label={t(item.isActive ? "webhooks.status.active" : "webhooks.status.inactive")}
                tone={item.isActive ? "success" : "neutral"}
                className="leading-normal [&>span:last-child]:py-0.5"
              />
            </div>
          );
        },
      },
      {
        key: "ownerName",
        label: t("webhooks.flagship.table.owner"),
        priority: "detail",
        defaultHidden: true,
        width: "136px",
        minWidth: 128,
        render: (_val: unknown, item: WebhookSubscriptionListItem) =>
          isOwnerRestricted ? (
            <span className="text-xs text-nx-ink-3">
              {t("webhooks.flagship.posture.restricted")}
            </span>
          ) : item.ownerName ? (
            <CellAvatar
              name={item.ownerName}
              initials={item.ownerInitials ?? undefined}
              size="sm"
              className="max-w-full"
            />
          ) : (
            <span className="block truncate whitespace-nowrap text-xs text-nx-ink-3">
              {t("webhooks.flagship.owner.unassigned")}
            </span>
          ),
      },
      {
        key: "lastDeliveryAt",
        label: t("webhooks.flagship.table.lastDelivery"),
        priority: "secondary",
        width: "106px",
        minWidth: 102,
        render: (_val: unknown, item: WebhookSubscriptionListItem) => (
          <div className="whitespace-nowrap">
            {item.lastDeliveryAt ? (
              <CellDate value={item.lastDeliveryAt} format="medium" muted />
            ) : (
              <span className="text-xs text-nx-ink-3">
                {t("webhooks.flagship.table.neverDelivered")}
              </span>
            )}
          </div>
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
        label: tFn("common.edit"),
        onClick: (item: WebhookSubscriptionListItem) =>
          router.push(`/integrations/webhooks/${item.id}/edit`),
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
        requiredPermission: "webhooks.update",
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
            refreshAll();
            if (created?.secret) {
              setCreatedReveal({ scopeKey, id: created.id, secret: created.secret });
            }
          }}
        />
      ) : (
        <GenericCrudView viewModel={displayVm} config={config} />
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
