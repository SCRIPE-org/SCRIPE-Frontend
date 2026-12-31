// FILE-EXCEPTION: file length
/**
 * Webhooks Flagship Command Center & List View (`CN-VR-25` + `scripe_webhooks_command_center.png`).
 *
 * Orchestrates:
 * - Header actions: View Failed Deliveries, Replay Events (permission-gated), Refresh, Create Webhook
 * - 5-card KPI ribbon with inline-start icons & honest deltas (zero fabricated baselines)
 * - 4-tab Command Center: Endpoints | Deliveries | Event catalog | Failed events
 * - 2-column Endpoints workspace: 8-col DataGrid (0 hidden, zero Signing Secret column) +
 *   cross-endpoint Recent Deliveries table + sticky Event Volume / Integration Guidance rail
 */
"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Eye,
  Gauge,
  Layers,
  Pencil,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Send,
  ToggleLeft,
  Trash2,
  Webhook as WebhookIcon,
} from "lucide-react";
import { GenericCrudView, CellAvatar, CellDate, CellIdentity, CellStatusDot } from "@core/crud";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { StatGrid, type StatGridItem } from "@core/ui/stat-card";
import { StatusPillTabs, type StatusPillTabItem } from "@core/ui/status-pill-tabs";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import type { WebhookSubscriptionListItem } from "../../domain/entities/Webhook";
import type { RecentDeliveryStatusFilter } from "../../domain/interfaces/IWebhookService";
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
import { useWebhookOwnerOptions } from "../viewmodels/useWebhookOwnerOptions";
import { useWebhookRecentDeliveries } from "../viewmodels/useWebhookRecentDeliveries";
import { useWebhookEvents } from "../viewmodels/useWebhookEvents";
import { webhookEventLabel } from "../webhookEventLabel";
import {
  resolveWebhookEnvironmentBadgeVariant,
  resolveWebhookIcon,
  resolveWebhookIconTone,
} from "../webhookVisualMeta";
import { WebhookCreationGuide } from "../components/WebhookCreationGuide";
import { GeneratedWebhookSecretDialog } from "../components/GeneratedWebhookSecretDialog";
import { WebhookRecentDeliveriesCard } from "../components/WebhookRecentDeliveriesCard";
import { WebhookEventCatalogPanel } from "../components/WebhookEventCatalogPanel";
import { WebhookCommandCenterRail } from "../components/WebhookCommandCenterRail";

type CommandCenterTab = "endpoints" | "deliveries" | "catalog" | "failed";
type HealthFilter = "all" | "healthy" | "degraded" | "auto_disabled" | "idle";

const DASHBOARD_DAYS = 30;
const UNASSIGNED_OWNER_FILTER = "__unassigned__";

function isStatusFilter(value: string): value is WebhookStatusFilter {
  return value === "all" || value === "active" || value === "auto_disabled" || value === "inactive";
}

function isEnvironmentFilter(value: string): value is WebhookEnvironmentFilter {
  return (
    value === "all" ||
    (WEBHOOK_ENVIRONMENTS as readonly string[]).includes(value as WebhookEnvironment)
  );
}

function isCommandCenterTab(value: string): value is CommandCenterTab {
  return (
    value === "endpoints" || value === "deliveries" || value === "catalog" || value === "failed"
  );
}

function isHealthFilter(value: string): value is HealthFilter {
  return (
    value === "all" ||
    value === "healthy" ||
    value === "degraded" ||
    value === "auto_disabled" ||
    value === "idle"
  );
}

function resolveEndpointHealth(
  item: WebhookSubscriptionListItem,
  isAutoDisabled: boolean,
  usageRate: number | undefined,
  usageTotal: number,
): Exclude<HealthFilter, "all"> {
  if (isAutoDisabled) return "auto_disabled";
  if (usageTotal === 0) return "idle";
  const rate = usageRate ?? item.successRate;
  return rate >= 95 ? "healthy" : "degraded";
}

