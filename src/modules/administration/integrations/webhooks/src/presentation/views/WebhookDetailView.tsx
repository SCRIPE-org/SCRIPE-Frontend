// FILE-EXCEPTION: file length
/**
 * Webhook Detail View — Executive Flagship Observability Console
 *
 * Tabs: Overview, Delivery Log, Analytics, Dead Letters.
 * Features EntityIconTile identity, 5-cell metadata strip, deterministic
 * SecurityPostureCard gauge (FLS-safe), interactive Recent Deliveries -> Payload Inspector,
 * hardened GET-masked Secret Panel, and W5 409 inactive-aware DeadLetterQueue.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Pencil,
  ToggleLeft,
  ToggleRight,
  Trash2,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import { useRouter } from "@core/routing/navigation";
import { cn, formatDateTimeUtc, formatDateUtc, resolveIntlLocale } from "@core/common/utils";
import { CellAvatar, CellStatusDot } from "@core/crud";
import { Alert, AlertTitle, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { DetailRow } from "@core/ui/detail-row";
import { EmptyState } from "@core/ui/empty-state";
import { EntityIconTile } from "@core/ui/entity-icon-tile";
import { SecurityPostureCard } from "@core/ui/security-posture-card";
import { Skeleton } from "@core/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import { computeWebhookSecurityPosture } from "../../domain/entities/WebhookSecurityPosture";
import { useWebhookDetailViewModel } from "../viewmodels/useWebhookDetailViewModel";
import { webhookEventLabel } from "../webhookEventLabel";
import {
  mapWebhookPostureToCardProps,
  resolveWebhookEnvironmentBadgeVariant,
  resolveWebhookIcon,
  resolveWebhookIconTone,
} from "../webhookVisualMeta";
import { WebhookStatusBadge } from "../components/WebhookStatusBadge";
import { WebhookSecretPanel } from "../components/WebhookSecretPanel";
import { RotatedWebhookSecretDialog } from "../components/RotatedWebhookSecretDialog";
import { WebhookAnalyticsChart } from "../components/WebhookAnalyticsChart";
import { WebhookSetupGuideLink } from "../components/WebhookSetupGuideLink";
import { DeadLetterQueue } from "../components/DeadLetterQueue";
import { DeleteWebhookDialog } from "../components/DeleteWebhookDialog";
import { TestPingButton } from "../components/TestPingButton";
import { WebhookStatsCards } from "../components/WebhookStatsCards";
import { DeliveryLogTable } from "../components/DeliveryLogTable";
import { WebhookPayloadInspector } from "../components/WebhookPayloadInspector";

interface WebhookDetailViewProps {
  webhookId: string;
}

const SCOPE_LABEL_KEYS: Record<string, string> = {
  platform_only: "webhooks.scope.platformOnly",
  all_tenants: "webhooks.scope.allTenants",
  tenant_only: "webhooks.scope.tenantOnly",
  tenant_with_children: "webhooks.scope.tenantWithChildren",
};

const DELIVERY_STATUS_LABEL_KEYS: Record<string, string> = {
  pending: "webhooks.deliveryStatus.pending",
  delivered: "webhooks.deliveryStatus.delivered",
  retrying: "webhooks.deliveryStatus.retrying",
  deadlettered: "webhooks.deliveryStatus.deadLettered",
  dead_lettered: "webhooks.deliveryStatus.deadLettered",
  "auto-disabled": "webhooks.status.autoDisabled",
  success: "webhooks.status.success",
  failed: "webhooks.status.failed",
};

/**
 * Presentation UI component rendering the executive webhook detail view.
 */
