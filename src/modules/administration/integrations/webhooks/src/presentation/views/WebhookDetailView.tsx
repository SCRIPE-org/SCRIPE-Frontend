/**
 * Webhook Detail View — Observability Dashboard (CN-VR-29)
 *
 * Persistent 5-cell metadata strip + 4 KPI cards (incl. p95 Delivery Time),
 * Overview (Endpoint Overview, Event Subscriptions, Signature Verification,
 * ECharts stacked Delivery Metrics bar chart, Delivery Attempts, Recent Failures,
 * Audit Timeline, sticky Retry Policy + Operational Health rail), Delivery Log,
 * Analytics, Security & Payload, and inactive-aware Dead Letter Queue (W5 409).
 */
"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Pencil,
  RefreshCw,
  Send,
  ToggleLeft,
  ToggleRight,
  Trash2,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import { useRouter } from "@core/routing/navigation";
import { cn, resolveIntlLocale } from "@core/common/utils";
import { CellAvatar } from "@core/crud";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@core/ui/alert-dialog";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { EmptyState } from "@core/ui/empty-state";
import { EntityIconTile } from "@core/ui/entity-icon-tile";
import { Skeleton } from "@core/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import { useWebhookDetailViewModel } from "../viewmodels/useWebhookDetailViewModel";
import { useWebhookAuditTimeline } from "../viewmodels/useWebhookAuditTimeline";
import { useWebhookEvents } from "../viewmodels/useWebhookEvents";
import {
  formatChartDayTick,
  formatLatencyDisplay,
  resolveWebhookEnvironmentBadgeVariant,
  resolveWebhookIcon,
  resolveWebhookIconTone,
} from "../webhookVisualMeta";
import { WebhookStatusBadge } from "../components/WebhookStatusBadge";
import { WebhookSecretPanel } from "../components/WebhookSecretPanel";
import { WebhookVerificationKit } from "../components/WebhookVerificationKit";
import { WebhookEventExplorerPanel } from "../components/WebhookEventExplorerPanel";
import { RotatedWebhookSecretDialog } from "../components/RotatedWebhookSecretDialog";
import { WebhookAnalyticsChart } from "../components/WebhookAnalyticsChart";
import { DeadLetterQueue } from "../components/DeadLetterQueue";
import { DeleteWebhookDialog } from "../components/DeleteWebhookDialog";
import { TestPingButton } from "../components/TestPingButton";
import { DeliveryLogTable } from "../components/DeliveryLogTable";
import { WebhookPayloadInspector } from "../components/WebhookPayloadInspector";
import { WebhookDetailObservabilityCards } from "../components/WebhookDetailObservabilityCards";
import { WebhookDetailRail } from "../components/WebhookDetailRail";

interface WebhookDetailViewProps {
  webhookId: string;
}