function formatSignedNumber(value: number, decimals = 0): string {
  const formatted = decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));
  return value > 0 ? `+${formatted}` : formatted;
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
  const canUpdate =
    usePermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_UPDATE) &&
    hasPermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_UPDATE);

  const isWebhookFieldRestricted = useIsFieldRestricted("webhooks");
  const isIntegrationFieldRestricted = useIsFieldRestricted("integrations");
  const isFieldRestricted = (field: string) =>
    isWebhookFieldRestricted(field) || isIntegrationFieldRestricted(field);
  const isUrlRestricted = isFieldRestricted("url");
  const isNameRestricted = isFieldRestricted("name");
  const isDescriptionRestricted = isFieldRestricted("description");
  const isEventsRestricted = isFieldRestricted("events");
  const isSubscribeAllRestricted = isFieldRestricted("subscribeAllEvents");
  const isRetryStrategyRestricted = isFieldRestricted("retryBackoffStrategy");
  const isMaxRetriesRestricted = isFieldRestricted("maxRetries");
  const isMetricsRestricted =
    isFieldRestricted("totalDeliveries") ||
    isFieldRestricted("successfulDeliveries") ||
    isFieldRestricted("failedDeliveries") ||
    isFieldRestricted("successRate");
  const isP95Restricted = isFieldRestricted("p95LatencyMs") || isMetricsRestricted;
  const isOwnerRestricted = isFieldRestricted("ownerName") || isFieldRestricted("ownerUserId");
  const restrictedLabel = t("webhooks.flagship.posture.restricted");

  const {
    vm,
    statusFilter,
    setStatusFilter,
    environmentFilter,
    setEnvironmentFilter,
    getConfigBase,
    handleToggle,
    handleReplayActive,
    isReplayingActive,
    healthSummary,
    isLoadingHealth,
  } = useWebhooksViewModel(canView);
  const configBase = getConfigBase();

  const [commandTab, setCommandTab] = useState<CommandCenterTab>("endpoints");
  const [recentFilter, setRecentFilter] = useState<RecentDeliveryStatusFilter>("all");
  const [healthFilter, setHealthFilter] = useState<HealthFilter>("all");
  const [ownerFilter, setOwnerFilter] = useState<string>("all");

  const activeEnvParam = environmentFilter === "all" ? undefined : environmentFilter;
  const dashboard = useWebhookDashboardSummary(DASHBOARD_DAYS, activeEnvParam, canView);
  const ownerOptionsQuery = useWebhookOwnerOptions(canView && !isOwnerRestricted);
  const recentQuery = useWebhookRecentDeliveries(
    commandTab === "failed" ? "failed" : recentFilter,
    commandTab === "endpoints" ? 8 : 50,
    canView && commandTab !== "catalog",
  );
  const noopSetEvents = () => {};
  const eventCatalogQuery = useWebhookEvents(
    [],
    noopSetEvents,
    [],
    canView && commandTab === "catalog",
  );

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
  const avgLatency = summary?.avgLatencyMs ?? healthSummary?.avgLatencyMs ?? 0;
  const p95Latency = summary?.p95LatencyMs ?? null;
  const totalSubscriptions =
    summary?.totalEventSubscriptions != null
      ? summary.totalEventSubscriptions
      : vm.items.reduce((sum, item) => sum + item.events.length, 0);

  const activeEndpointsDelta = summary?.activeEndpointsDelta ?? null;
  const successRateDeltaPp = summary?.successRateDeltaPp ?? null;
  const failedDeltaPct = summary?.failedDeltaPct ?? null;

  const replayCandidateIds = vm.items
    .filter((item) => {
      if (!item.isActive) return false;
      const usage = dashboard.usageByWebhookId.get(item.id);
      return (usage?.failedCount ?? item.failedDeliveries) > 0;
    })
    .map((item) => item.id);

  const kpiItems: StatGridItem[] = [
    {
      id: "active-endpoints",
      label: t("webhooks.flagship.kpi.activeEndpoints"),
      value: numbers.format(activeEndpoints),
      icon: Radio,
      isLoading: kpiLoading,
      subtitle:
        activeEndpointsDelta !== null && Number.isFinite(activeEndpointsDelta)
          ? t("webhooks.flagship.commandCenter.deltaEndpoints", {
              value: formatSignedNumber(activeEndpointsDelta),
              days: activeDays,
            })
          : t("webhooks.flagship.kpi.ofTotal", { pct: activePct }),
      progress: {
        value: activePct,
        max: 100,
        label: t("webhooks.flagship.kpi.ofTotal", { pct: activePct }),
      },
    },
    {
      id: "event-subscriptions",
      label: t("webhooks.flagship.commandCenter.eventSubscriptions"),
      value: isEventsRestricted ? restrictedLabel : numbers.format(totalSubscriptions),
      icon: Layers,
      isLoading: kpiLoading,
      subtitle: isEventsRestricted
        ? undefined
        : t("webhooks.flagship.commandCenter.acrossEndpoints"),
    },
    {
      id: "success-rate",
      label: t("webhooks.flagship.kpi.successRate"),
      value: isMetricsRestricted ? (
        restrictedLabel
      ) : hasTraffic ? (
        <bdi dir="ltr">{successRate.toFixed(1)}%</bdi>
      ) : (
        "—"
      ),
      icon: CheckCircle2,
      isLoading: kpiLoading,
      tone: "neutral",
      subtitle: isMetricsRestricted
        ? undefined
        : successRateDeltaPp !== null && Number.isFinite(successRateDeltaPp)
          ? t("webhooks.flagship.commandCenter.deltaPp", {
              value: formatSignedNumber(successRateDeltaPp, 1),
              days: activeDays,
            })
          : summary
            ? t("webhooks.flagship.kpi.daysWindow", { days: activeDays })
            : t("webhooks.health.system"),
      progress:
        !isMetricsRestricted && hasTraffic
          ? {
              value: successRate,
              max: 100,
              variant: successRate >= 95 ? "default" : successRate >= 80 ? "warning" : "danger",
            }
          : undefined,
    },
    {
      id: "failed-deliveries",
      label: t("webhooks.flagship.kpi.failedDeadLetters"),
      value: isMetricsRestricted ? restrictedLabel : numbers.format(failedOrDlq),
      icon: AlertTriangle,
      isLoading: kpiLoading,
      tone: "neutral",
      trend:
        !isMetricsRestricted && failedDeltaPct !== null && Number.isFinite(failedDeltaPct)
          ? { value: Number(failedDeltaPct.toFixed(1)) }
          : undefined,
      invertTrend: true,
      subtitle: isMetricsRestricted
        ? undefined
        : failedOrDlq > 0
          ? t("webhooks.health.needsAttention")
          : t("webhooks.health.allClear"),
      action:
        !isMetricsRestricted && failedOrDlq > 0
          ? {
              label: t("webhooks.flagship.kpi.viewAction"),
              onClick: () => setCommandTab("failed"),
            }
          : undefined,
    },
    {
      id: "latency",
      label:
        p95Latency !== null && p95Latency > 0
          ? t("webhooks.flagship.commandCenter.p95Latency")
          : t("webhooks.flagship.kpi.avgLatency"),
      value: isP95Restricted ? (
        restrictedLabel
      ) : p95Latency !== null && p95Latency > 0 ? (
        <bdi dir="ltr">{numbers.format(Math.round(p95Latency))}</bdi>
      ) : avgLatency > 0 ? (
        <bdi dir="ltr">{numbers.format(Math.round(avgLatency))}</bdi>
      ) : (
        "—"
      ),
      suffix:
        !isP95Restricted && ((p95Latency !== null && p95Latency > 0) || avgLatency > 0)
          ? t("webhooks.flagship.kpi.msUnit")
          : undefined,
      icon: Gauge,
      isLoading: kpiLoading,
      subtitle: isP95Restricted
        ? undefined
        : p95Latency !== null && p95Latency > 0 && avgLatency > 0
          ? t("webhooks.flagship.commandCenter.avgLatencySub", {
              avg: numbers.format(Math.round(avgLatency)),
            })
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
    if (statusFilter === "auto_disabled" && !isAuto) return false;
    if (statusFilter === "inactive" && isAuto) return false;

    if (healthFilter !== "all" && !isMetricsRestricted) {
      const usage = dashboard.usageByWebhookId.get(item.id);
      const health = resolveEndpointHealth(
        item,
        isAuto,
        usage?.successRatePct,
        usage?.deliveriesInPeriod ?? item.totalDeliveries,
      );
      if (health !== healthFilter) return false;
    }

    if (ownerFilter !== "all" && !isOwnerRestricted) {
      if (ownerFilter === UNASSIGNED_OWNER_FILTER) {
        if (item.ownerUserId) return false;
      } else if (item.ownerUserId !== ownerFilter) {
        return false;
      }
    }

    return true;
  });

  const isClientFiltered =
    statusFilter === "auto_disabled" ||
    statusFilter === "inactive" ||
    (!isMetricsRestricted && healthFilter !== "all") ||
    (!isOwnerRestricted && ownerFilter !== "all");

  const displayVm = isClientFiltered
    ? {
        ...vm,
        items: filteredItems,
        pagination: {
          ...vm.pagination,
          itemsCount:
            healthFilter === "all" &&
            ownerFilter === "all" &&
            statusFilter === "auto_disabled" &&
            countsKnown
              ? autoDisabledEndpoints
              : healthFilter === "all" &&
                  ownerFilter === "all" &&
                  statusFilter === "inactive" &&
                  countsKnown
                ? inactiveEndpoints
                : filteredItems.length,
        },
      }
    : vm;

  const refreshAll = () => {
    vm.refreshItems();
    dashboard.refetch();
    if (commandTab !== "catalog") recentQuery.refetch();
  };

  const config: CrudConfig<WebhookSubscriptionListItem> = {
    titleKey: "webhooks.title",
    subtitleKey: "webhooks.description",
    resource: "webhooks",
    entityTypeKey: "integrations.webhook-subscription",
    integratedToolbar: true,
    hidePageHeader: true,
    stickyActions: true,
    customTableProps: { enableResponsiveColumns: false },
    toolbarContent: canView ? (
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={environmentFilter}
          onValueChange={(next) => {
            if (isEnvironmentFilter(next)) setEnvironmentFilter(next);
          }}
        >
          <SelectTrigger
            aria-label={t("webhooks.flagship.table.envFilter")}
            className="h-9 w-auto min-w-[130px] rounded-xl bg-nx-surface text-xs"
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

        {!isMetricsRestricted && (
          <Select
            value={healthFilter}
            onValueChange={(next) => {
              if (isHealthFilter(next)) setHealthFilter(next);
            }}
          >
            <SelectTrigger
              aria-label={t("webhooks.flagship.commandCenter.healthFilterLabel")}
              className="h-9 w-auto min-w-[130px] rounded-xl bg-nx-surface text-xs"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("webhooks.flagship.commandCenter.allHealth")}</SelectItem>
              <SelectItem value="healthy">
                {t("webhooks.flagship.commandCenter.healthHealthy")}
              </SelectItem>
              <SelectItem value="degraded">
                {t("webhooks.flagship.commandCenter.healthDegraded")}
              </SelectItem>
              <SelectItem value="auto_disabled">
                {t("webhooks.flagship.commandCenter.healthAutoDisabled")}
              </SelectItem>
              <SelectItem value="idle">
                {t("webhooks.flagship.commandCenter.healthIdle")}
              </SelectItem>
            </SelectContent>
          </Select>
        )}

        {!isOwnerRestricted && (
          <Select value={ownerFilter} onValueChange={setOwnerFilter}>
            <SelectTrigger
              aria-label={t("webhooks.flagship.commandCenter.ownerFilterLabel")}
              className="h-9 w-auto min-w-[130px] rounded-xl bg-nx-surface text-xs"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("webhooks.flagship.commandCenter.allOwners")}</SelectItem>
              <SelectItem value={UNASSIGNED_OWNER_FILTER}>
                {t("webhooks.flagship.owner.unassigned")}
              </SelectItem>
              {ownerOptionsQuery.options.map((opt) => (
                <SelectItem key={opt.userId} value={opt.userId}>
                  {opt.displayName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
    ) : undefined,
    customHeaderContent: canView ? (
      <StatusPillTabs
        items={statusPillItems}
        activeKey={statusFilter}
        loading={kpiLoading}
        ariaLabel={t("webhooks.filterByStatus")}
        onChange={(key) => {
          if (isStatusFilter(key)) setStatusFilter(key);
        }}
      />
    ) : undefined,
    // 6 visible primary columns (646px) inside xl:col-span-9; Owner & Retry Policy defaultHidden for toggle
    columns: [
      {
        key: "url",
        label: t("webhooks.flagship.table.endpoint"),
        sortable: true,
        priority: "core",
        width: "210px",
        minWidth: 168,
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
              className="w-full max-w-[200px]"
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
        key: "events",
        label: t("webhooks.flagship.table.events"),
        priority: "core",
        width: "88px",
        minWidth: 78,
        render: (_val: unknown, item: WebhookSubscriptionListItem) => {
          if (isEventsRestricted) {
            return (
              <span className="text-xs text-nx-ink-3">
                {t("webhooks.flagship.posture.restricted")}
              </span>
            );
          }
          if (!isSubscribeAllRestricted && item.subscribeAllEvents) {
            return (
              <span className="inline-block whitespace-nowrap rounded-md bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_14%,var(--nx-surface))] px-2 py-0.5 text-xs font-medium text-nx-ink">
                {t("webhooks.flagship.commandCenter.allEventsChip")}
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
              <span
                className="min-w-0 max-w-[60px] truncate rounded-md bg-[color:color-mix(in_srgb,var(--nx-raised)_85%,var(--nx-surface))] px-1.5 py-0.5 text-xs font-normal text-nx-ink-2"
                title={webhookEventLabel(t, first)}
              >
                {webhookEventLabel(t, first)}
              </span>
              {extra > 0 && (
                <span className="shrink-0 rounded-md bg-[color:color-mix(in_srgb,var(--nx-raised)_85%,var(--nx-surface))] px-1 py-0.5 text-xs font-medium text-nx-ink-3 tabular-nums">
                  <bdi dir="ltr">+{extra}</bdi>
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: "environment",
        label: t("webhooks.flagship.table.environment"),
        priority: "core",
        width: "84px",
        minWidth: 76,
        render: (_val: unknown, item: WebhookSubscriptionListItem) => {
          const env = item.environment ?? "Production";
          return (
            <div className="whitespace-nowrap">
              <Badge
                variant={resolveWebhookEnvironmentBadgeVariant(env)}
                className="px-1.5 py-0.5 text-xs font-medium"
              >
                {t(`webhooks.flagship.environments.${env}`)}
              </Badge>
            </div>
          );
        },
      },
      {
        key: "health",
        label: t("webhooks.flagship.commandCenter.healthCol"),
        priority: "core",
        width: "86px",
        minWidth: 76,
        render: (_val: unknown, item: WebhookSubscriptionListItem) => {
          if (isMetricsRestricted) {
            return <span className="text-xs text-nx-ink-3">{restrictedLabel}</span>;
          }
          const usage = dashboard.usageByWebhookId.get(item.id);
          const isAuto =
            usage?.isAutoDisabled || item.isAutoDisabled || dashboard.autoDisabledIds.has(item.id);
          const health = resolveEndpointHealth(
            item,
            isAuto,
            usage?.successRatePct,
            usage?.deliveriesInPeriod ?? item.totalDeliveries,
          );
          const tone =
            health === "healthy"
              ? "success"
              : health === "degraded" || health === "auto_disabled"
                ? "warning"
                : "neutral";
          const labelKey =
            health === "healthy"
              ? "webhooks.flagship.commandCenter.healthHealthy"
              : health === "degraded"
                ? "webhooks.flagship.commandCenter.healthDegraded"
                : health === "auto_disabled"
                  ? "webhooks.flagship.commandCenter.healthAutoDisabled"
                  : "webhooks.flagship.commandCenter.healthIdle";
          return (
            <div className="whitespace-nowrap">
              <CellStatusDot
                label={t(labelKey)}
                tone={tone}
                className="leading-normal [&>span:last-child]:py-0.5"
              />
            </div>
          );
        },
      },
      {
        key: "retryPolicy",
        label: t("webhooks.flagship.commandCenter.retryPolicyCol"),
        priority: "detail",
        defaultHidden: true,
        width: "120px",
        minWidth: 100,
        render: (_val: unknown, item: WebhookSubscriptionListItem) =>
          isRetryStrategyRestricted || isMaxRetriesRestricted ? (
            <span className="text-xs text-nx-ink-3">{restrictedLabel}</span>
          ) : (
            <span className="block truncate whitespace-nowrap text-xs text-nx-ink-2 tabular-nums">
              {t("webhooks.flagship.commandCenter.retriesAttemptsShort", {
                strategy: t(`webhooks.flagship.retry.${item.retryBackoffStrategy}`),
                count: item.maxRetries,
              })}
            </span>
          ),
      },
      {
        key: "lastDeliveryAt",
        label: t("webhooks.flagship.table.lastDelivery"),
        priority: "core",
        width: "86px",
        minWidth: 76,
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
      {
        key: "ownerName",
        label: t("webhooks.flagship.table.owner"),
        priority: "detail",
        defaultHidden: true,
        width: "110px",
        minWidth: 96,
        render: (_val: unknown, item: WebhookSubscriptionListItem) =>
          isOwnerRestricted ? (
            <span className="text-xs text-nx-ink-3">{restrictedLabel}</span>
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
        key: "isActive",
        label: t("webhooks.flagship.table.status"),
        priority: "core",
        width: "92px",
        minWidth: 76,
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
        <div className="flex min-w-0 flex-col gap-4">
          {/* Command Center Header */}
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
              {canView && (
                <Button
                  type="button"
                  variant="outline"
                  size="default"
                  className="gap-2 bg-nx-surface px-3.5 font-medium"
                  onClick={() => setCommandTab("failed")}
                >
                  <AlertTriangle aria-hidden="true" className="size-4" strokeWidth={1.6} />
                  {t("webhooks.flagship.commandCenter.viewFailedDeliveries")}
                </Button>
              )}
              {canUpdate && (
                <Button
                  type="button"
                  variant="outline"
                  size="default"
                  className="gap-2 bg-nx-surface px-3.5 font-medium"
                  loading={isReplayingActive}
                  disabled={replayCandidateIds.length === 0 || isReplayingActive}
                  onClick={() => handleReplayActive(replayCandidateIds)}
                >
                  {!isReplayingActive && (
                    <RotateCcw aria-hidden="true" className="size-4" strokeWidth={1.6} />
                  )}
                  {t("webhooks.flagship.commandCenter.replayEvents")}
                </Button>
              )}
              {canView && (
                <Button
                  type="button"
                  variant="outline"
                  size="default"
                  className="gap-2 bg-nx-surface px-3.5 font-medium"
                  onClick={refreshAll}
                >
                  <RefreshCw aria-hidden="true" className="size-4" strokeWidth={1.6} />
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
                  onClick={() => {
                    setCommandTab("endpoints");
                    setStatusFilter("auto_disabled");
                  }}
                >
                  {t("webhooks.flagship.kpi.reviewNow")}
                </Button>
              </div>
            </Alert>
          )}

          {canView && <StatGrid items={kpiItems} columns={5} layout="reference" />}

          {canView ? (
            <Tabs
              value={commandTab}
              onValueChange={(next) => {
                if (isCommandCenterTab(next)) setCommandTab(next);
              }}
              className="flex min-w-0 flex-col gap-4"
            >
              <TabsList
                aria-label={t("webhooks.flagship.commandCenter.tabsLabel")}
                className="flex w-full max-w-full justify-start overflow-x-auto scroll-px-2 sm:w-auto"
              >
                <TabsTrigger value="endpoints" className="shrink-0 gap-1.5 whitespace-nowrap">
                  <WebhookIcon className="size-3.5" strokeWidth={1.6} aria-hidden="true" />
                  <span>{t("webhooks.flagship.commandCenter.tabEndpoints")}</span>
                </TabsTrigger>
                <TabsTrigger value="deliveries" className="shrink-0 gap-1.5 whitespace-nowrap">
                  <Send className="size-3.5" strokeWidth={1.6} aria-hidden="true" />
                  <span>{t("webhooks.flagship.commandCenter.tabDeliveries")}</span>
                </TabsTrigger>
                <TabsTrigger value="catalog" className="shrink-0 gap-1.5 whitespace-nowrap">
                  <BookOpen className="size-3.5" strokeWidth={1.6} aria-hidden="true" />
                  <span>{t("webhooks.flagship.commandCenter.tabEventCatalog")}</span>
                </TabsTrigger>
                <TabsTrigger value="failed" className="shrink-0 gap-1.5 whitespace-nowrap">
                  <AlertTriangle className="size-3.5" strokeWidth={1.6} aria-hidden="true" />
                  <span>{t("webhooks.flagship.commandCenter.tabFailedEvents")}</span>
                  {!isMetricsRestricted && failedOrDlq > 0 && (
                    <Badge
                      variant="secondary"
                      className="ms-1 h-5 min-w-[20px] px-1.5 py-0.5 text-xs tabular-nums leading-normal"
                    >
                      {numbers.format(failedOrDlq)}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="endpoints" className="mt-0">
                <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
                  <div className="min-w-0 space-y-4 xl:col-span-9">
                    <GenericCrudView viewModel={displayVm} config={config} />
                    <WebhookRecentDeliveriesCard
                      items={recentQuery.items}
                      isLoading={recentQuery.isLoading}
                      isUnavailable={recentQuery.isUnavailable}
                      statusFilter={recentFilter}
                      onStatusFilterChange={setRecentFilter}
                      showViewAll
                      onViewAll={() => setCommandTab("deliveries")}
                      onRefresh={recentQuery.refetch}
                      isRefreshing={recentQuery.isFetching}
                      maxRows={5}
                      isNameRestricted={isNameRestricted}
                      isUrlRestricted={isUrlRestricted}
                      isEventsRestricted={isEventsRestricted}
                    />
                  </div>
                  <div className="min-w-0 xl:col-span-3">
                    <WebhookCommandCenterRail
                      summary={summary}
                      isLoading={dashboard.isLoading}
                      isUnavailable={dashboard.isUnavailable}
                      days={activeDays}
                      isMetricsRestricted={isMetricsRestricted}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="deliveries" className="mt-0">
                <WebhookRecentDeliveriesCard
                  items={recentQuery.items}
                  isLoading={recentQuery.isLoading}
                  isUnavailable={recentQuery.isUnavailable}
                  statusFilter={recentFilter}
                  onStatusFilterChange={setRecentFilter}
                  onRefresh={recentQuery.refetch}
                  isRefreshing={recentQuery.isFetching}
                  maxRows={50}
                  isNameRestricted={isNameRestricted}
                  isUrlRestricted={isUrlRestricted}
                  isEventsRestricted={isEventsRestricted}
                />
              </TabsContent>

              <TabsContent value="catalog" className="mt-0">
                <WebhookEventCatalogPanel
                  events={eventCatalogQuery.availableEvents ?? []}
                  isLoading={eventCatalogQuery.isLoadingEvents}
                />
              </TabsContent>

              <TabsContent value="failed" className="mt-0">
                <WebhookRecentDeliveriesCard
                  items={recentQuery.items}
                  isLoading={recentQuery.isLoading}
                  isUnavailable={recentQuery.isUnavailable}
                  statusFilter="failed"
                  showFilterToggle={false}
                  titleKey="webhooks.flagship.commandCenter.tabFailedEvents"
                  subtitleKey="webhooks.flagship.commandCenter.recentDeliveriesSubtitle"
                  onRefresh={recentQuery.refetch}
                  isRefreshing={recentQuery.isFetching}
                  maxRows={50}
                  isNameRestricted={isNameRestricted}
                  isUrlRestricted={isUrlRestricted}
                  isEventsRestricted={isEventsRestricted}
                />
              </TabsContent>
            </Tabs>
          ) : (
            <GenericCrudView viewModel={displayVm} config={config} />
          )}
        </div>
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
