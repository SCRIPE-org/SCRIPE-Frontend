// FILE-EXCEPTION: file length
/**
 * Webhook Detail View
 *
 * Detail page with tabs: Overview, Delivery Log, Analytics, Dead Letters.
 * Pure UI — all logic in useWebhookDetailViewModel.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { webhookEventLabel } from "../webhookEventLabel";
import { useWebhookDetailViewModel } from "../viewmodels/useWebhookDetailViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import { WebhookStatusBadge } from "../components/WebhookStatusBadge";
import { WebhookSecretPanel } from "../components/WebhookSecretPanel";
import { RotatedWebhookSecretDialog } from "../components/RotatedWebhookSecretDialog";
import { WebhookAnalyticsChart } from "../components/WebhookAnalyticsChart";
import { WebhookSetupGuideLink } from "../components/WebhookSetupGuideLink";
import { DeadLetterQueue } from "../components/DeadLetterQueue";

import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { Skeleton } from "@core/ui/skeleton";
import { PageHeader } from "@core/ui/page-header";
import { DetailRow } from "@core/ui/detail-row";
import { EmptyState } from "@core/ui/empty-state";
import { Alert, AlertTitle, AlertDescription } from "@core/ui/alert";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Pencil,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Webhook as WebhookIcon,
} from "lucide-react";
import { useRouter } from "@core/routing/navigation";
import { formatDateTimeUtc, formatDateUtc } from "@core/common/utils";
import { DeleteWebhookDialog } from "../components/DeleteWebhookDialog";
import { TestPingButton } from "../components/TestPingButton";
import { WebhookStatsCards } from "../components/WebhookStatsCards";
import { DeliveryLogTable } from "../components/DeliveryLogTable";
import { WebhookForm } from "../components/WebhookForm";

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
 * Presentation UI component rendering the webhook detail view.
 */