export function WebhookDetailView({ webhookId }: WebhookDetailViewProps) {
  const { t, direction, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const router = useRouter();
  const vm = useWebhookDetailViewModel(webhookId);
  const auditTimeline = useWebhookAuditTimeline(
    webhookId,
    20,
    !vm.detailDenied && Boolean(vm.webhook),
  );
  const { availableEvents, isLoadingEvents } = useWebhookEvents(
    [],
    () => {},
    [],
    !vm.detailDenied && Boolean(vm.webhook) && vm.activeTab === "security",
  );
  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;

  const isWebhookFieldRestricted = useIsFieldRestricted("webhooks");
  const isIntegrationFieldRestricted = useIsFieldRestricted("integrations");
  const isFieldRestricted = (field: string) =>
    isWebhookFieldRestricted(field) || isIntegrationFieldRestricted(field);
  const isUrlRestricted = isFieldRestricted("url");
  const isNameRestricted = isFieldRestricted("name");
  const isDescriptionRestricted = isFieldRestricted("description");
  const isEventsRestricted = isFieldRestricted("events");
  const isSubscribeAllRestricted = isFieldRestricted("subscribeAllEvents");
  const isOwnerRestricted = isFieldRestricted("ownerName") || isFieldRestricted("ownerUserId");
  const isTotalRestricted = isFieldRestricted("totalDeliveries");
  const isFailedRestricted = isFieldRestricted("failedDeliveries");
  const isRateRestricted = isFieldRestricted("successRate");
  const isP95Restricted = isFieldRestricted("p95LatencyMs") || isTotalRestricted;

  useBreadcrumbOverride(
    vm.webhook
      ? (!isNameRestricted ? vm.webhook.name : null) ||
          (!isDescriptionRestricted ? vm.webhook.description : null) ||
          t("webhooks.untitled")
      : null,
  );

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [rotateConfirmOpen, setRotateConfirmOpen] = useState(false);
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [urlCopied, setUrlCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rotateButtonRef = useRef<HTMLButtonElement | null>(null);

  const canUpdate = usePermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_UPDATE);
  const canDelete = usePermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_DELETE);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyUrl = (url: string) => {
    if (!url || isUrlRestricted) return;
    navigator.clipboard
      ?.writeText(url)
      .then(() => {
        setUrlCopied(true);
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => setUrlCopied(false), 2000);
      })
      .catch(() => {
        // Ignore clipboard denials in restricted browser contexts.
      });
  };

  if (vm.isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton shape="circle" className="h-12 w-12" />
          <div className="space-y-2">
            <Skeleton shape="title" className="w-64" />
            <Skeleton shape="text" className="w-96" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-24 rounded-nx-lg" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-nx-lg" />
      </div>
    );
  }

  if (vm.detailDenied || vm.error || !vm.webhook) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <EmptyState
          bare
          size="lg"
          icon={AlertTriangle}
          title={t(vm.error && !vm.detailDenied ? "webhooks.loadFailed" : "webhooks.notFound")}
          description={t(
            vm.error && !vm.detailDenied ? "webhooks.loadFailedDesc" : "webhooks.notFoundDesc",
          )}
          action={
            <Button variant="outline" onClick={() => router.push("/integrations/webhooks")}>
              <BackIcon className="me-2 size-4" aria-hidden="true" />
              {t("common.back")}
            </Button>
          }
        />
      </div>
    );
  }

  const webhook = vm.webhook;
  const isAutoDisabled = webhook.isAutoDisabled;
  const environment = webhook.environment ?? "Production";
  const Icon = resolveWebhookIcon(webhook.iconKey, webhook.useCase);
  const iconTone = isAutoDisabled
    ? "warning"
    : resolveWebhookIconTone(webhook.iconColor, webhook.useCase);
  const recentLogs = vm.deliveryLogs.slice(0, 5);
  const inspectedLog =
    recentLogs.find((item) => item.id === selectedLogId) ?? recentLogs[0] ?? null;
  const goEdit = () => router.push(`/integrations/webhooks/${webhookId}/edit`);

  return (
    <Tabs
      value={vm.activeTab}
      onValueChange={vm.setActiveTab}
      className="flex min-w-0 max-w-full flex-col gap-4"
    >
      {/* ─── Executive Header ────────────────────────────────── */}
      <header className="min-w-0 max-w-full space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-1 basis-64 items-start gap-3.5">
            <EntityIconTile icon={Icon} tone={iconTone} size="lg" />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-semibold leading-tight text-nx-ink">
                  {(!isNameRestricted ? webhook.name : null) ||
                    (!isDescriptionRestricted ? webhook.description : null) ||
                    t("webhooks.untitled")}
                </h1>
                <WebhookStatusBadge isActive={webhook.isActive} isAutoDisabled={isAutoDisabled} />
                <Badge
                  variant={resolveWebhookEnvironmentBadgeVariant(environment)}
                  className="text-xs font-medium"
                >
                  {t(`webhooks.flagship.environments.${environment}`)}
                </Badge>
              </div>
              {!isDescriptionRestricted &&
                webhook.description &&
                !isNameRestricted &&
                webhook.name && (
                  <p className="max-w-prose text-sm text-nx-ink-2">{webhook.description}</p>
                )}
            </div>
          </div>

          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
            {canUpdate && (
              <TestPingButton
                onTest={vm.testPing}
                isTesting={vm.isTesting}
                testResult={vm.testResult}
                onDismiss={vm.clearTestResult}
              />
            )}
            {canUpdate && (
              <Button variant="outline" size="sm" onClick={goEdit}>
                <Pencil className="me-1.5 size-4" strokeWidth={1.75} aria-hidden="true" />
                {t("webhooks.flagship.detail.editEndpoint")}
              </Button>
            )}
            {canUpdate && vm.deadLetterTotalCount > 0 && webhook.isActive && (
              <Button
                variant="outline"
                size="sm"
                onClick={vm.replayAllDeadLetters}
                disabled={vm.isReplayingAll}
                loading={vm.isReplayingAll}
              >
                {!vm.isReplayingAll && (
                  <RefreshCw className="me-1.5 size-4" strokeWidth={1.75} aria-hidden="true" />
                )}
                {t("webhooks.flagship.detail.retryFailedAction")}
              </Button>
            )}
            {canUpdate && (
              <Button variant="outline" size="sm" onClick={vm.toggle} loading={vm.isToggling}>
                {!vm.isToggling &&
                  (webhook.isActive ? (
                    <ToggleRight
                      className="me-1.5 size-4 text-success"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <ToggleLeft
                      className="me-1.5 size-4 text-nx-ink-3"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ))}
                {webhook.isActive ? t("webhooks.deactivate") : t("webhooks.activate")}
              </Button>
            )}
            {canDelete && (
              <Button
                variant="outline"
                size="sm"
                className="border-rose-200/80 bg-rose-50/80 text-rose-600 hover:bg-rose-100/70 hover:text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/50"
                onClick={() => setDeleteDialogOpen(true)}
              >
                <Trash2 className="me-1.5 size-4" strokeWidth={1.75} aria-hidden="true" />
                {t("common.delete")}
              </Button>
            )}
          </div>
        </div>

        {/* 5-cell metadata strip: Endpoint URL | Status | Environment | Created | Owner */}
        <dl className="grid grid-cols-1 rounded-2xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-nx-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:grid-cols-2 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,0.85fr)_minmax(0,0.9fr)] sm:[&>div:nth-child(even)]:border-s sm:max-lg:[&>div:nth-child(n+3)]:border-t lg:[&>div]:border-t-0 lg:[&>div:not(:first-child)]:border-s [&>div]:border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)]">
          <div className="min-w-0 px-4 py-3.5">
            <dt className="text-xs font-medium text-nx-ink-3">{t("webhooks.url")}</dt>
            <dd className="mt-1 flex min-w-0 items-center justify-between gap-2">
              {isUrlRestricted || !webhook.url ? (
                <span className="text-xs text-nx-ink-3">—</span>
              ) : (
                <>
                  <bdi dir="ltr" className="min-w-0 truncate font-mono text-xs text-nx-ink">
                    {webhook.url}
                  </bdi>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleCopyUrl(webhook.url)}
                    aria-label={urlCopied ? t("webhooks.urlCopied") : t("webhooks.copyUrl")}
                    className="size-9 shrink-0 md:size-7"
                  >
                    {urlCopied ? (
                      <Check
                        className="size-3.5 text-success"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy
                        className="size-3.5 text-nx-ink-3"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    )}
                  </Button>
                </>
              )}
            </dd>
          </div>
          <div className="min-w-0 border-t border-nx-line px-4 py-3.5 sm:border-t-0">
            <dt className="text-xs font-medium text-nx-ink-3">
              {t("webhooks.flagship.table.status")}
            </dt>
            <dd className="mt-1.5">
              <WebhookStatusBadge isActive={webhook.isActive} isAutoDisabled={isAutoDisabled} />
            </dd>
          </div>
          <div className="min-w-0 border-t border-nx-line px-4 py-3.5 sm:border-t-0">
            <dt className="text-xs font-medium text-nx-ink-3">
              {t("webhooks.flagship.detail.environmentLabel")}
            </dt>
            <dd className="mt-1.5">
              <Badge
                variant={resolveWebhookEnvironmentBadgeVariant(environment)}
                className="py-0.5 text-xs leading-normal"
              >
                {t(`webhooks.flagship.environments.${environment}`)}
              </Badge>
            </dd>
          </div>
          <div className="min-w-0 border-t border-nx-line px-4 py-3.5 sm:border-t-0">
            <dt className="text-xs font-medium text-nx-ink-3">{t("common.created")}</dt>
            <dd className="mt-1.5 text-xs font-medium text-nx-ink">
              <span className="tabular-nums">
                {formatChartDayTick(webhook.createdAt, language)}
              </span>
            </dd>
          </div>
          <div className="min-w-0 border-t border-nx-line px-4 py-3.5 sm:col-span-2 sm:border-t-0 lg:col-span-1">
            <dt className="text-xs font-medium text-nx-ink-3">
              {t("webhooks.flagship.detail.ownerLabel")}
            </dt>
            <dd className="mt-1.5">
              {isOwnerRestricted ? (
                <span className="text-xs text-nx-ink-3">
                  {t("webhooks.flagship.posture.restricted")}
                </span>
              ) : webhook.ownerName ? (
                <CellAvatar
                  name={webhook.ownerName}
                  initials={webhook.ownerInitials ?? undefined}
                  size="sm"
                />
              ) : (
                <span className="text-xs text-nx-ink-3">
                  {t("webhooks.flagship.owner.unassigned")}
                </span>
              )}
            </dd>
          </div>
        </dl>

        {/* 4 Persistent KPI Cards incl. p95 Delivery Time */}
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-nx-surface p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-nx-raised text-nx-ink-2">
              <Send className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <dt className="truncate text-xs font-medium text-nx-ink-2">
                {t("webhooks.flagship.kpi.totalDeliveries", { days: 30 })}
              </dt>
              <dd className="mt-1 text-2xl font-semibold leading-none tabular-nums text-nx-ink">
                {isTotalRestricted
                  ? t("webhooks.flagship.posture.restricted")
                  : numbers.format(webhook.totalDeliveries)}
              </dd>
            </div>
          </div>

          <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-nx-surface p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-nx-raised text-nx-ink-2">
              <CheckCircle2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <dt className="truncate text-xs font-medium text-nx-ink-2">
                {t("webhooks.stats.successRate")}
              </dt>
              <dd className="mt-1 text-2xl font-semibold leading-none tabular-nums text-nx-ink">
                {isRateRestricted ? (
                  t("webhooks.flagship.posture.restricted")
                ) : webhook.totalDeliveries > 0 ? (
                  <bdi dir="ltr">{webhook.successRate.toFixed(1)}%</bdi>
                ) : (
                  "—"
                )}
              </dd>
            </div>
          </div>

          <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-nx-surface p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-nx-raised text-nx-ink-2">
              <XCircle className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <dt className="truncate text-xs font-medium text-nx-ink-2">
                {t("webhooks.stats.failed")}
              </dt>
              <dd
                className={cn(
                  "mt-1 text-2xl font-semibold leading-none tabular-nums",
                  !isFailedRestricted && webhook.failedDeliveries > 0
                    ? "text-destructive"
                    : "text-nx-ink",
                )}
              >
                {isFailedRestricted
                  ? t("webhooks.flagship.posture.restricted")
                  : numbers.format(webhook.failedDeliveries)}
              </dd>
            </div>
          </div>

          <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-nx-surface p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-nx-raised text-nx-ink-2">
              {vm.analytics && vm.analytics.p95LatencyMs > 0 ? (
                <Clock className="size-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <TrendingUp className="size-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <dt className="truncate text-xs font-medium text-nx-ink-2">
                {t("webhooks.flagship.detail.p95DeliveryTime")}
              </dt>
              <dd className="mt-1 whitespace-nowrap text-lg font-semibold leading-tight tabular-nums text-nx-ink sm:text-2xl sm:leading-none">
                {isP95Restricted ? (
                  t("webhooks.flagship.posture.restricted")
                ) : vm.analytics && vm.analytics.p95LatencyMs > 0 ? (
                  <bdi>{formatLatencyDisplay(vm.analytics.p95LatencyMs, t)}</bdi>
                ) : (
                  "—"
                )}
              </dd>
            </div>
          </div>
        </dl>

        {/* Zero negative-margin overflow */}
        <TabsList className="flex w-full min-w-0 max-w-full justify-start overflow-x-auto scroll-px-2 sm:w-auto">
          <TabsTrigger value="overview" className="shrink-0 whitespace-nowrap">
            {t("webhooks.flagship.detail.overview")}
          </TabsTrigger>
          <TabsTrigger value="deliveries" className="shrink-0 whitespace-nowrap">
            {t("webhooks.flagship.detail.deliveryLog")}
            {vm.deliveryTotalCount > 0 && (
              <Badge
                variant="secondary"
                className="ms-1.5 h-5 min-w-[20px] px-1.5 py-0.5 text-xs tabular-nums leading-normal"
              >
                {numbers.format(vm.deliveryTotalCount)}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="analytics" className="shrink-0 whitespace-nowrap">
            {t("webhooks.flagship.detail.analytics")}
          </TabsTrigger>
          <TabsTrigger value="security" className="shrink-0 whitespace-nowrap">
            {t("webhooks.flagship.detail.securityAndPayload")}
          </TabsTrigger>
          <TabsTrigger value="dead-letters" className="shrink-0 whitespace-nowrap">
            {t("webhooks.flagship.detail.deadLetters")}
            {vm.deadLetterTotalCount > 0 && (
              <Badge
                variant="destructive"
                className="ms-1.5 h-5 min-w-[20px] px-1.5 py-0.5 text-xs tabular-nums leading-normal"
              >
                {numbers.format(vm.deadLetterTotalCount)}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>
      </header>

      {isAutoDisabled && (
        <Alert variant="warning">
          <AlertTriangle aria-hidden="true" />
          <AlertTitle>{t("webhooks.autoDisabledTitle")}</AlertTitle>
          <AlertDescription>{t("webhooks.autoDisabledGeneric")}</AlertDescription>
        </Alert>
      )}

      <TabsContent value="overview" className="mt-0 space-y-4">
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
          <WebhookDetailObservabilityCards
            webhook={webhook}
            analytics={vm.analytics}
            isLoadingAnalytics={vm.isLoadingAnalytics}
            deliveryLogs={vm.deliveryLogs}
            isLoadingDeliveries={vm.isLoadingDeliveries}
            auditItems={auditTimeline.items}
            isLoadingAudit={auditTimeline.isLoading}
            isAuditUnavailable={auditTimeline.isUnavailable}
            canUpdate={canUpdate}
            isRotating={vm.isRotating}
            onEdit={goEdit}
            onViewAllDeliveries={() => vm.setActiveTab("deliveries")}
            onInspectLog={(logId) => {
              setSelectedLogId(logId);
              vm.setActiveTab("security");
            }}
            onRequestRotate={() => setRotateConfirmOpen(true)}
            isFieldRestricted={isFieldRestricted}
          />
          <WebhookDetailRail
            webhook={webhook}
            analytics={vm.analytics}
            canUpdate={canUpdate}
            onEdit={goEdit}
            isFieldRestricted={isFieldRestricted}
          />
        </div>
      </TabsContent>

      <TabsContent value="security" className="mt-0 space-y-4">
        <WebhookSecretPanel
          hasPreviousSecret={webhook.hasPreviousSecret}
          previousSecretExpiresAt={webhook.previousSecretExpiresAt}
          onRotate={vm.rotateSecret}
          isRotating={vm.isRotating}
          canRotate={canUpdate}
          rotateButtonRef={rotateButtonRef}
        />
        <WebhookVerificationKit
          context={{
            environment,
            endpointUrl: webhook.url,
            events: webhook.events,
            subscribeAllEvents: !isSubscribeAllRestricted && webhook.subscribeAllEvents,
            isEventsRestricted,
            isUrlRestricted,
          }}
        />
        <WebhookEventExplorerPanel
          events={availableEvents ?? []}
          isLoading={isLoadingEvents}
          subscribedEvents={isEventsRestricted ? [] : webhook.events}
          subscribeAllEvents={!isSubscribeAllRestricted && Boolean(webhook.subscribeAllEvents)}
          isEventsRestricted={isEventsRestricted}
          isSubscribeAllRestricted={isSubscribeAllRestricted}
          canTest={canUpdate}
          isWebhookActive={webhook.isActive}
          isTesting={vm.isTesting}
          testingEventType={vm.testingEventType}
          testResult={vm.testResult}
          lastTestedEventType={vm.lastTestedEventType}
          onSendSample={vm.testSampleEvent}
        />
        <WebhookPayloadInspector log={inspectedLog} className="rounded-2xl" />
      </TabsContent>

      <TabsContent value="deliveries">
        <DeliveryLogTable
          logs={vm.deliveryLogs}
          page={vm.deliveryPage}
          pageSize={vm.deliveryPageSize}
          totalCount={vm.deliveryTotalCount}
          onPageChange={vm.setDeliveryPage}
          filter={vm.deliveryFilter}
          onFilterChange={vm.setDeliveryFilter}
          isLoading={vm.isLoadingDeliveries}
        />
      </TabsContent>

      <TabsContent value="analytics">
        <WebhookAnalyticsChart analytics={vm.analytics} isLoading={vm.isLoadingAnalytics} />
      </TabsContent>

      <TabsContent value="dead-letters">
        <DeadLetterQueue
          logs={vm.deadLetters}
          page={vm.dlqPage}
          pageSize={vm.dlqPageSize}
          totalCount={vm.deadLetterTotalCount}
          onPageChange={vm.setDlqPage}
          onReplay={vm.replayDeadLetter}
          onReplayAll={vm.replayAllDeadLetters}
          isReplaying={vm.isReplaying}
          isReplayingAll={vm.isReplayingAll}
          isLoading={vm.isLoadingDeadLetters}
          canReplay={canUpdate}
          isWebhookActive={webhook.isActive}
          onActivate={vm.toggle}
          isActivating={vm.isToggling}
        />
      </TabsContent>

      <DeleteWebhookDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={vm.remove}
        isLoading={vm.isDeleting}
      />

      <AlertDialog open={rotateConfirmOpen} onOpenChange={setRotateConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("webhooks.rotateSecretTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("webhooks.rotateSecretDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                vm.rotateSecret();
                setRotateConfirmOpen(false);
              }}
            >
              {t("webhooks.rotateSecretConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <RotatedWebhookSecretDialog
        secret={vm.rotatedSecret}
        previousSecretExpiresAt={vm.rotatedPreviousSecretExpiresAt}
        onClose={vm.clearRotatedSecret}
        onCloseAutoFocus={(event) => {
          if (rotateButtonRef.current) {
            event.preventDefault();
            rotateButtonRef.current.focus();
          }
        }}
      />
    </Tabs>
  );
}