export function WebhookDetailView({ webhookId }: WebhookDetailViewProps) {
  const { t, direction, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const router = useRouter();
  const vm = useWebhookDetailViewModel(webhookId);
  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;
  const ViewAllArrow = direction === "rtl" ? ArrowDownLeft : ArrowDownRight;

  const isWebhookFieldRestricted = useIsFieldRestricted("webhooks");
  const isIntegrationFieldRestricted = useIsFieldRestricted("integrations");
  const isFieldRestricted = (field: string) =>
    isWebhookFieldRestricted(field) || isIntegrationFieldRestricted(field);
  const isUrlRestricted = isFieldRestricted("url");
  const isNameRestricted = isFieldRestricted("name");
  const isDescriptionRestricted = isFieldRestricted("description");
  const isOwnerRestricted = isFieldRestricted("ownerName") || isFieldRestricted("ownerUserId");

  useBreadcrumbOverride(
    vm.webhook
      ? (!isNameRestricted ? vm.webhook.name : null) ||
          (!isDescriptionRestricted ? vm.webhook.description : null) ||
          t("webhooks.untitled")
      : null,
  );

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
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

  // ─── Loading state ────────────────────────────────────────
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
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-nx-lg" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-nx-lg" />
      </div>
    );
  }

  // ─── Error / Denied / Not found (fail closed) ──────────────
  if (vm.detailDenied || vm.error || !vm.webhook) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <EmptyState
          bare
          size="lg"
          icon={AlertTriangle}
          title={t("webhooks.notFound")}
          description={vm.error?.message || t("webhooks.notFoundDesc")}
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
  const scopeLabelKey = SCOPE_LABEL_KEYS[webhook.scope];
  const environment = webhook.environment ?? "Production";
  const Icon = resolveWebhookIcon(webhook.iconKey, webhook.useCase);
  const iconTone = isAutoDisabled
    ? "warning"
    : resolveWebhookIconTone(webhook.iconColor, webhook.useCase);

  const posture = computeWebhookSecurityPosture({
    url: webhook.url,
    events: webhook.events,
    maxRetries: webhook.maxRetries,
    maxConsecutiveFailures: webhook.maxConsecutiveFailures,
    isActive: webhook.isActive,
    consecutiveFailures: webhook.consecutiveFailures,
    totalDeliveries: webhook.totalDeliveries,
    successRatePct: webhook.successRate,
    isFieldRestricted,
  });
  const postureProps = mapWebhookPostureToCardProps(posture, t, {
    actionLabel: canUpdate ? t("webhooks.flagship.posture.fixAction") : undefined,
    onAction: canUpdate ? () => router.push(`/integrations/webhooks/${webhookId}/edit`) : undefined,
  });

  const recentLogs = vm.deliveryLogs.slice(0, 5);
  const inspectedLog =
    recentLogs.find((item) => item.id === selectedLogId) ?? recentLogs[0] ?? null;

  return (
    <Tabs
      value={vm.activeTab}
      onValueChange={vm.setActiveTab}
      className="flex min-w-0 max-w-full flex-col gap-5"
    >
      {/* ─── Executive Header ────────────────────────────────── */}
      <header className="min-w-0 max-w-full space-y-4">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => router.push("/integrations/webhooks")}
          >
            <BackIcon className="me-1.5 size-4 shrink-0" aria-hidden="true" />
            {t("webhooks.title")}
          </Button>
        </div>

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
            {canUpdate && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/integrations/webhooks/${webhookId}/edit`)}
              >
                <Pencil className="me-1.5 size-4" strokeWidth={1.75} aria-hidden="true" />
                {t("webhooks.flagship.detail.editEndpoint")}
              </Button>
            )}
            {canDelete && (
              <Button
                variant="outline"
                size="sm"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setDeleteDialogOpen(true)}
              >
                <Trash2 className="me-1.5 size-4" strokeWidth={1.75} aria-hidden="true" />
                {t("common.delete")}
              </Button>
            )}
          </div>
        </div>

        {/* 5-cell responsive endpoint identity strip */}
        <dl className="grid grid-cols-1 rounded-nx-lg border border-nx-line bg-nx-surface sm:grid-cols-2 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,0.75fr)_minmax(0,0.75fr)_minmax(0,0.9fr)_minmax(0,0.85fr)] sm:[&>div:nth-child(even)]:border-s sm:max-lg:[&>div:nth-child(n+3)]:border-t lg:[&>div]:border-t-0 lg:[&>div:not(:first-child)]:border-s [&>div]:border-nx-line">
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
            <dt className="text-xs font-medium text-nx-ink-3">{t("webhooks.scope.label")}</dt>
            <dd className="mt-1.5">
              <Badge variant="outline" className="py-0.5 text-xs leading-normal">
                {scopeLabelKey ? t(scopeLabelKey) : webhook.scope}
              </Badge>
            </dd>
          </div>
          <div className="min-w-0 border-t border-nx-line px-4 py-3.5 sm:border-t-0">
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
          <div className="min-w-0 border-t border-nx-line px-4 py-3.5 sm:col-span-2 sm:border-t-0 lg:col-span-1">
            <dt className="text-xs font-medium text-nx-ink-3">{t("common.created")}</dt>
            <dd className="mt-1.5 text-xs font-medium text-nx-ink">
              <bdi dir="ltr" className="tabular-nums">
                {formatDateTimeUtc(webhook.createdAt)}
              </bdi>
            </dd>
          </div>
        </dl>

        <TabsList className="flex w-full max-w-full min-w-0 justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="overview">{t("webhooks.flagship.detail.overview")}</TabsTrigger>
          <TabsTrigger value="deliveries">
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
          <TabsTrigger value="analytics">{t("webhooks.flagship.detail.analytics")}</TabsTrigger>
          <TabsTrigger value="dead-letters">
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

      {/* ─── Auto-disabled Warning ───────────────────────────── */}
      {isAutoDisabled && (
        <Alert variant="warning">
          <AlertTriangle aria-hidden="true" />
          <AlertTitle>{t("webhooks.autoDisabledTitle")}</AlertTitle>
          <AlertDescription>{t("webhooks.autoDisabledGeneric")}</AlertDescription>
        </Alert>
      )}

      {/* ─── Stats Cards ─────────────────────────────────────── */}
      <WebhookStatsCards webhook={webhook} />

      {/* ─── Overview Tab ─────────────────────────────────── */}
      <TabsContent value="overview" className="space-y-5">
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* Left 7-col: Events + Configuration + Secret Panel */}
          <div className="min-w-0 space-y-5 lg:col-span-7">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("webhooks.subscribedEvents")}</CardTitle>
                <CardDescription>{t("webhooks.subscribedEventsDesc")}</CardDescription>
              </CardHeader>
              <CardContent>
                {isFieldRestricted("events") ? (
                  <p className="text-xs text-nx-ink-3">
                    {t("webhooks.flagship.posture.restricted")}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {webhook.events.map((event) => (
                      <div
                        key={event}
                        className="flex flex-col items-start gap-0.5 rounded-nx-md border border-nx-line bg-nx-raised/60 px-2.5 py-1.5"
                      >
                        <span className="text-xs font-medium text-nx-ink">
                          {webhookEventLabel(t, event)}
                        </span>
                        <bdi dir="ltr" className="font-mono text-xs text-nx-ink-3">
                          {event}
                        </bdi>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
                <CardTitle className="text-base">{t("webhooks.configuration")}</CardTitle>
                <WebhookSetupGuideLink className="h-7 gap-1 px-2 text-xs" />
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <DetailRow
                    layout="stacked"
                    label={t("webhooks.maxRetries")}
                    value={
                      isFieldRestricted("maxRetries") ? (
                        t("webhooks.flagship.posture.restricted")
                      ) : (
                        <span className="tabular-nums">{numbers.format(webhook.maxRetries)}</span>
                      )
                    }
                  />
                  <DetailRow
                    layout="stacked"
                    label={t("webhooks.maxConsecutiveFailures")}
                    value={
                      isFieldRestricted("maxConsecutiveFailures")
                        ? t("webhooks.flagship.posture.restricted")
                        : `${numbers.format(webhook.maxConsecutiveFailures)} ${t("webhooks.consecutiveFailuresLabel")}`
                    }
                  />
                  <DetailRow
                    layout="stacked"
                    label={t("webhooks.currentFailures")}
                    value={
                      isFieldRestricted("consecutiveFailures") ? (
                        t("webhooks.flagship.posture.restricted")
                      ) : (
                        <span className="tabular-nums">
                          {numbers.format(webhook.consecutiveFailures)}
                        </span>
                      )
                    }
                    valueClassName={
                      !isFieldRestricted("consecutiveFailures") && webhook.consecutiveFailures > 0
                        ? "text-warning"
                        : "text-nx-ink"
                    }
                  />
                  <DetailRow
                    layout="stacked"
                    label={t("webhooks.lastStatus")}
                    value={
                      webhook.lastDeliveryStatus
                        ? DELIVERY_STATUS_LABEL_KEYS[webhook.lastDeliveryStatus.toLowerCase()]
                          ? t(DELIVERY_STATUS_LABEL_KEYS[webhook.lastDeliveryStatus.toLowerCase()])
                          : webhook.lastDeliveryStatus
                        : "—"
                    }
                  />
                  <div className="col-span-2">
                    <DetailRow
                      layout="stacked"
                      label={t("webhooks.retrySchedule")}
                      value={
                        <span className="font-mono text-xs">
                          {t("webhooks.retryScheduleValue")}
                        </span>
                      }
                    />
                  </div>
                  <DetailRow
                    layout="stacked"
                    label={t("webhooks.deliveryTimeout")}
                    value={
                      <span className="font-mono text-xs tabular-nums">
                        {t("webhooks.deliveryTimeoutValue")}
                      </span>
                    }
                  />
                  <DetailRow
                    layout="stacked"
                    label={t("webhooks.maxPayloadSize")}
                    value={
                      <span className="font-mono text-xs tabular-nums">
                        {t("webhooks.maxPayloadSizeValue")}
                      </span>
                    }
                  />
                </div>
              </CardContent>
            </Card>

            {/* Hardened GET-masked Secret Posture Panel */}
            <WebhookSecretPanel
              hasPreviousSecret={webhook.hasPreviousSecret}
              previousSecretExpiresAt={webhook.previousSecretExpiresAt}
              onRotate={vm.rotateSecret}
              isRotating={vm.isRotating}
              canRotate={canUpdate}
              rotateButtonRef={rotateButtonRef}
            />
          </div>

          {/* Right 5-col: Deterministic Health Posture Gauge */}
          <div className="min-w-0 space-y-5 lg:col-span-5">
            {posture.maxScore > 0 && (
              <SecurityPostureCard
                visual="gauge"
                title={t("webhooks.flagship.posture.title")}
                gaugeAriaLabel={t("webhooks.flagship.posture.title")}
                recommendationsTitle={t("webhooks.flagship.posture.recommendationsTitle")}
                {...postureProps}
              />
            )}
          </div>
        </div>

        {/* Recent Deliveries + Interactive Payload Inspector */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <Card className="min-w-0 lg:col-span-5">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
              <CardTitle className="text-base">
                {t("webhooks.flagship.detail.recentDeliveries")}
              </CardTitle>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-xs text-nx-accent"
                onClick={() => vm.setActiveTab("deliveries")}
              >
                <span>{t("webhooks.flagship.detail.viewAll")}</span>
                <ViewAllArrow className="size-3.5" aria-hidden="true" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {vm.isLoadingDeliveries ? (
                <div className="space-y-2">
                  {Array.from({ length: 4 }, (_, i) => (
                    <Skeleton key={i} className="h-12 w-full rounded-nx-md" />
                  ))}
                </div>
              ) : recentLogs.length === 0 ? (
                <p className="rounded-nx-md border border-dashed border-nx-line px-4 py-8 text-center text-xs text-nx-ink-3">
                  {t("webhooks.flagship.detail.recentDeliveriesEmpty")}
                </p>
              ) : (
                <ul className="m-0 list-none space-y-1.5 p-0">
                  {recentLogs.map((log) => {
                    const active = inspectedLog?.id === log.id;
                    return (
                      <li key={log.id}>
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => setSelectedLogId(log.id)}
                          aria-pressed={active}
                          className={cn(
                            "h-auto w-full items-center justify-between gap-2 rounded-nx-md border px-3 py-2.5 text-start",
                            active
                              ? "border-nx-accent-fill-border/60 bg-nx-accent-wash"
                              : "border-nx-line bg-nx-surface hover:bg-nx-hover",
                          )}
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="truncate text-xs font-semibold text-nx-ink">
                              {webhookEventLabel(t, log.eventType)}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-nx-ink-3">
                              <bdi dir="ltr" className="font-mono tabular-nums">
                                {formatDateUtc(log.createdAt)}
                              </bdi>
                            </div>
                          </div>
                          <CellStatusDot
                            label={String(log.httpStatusCode || "—")}
                            tone={log.isSuccess ? "success" : "danger"}
                            className="shrink-0 leading-normal [&>span:last-child]:py-0.5"
                          />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          <WebhookPayloadInspector log={inspectedLog} className="lg:col-span-7" />
        </div>
      </TabsContent>

      {/* ─── Delivery Log Tab ──────────────────────────────── */}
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

      {/* ─── Analytics Tab ─────────────────────────────────── */}
      <TabsContent value="analytics">
        <WebhookAnalyticsChart analytics={vm.analytics} isLoading={vm.isLoadingAnalytics} />
      </TabsContent>

      {/* ─── Dead Letters Tab (W5 409 inactive gate preserved) ─ */}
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

      {/* ─── Delete Confirmation ─────────────────────────────── */}
      <DeleteWebhookDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={vm.remove}
        isLoading={vm.isDeleting}
      />

      {/* ─── One-Time Rotated Secret Reveal ──────────────────── */}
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