export function WebhookDetailView({ webhookId }: WebhookDetailViewProps) {
  const { t, direction } = useI18n();
  const router = useRouter();
  const vm = useWebhookDetailViewModel(webhookId);
  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;

  const isWebhookFieldRestricted = useIsFieldRestricted("webhooks");
  const isIntegrationFieldRestricted = useIsFieldRestricted("integrations");
  const isUrlRestricted = isWebhookFieldRestricted("url") || isIntegrationFieldRestricted("url");

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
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

  return (
    <Tabs value={vm.activeTab} onValueChange={vm.setActiveTab} className="flex flex-col gap-6">
      {/* ─── Header ──────────────────────────────────────────── */}
      <PageHeader
        className="mb-0 overflow-x-clip"
        icon={WebhookIcon}
        eyebrow={
          <Button variant="ghost" size="sm" onClick={() => router.push("/integrations/webhooks")}>
            <BackIcon className="me-2 size-4 shrink-0" aria-hidden="true" />
            {t("webhooks.title")}
          </Button>
        }
        title={webhook.description || t("webhooks.untitled")}
        badges={<WebhookStatusBadge isActive={webhook.isActive} isAutoDisabled={isAutoDisabled} />}
        actions={
          <>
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
              <Button variant="outline" size="sm" onClick={() => setEditDialogOpen(true)}>
                <Pencil className="me-1.5 size-4" strokeWidth={1.75} aria-hidden="true" />
                {t("common.edit")}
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
          </>
        }
        tabs={
          <TabsList>
            <TabsTrigger value="overview">{t("webhooks.overview")}</TabsTrigger>
            <TabsTrigger value="deliveries">
              {t("webhooks.deliveryLog")}
              {vm.deliveryTotalCount > 0 && (
                <Badge
                  variant="secondary"
                  className="ms-1.5 h-5 min-w-[20px] px-1.5 py-0.5 text-xs tabular-nums leading-normal"
                >
                  {vm.deliveryTotalCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="analytics">{t("webhooks.analytics.tab")}</TabsTrigger>
            <TabsTrigger value="dead-letters">
              {t("webhooks.deadLetters.tab")}
              {vm.deadLetterTotalCount > 0 && (
                <Badge
                  variant="destructive"
                  className="ms-1.5 h-5 min-w-[20px] px-1.5 py-0.5 text-xs tabular-nums leading-normal"
                >
                  {vm.deadLetterTotalCount}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
        }
      />

      {/* ─── Unified endpoint identity strip ─────────────────── */}
      <dl className="grid grid-cols-1 rounded-nx-lg border border-nx-line bg-nx-surface sm:grid-cols-2 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,0.8fr)] sm:[&>div:nth-child(even)]:border-s sm:max-lg:[&>div:nth-child(n+3)]:border-t lg:[&>div]:border-t-0 lg:[&>div:not(:first-child)]:border-s [&>div]:border-nx-line">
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
          <dt className="text-xs font-medium text-nx-ink-3">{t("webhooks.scope.label")}</dt>
          <dd className="mt-1.5">
            <Badge variant="outline" className="py-0.5 text-xs leading-normal">
              {scopeLabelKey ? t(scopeLabelKey) : webhook.scope}
            </Badge>
          </dd>
        </div>
        <div className="min-w-0 border-t border-nx-line px-4 py-3.5 sm:border-t-0">
          <dt className="text-xs font-medium text-nx-ink-3">{t("common.created")}</dt>
          <dd className="mt-1.5 text-xs font-medium text-nx-ink">
            <bdi dir="ltr" className="tabular-nums">
              {formatDateTimeUtc(webhook.createdAt)}
            </bdi>
          </dd>
        </div>
        <div className="min-w-0 border-t border-nx-line px-4 py-3.5 sm:border-t-0">
          <dt className="text-xs font-medium text-nx-ink-3">{t("webhooks.lastDelivery")}</dt>
          <dd className="mt-1.5 text-xs font-medium text-nx-ink">
            <bdi dir="ltr" className="tabular-nums">
              {webhook.lastDeliveryAt ? formatDateUtc(webhook.lastDeliveryAt) : "—"}
            </bdi>
          </dd>
        </div>
      </dl>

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
      <TabsContent value="overview" className="space-y-6">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          {/* Events Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("webhooks.subscribedEvents")}</CardTitle>
              <CardDescription>{t("webhooks.subscribedEventsDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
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
            </CardContent>
          </Card>

          {/* Configuration Card */}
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
                  value={<span className="tabular-nums">{webhook.maxRetries}</span>}
                />
                <DetailRow
                  layout="stacked"
                  label={t("webhooks.maxConsecutiveFailures")}
                  value={`${webhook.maxConsecutiveFailures} ${t("webhooks.consecutiveFailuresLabel")}`}
                />
                <DetailRow
                  layout="stacked"
                  label={t("webhooks.currentFailures")}
                  value={<span className="tabular-nums">{webhook.consecutiveFailures}</span>}
                  valueClassName={webhook.consecutiveFailures > 0 ? "text-warning" : "text-nx-ink"}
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
                      <span className="font-mono text-xs">{t("webhooks.retryScheduleValue")}</span>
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
        </div>

        {/* Hardened Secret Posture Panel */}
        <WebhookSecretPanel
          hasPreviousSecret={webhook.hasPreviousSecret}
          previousSecretExpiresAt={webhook.previousSecretExpiresAt}
          onRotate={vm.rotateSecret}
          isRotating={vm.isRotating}
          canRotate={canUpdate}
          rotateButtonRef={rotateButtonRef}
        />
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

      {/* ─── Dead Letters Tab ────────────────────────────────── */}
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

      {/* ─── Edit Dialog ─────────────────────────────────────── */}
      <WebhookForm
        mode="edit"
        webhook={webhook}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onSuccess={() => setEditDialogOpen(false)}
      />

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
