// FILE-EXCEPTION: file length
/**
 * Dedicated Flagship Webhook Edit Screen (`/integrations/webhooks/$id/edit`).
 *
 * Matches `scribe_connect_webhook_editor.png`:
 * - Split Identity + Secret Unavailable banner
 * - Horizontal 2-column sections: Endpoint URL (w/ Test + Reachable badge), Event Subscriptions
 *   (Subscribe-All toggle + removable chips + collapsible catalog), Security Settings
 *   (GET-masked sentinel + X-Webhook-Signature), Retry Policy (3-col + timeout + DLQ + live
 *   schedule preview), Alerting (toggle + failure rate / window), Metadata (read-only Environment,
 *   avatar Owner, ASCII allowlisted Tags chips)
 * - Right rail: Delivery Health (3 KPIs + 7d curve), Recent Attempts mini-table,
 *   SecurityPostureCard preview, Secret Management note
 * - Sticky bottom action footer: Cancel / Rotate Secret / Save Changes
 */
"use client";

import type { Dispatch, KeyboardEvent, SetStateAction } from "react";
import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  FileText,
  Lock,
  PauseCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Shield,
  Tag,
  X,
  Zap,
} from "lucide-react";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import { useRouter } from "@core/routing/navigation";
import { resolveIntlLocale } from "@core/common/utils";
import { CellStatusDot } from "@core/crud";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@core/ui/accordion";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { Checkbox } from "@core/ui/checkbox";
import { EmptyState } from "@core/ui/empty-state";
import { IdentityNoticeBanner } from "@core/ui/identity-notice-banner";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { ScripeAreaChart } from "@core/ui/chart";
import { SectionState } from "@core/ui/section-state";
import { SecurityPostureCard } from "@core/ui/security-posture-card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Skeleton } from "@core/ui/skeleton";
import { Switch } from "@core/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import { Textarea } from "@core/ui/textarea";
import {
  MAX_WEBHOOK_TAGS,
  WEBHOOK_ICON_COLORS,
  WEBHOOK_ICON_KEYS,
  WEBHOOK_RETRY_STRATEGIES,
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
  WEBHOOK_USE_CASES,
  WEBHOOK_USE_CASE_DEFAULTS,
  type WebhookIconColor,
  type WebhookIconKey,
  type WebhookRetryBackoffStrategy,
  type WebhookUseCase,
} from "../../domain/entities/WebhookMetadata";
import { useWebhookEditViewModel } from "../viewmodels/useWebhookEditViewModel";
import { useWebhookEvents } from "../viewmodels/useWebhookEvents";
import { useWebhookOwnerOptions } from "../viewmodels/useWebhookOwnerOptions";
import { webhookEventCategoryLabel, webhookEventLabel } from "../webhookEventLabel";
import {
  WEBHOOK_ICON_MAP,
  formatChartDayTick,
  formatChartFullDate,
  formatCompactCount,
  formatRelativeTimeCompact,
  formatRetryDelayCompact,
  getOwnerInitials,
  mapWebhookPostureToCardProps,
  resolveWebhookEnvironmentBadgeVariant,
  resolveWebhookIcon,
  resolveWebhookIconTone,
} from "../webhookVisualMeta";
import { RotatedWebhookSecretDialog } from "../components/RotatedWebhookSecretDialog";
import { WebhookStatusBadge } from "../components/WebhookStatusBadge";

const MASKED_SENTINEL = "••••••••••••••••";
const UNASSIGNED_OWNER = "__unassigned__";

interface WebhookEditViewProps {
  webhookId: string;
}

/**
 * Presentation UI component rendering the dedicated flagship Webhook Edit screen.
 */
export function WebhookEditView({ webhookId }: WebhookEditViewProps) {
  const { t, direction, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const router = useRouter();
  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;
  const ForwardIcon = direction === "rtl" ? ArrowLeft : ArrowRight;

  const canUpdate = usePermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_UPDATE);
  const isWebhookFieldRestricted = useIsFieldRestricted("webhooks");
  const isIntegrationFieldRestricted = useIsFieldRestricted("integrations");
  const restricted = (field: string) =>
    isWebhookFieldRestricted(field) || isIntegrationFieldRestricted(field);

  const ownerQuery = useWebhookOwnerOptions(canUpdate);
  const vm = useWebhookEditViewModel(webhookId, {
    ownerOptions: ownerQuery.options,
    enabled: canUpdate,
  });
  const { detailVm, webhook, draft } = vm;

  const [rotateConfirmOpen, setRotateConfirmOpen] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [tagErrorKey, setTagErrorKey] = useState<string | null>(null);

  const setDraftEvents: Dispatch<SetStateAction<string[]>> = (updater) => {
    const current = draft?.events ?? [];
    const next = typeof updater === "function" ? updater(current) : updater;
    vm.updateField("events", next);
  };

  const eventsCatalog = useWebhookEvents(
    draft?.events ?? [],
    setDraftEvents,
    webhook?.events ?? [],
    canUpdate,
  );

  const nameRestricted = restricted("name");
  const descriptionRestricted = restricted("description");

  useBreadcrumbOverride(
    vm.webhook
      ? (!nameRestricted ? vm.webhook.name : null) ||
          (!descriptionRestricted ? vm.webhook.description : null) ||
          t("webhooks.flagship.edit.title")
      : t("webhooks.flagship.edit.title"),
  );

  // ─── Permission gate (fail closed) ─────────────────────────
  if (!canUpdate) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <EmptyState
          bare
          size="lg"
          variant="error"
          icon={Lock}
          title={t("webhooks.flagship.edit.forbiddenTitle")}
          description={t("webhooks.flagship.edit.forbiddenDesc")}
          action={
            <Button
              variant="outline"
              onClick={() => router.push(`/integrations/webhooks/${webhookId}`)}
            >
              <BackIcon className="me-2 size-4" aria-hidden="true" />
              {t("webhooks.flagship.edit.backToDetail")}
            </Button>
          }
        />
      </div>
    );
  }

  // ─── Loading ───────────────────────────────────────────────
  if (detailVm.isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-24 w-full rounded-nx-lg" />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Skeleton className="h-[540px] rounded-nx-lg" />
          <Skeleton className="h-[360px] rounded-nx-lg" />
        </div>
      </div>
    );
  }

  // ─── Denied / Not found ────────────────────────────────────
  if (detailVm.detailDenied || detailVm.error || !webhook || !draft) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <EmptyState
          bare
          size="lg"
          icon={Shield}
          title={t(
            detailVm.error && !detailVm.detailDenied ? "webhooks.loadFailed" : "webhooks.notFound",
          )}
          description={t(
            detailVm.error && !detailVm.detailDenied
              ? "webhooks.loadFailedDesc"
              : "webhooks.notFoundDesc",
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

  const useCaseRestricted = restricted("useCase");
  const iconKeyRestricted = restricted("iconKey");
  const iconColorRestricted = restricted("iconColor");
  const urlRestricted = restricted("url");
  const eventsRestricted = restricted("events");
  const subscribeAllRestricted = restricted("subscribeAllEvents");
  const maxRetriesRestricted = restricted("maxRetries");
  const maxFailuresRestricted = restricted("maxConsecutiveFailures");
  const timeoutRestricted = restricted("timeoutSeconds");
  const retryStrategyRestricted = restricted("retryBackoffStrategy");
  const initialDelayRestricted = restricted("initialRetryDelaySeconds");
  const maxDelayRestricted = restricted("maxRetryDelaySeconds");
  const deadLetterRestricted = restricted("deadLetterEnabled");
  const tagsRestricted = restricted("tags");
  const alertingEnabledRestricted = restricted("alertingEnabled");
  const alertRateRestricted = restricted("alertFailureRatePercent");
  const alertWindowRestricted = restricted("alertWindowMinutes");
  const ownerRestricted = restricted("ownerUserId");

  const ActiveIcon = resolveWebhookIcon(draft.iconKey, draft.useCase);
  const activeTone = resolveWebhookIconTone(draft.iconColor, draft.useCase);

  const postureProps = vm.posturePreview
    ? mapWebhookPostureToCardProps(vm.posturePreview, t)
    : null;

  const daily7d = (vm.analytics7d?.dailyStats ?? []).slice(-7);
  const sparkData7d = daily7d.map((d) => ({ date: d.date, total: d.total }));
  const recentAttempts = detailVm.deliveryLogs.slice(0, 5);

  const schedulePreviewText =
    vm.retryScheduleSeconds.length > 0
      ? t("webhooks.flagship.retry.schedulePreview", {
          total: formatRetryDelayCompact(vm.totalRetryDurationSeconds, t),
          steps: vm.retryScheduleSeconds.map((sec) => formatRetryDelayCompact(sec, t)).join(", "),
        })
      : t("webhooks.flagship.retry.noRetries");

  const totalDeliveriesRestricted = restricted("totalDeliveries");
  const successfulDeliveriesRestricted = restricted("successfulDeliveries");
  const failedDeliveriesRestricted = restricted("failedDeliveries");
  const successRateRestricted = restricted("successRate");
  const healthMetricsRestricted =
    totalDeliveriesRestricted ||
    successfulDeliveriesRestricted ||
    failedDeliveriesRestricted ||
    successRateRestricted;

  const healthState: "healthy" | "degraded" | "paused" | "restricted" = healthMetricsRestricted
    ? "restricted"
    : !webhook.isActive || webhook.isAutoDisabled
      ? "paused"
      : webhook.totalDeliveries > 0 && webhook.successRate < 95
        ? "degraded"
        : "healthy";

  const handleAddTag = () => {
    const trimmed = tagInput.trim();
    if (!trimmed) return;
    const outcome = vm.addTag(trimmed);
    if (outcome === "ok") {
      setTagInput("");
      setTagErrorKey(null);
    } else if (outcome === "invalid") {
      setTagErrorKey("webhooks.flagship.tags.invalidError");
    } else if (outcome === "duplicate") {
      setTagErrorKey("webhooks.flagship.tags.duplicateError");
    } else {
      setTagErrorKey("webhooks.flagship.tags.limitError");
    }
  };

  const handleTagKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      handleAddTag();
    }
  };

  const canSave = vm.isDirty && !vm.validation.hasValidationErrors && !detailVm.isUpdating;

  return (
    <div dir={direction} className="mx-auto flex w-full max-w-7xl flex-col gap-5 pb-20">
      {/* Header */}
      <header>
        <h1 className="text-2xl font-semibold leading-tight text-nx-ink">
          {t("webhooks.flagship.edit.title")}
        </h1>
        <p className="mt-0.5 text-sm text-nx-ink-2">{t("webhooks.flagship.edit.subtitle")}</p>
      </header>

      {/* Split Identity + Secret Unavailable Banner */}
      <IdentityNoticeBanner
        icon={ActiveIcon}
        iconTone={activeTone}
        title={
          nameRestricted && descriptionRestricted
            ? t("webhooks.flagship.edit.title")
            : (!nameRestricted ? webhook.name : null) ||
              (!descriptionRestricted ? webhook.description : null) ||
              t("webhooks.untitled")
        }
        subtitle={
          !descriptionRestricted && webhook.description
            ? webhook.description
            : !useCaseRestricted
              ? t(`webhooks.flagship.useCases.${draft.useCase ?? "system_integration"}`)
              : undefined
        }
        badge={
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <Badge variant={resolveWebhookEnvironmentBadgeVariant(vm.environment)}>
              {t(`webhooks.flagship.environments.${vm.environment}`)}
            </Badge>
            <WebhookStatusBadge
              isActive={webhook.isActive}
              isAutoDisabled={webhook.isAutoDisabled}
            />
            <span className="text-xs text-nx-ink-3 tabular-nums">
              {t("common.created")} {formatChartDayTick(webhook.createdAt, language)}
            </span>
          </span>
        }
        publicId={urlRestricted ? undefined : webhook.url || undefined}
        publicIdLabel={t("webhooks.url")}
        canCopyPublicId={!urlRestricted && Boolean(webhook.url)}
        copyLabel={t("webhooks.copyUrl")}
        copiedLabel={t("webhooks.urlCopied")}
        noticeTone="warning"
        noticeTitle={t("webhooks.flagship.edit.secretUnavailableTitle")}
        noticeDescription={t("webhooks.flagship.edit.secretUnavailableDesc")}
      />

      {/* Main 2-column Edit Canvas */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        {/* Left: Unified Horizontal Section Rows */}
        <Card className="min-w-0 overflow-hidden rounded-2xl divide-y divide-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] xl:col-span-8">
          {/* 1. Endpoint URL & Details */}
          <section className="grid gap-4 p-5 md:grid-cols-[minmax(0,30%)_minmax(0,1fr)]">
            <div className="flex items-start gap-2.5">
              <FileText
                className="mt-0.5 size-[18px] shrink-0 text-nx-ink-3"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <h2 className="text-sm font-semibold text-nx-ink">
                  {t("webhooks.flagship.edit.detailsSection")}
                </h2>
                <p className="text-xs leading-relaxed text-nx-ink-3">
                  {t("webhooks.flagship.edit.detailsHint")}
                </p>
              </div>
            </div>
            <div className="min-w-0 space-y-4">
              {!urlRestricted ? (
                <div className="space-y-1.5">
                  <Label htmlFor="edit-webhook-url" className="text-xs font-medium text-nx-ink">
                    {t("webhooks.url")} <span className="text-destructive">*</span>
                  </Label>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      id="edit-webhook-url"
                      dir="ltr"
                      value={draft.url}
                      onChange={(e) => vm.updateField("url", e.target.value)}
                      aria-invalid={vm.validation.urlInvalid}
                      className="min-w-[200px] flex-1 font-mono text-sm"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={detailVm.isTesting}
                      disabled={detailVm.isTesting || vm.validation.urlInvalid}
                      onClick={() => detailVm.testPing()}
                      className="h-10 gap-1.5 px-3 text-xs"
                    >
                      {!detailVm.isTesting && <Send className="size-3.5" aria-hidden="true" />}
                      {detailVm.isTesting
                        ? t("webhooks.flagship.edit.testingEndpoint")
                        : t("webhooks.flagship.edit.testEndpoint")}
                    </Button>
                    {detailVm.testResult?.isSuccess && (
                      <Badge variant="success" className="h-7 gap-1 px-2 text-xs font-medium">
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        {t("webhooks.flagship.edit.reachableBadge")}
                      </Badge>
                    )}
                    {detailVm.testResult && !detailVm.testResult.isSuccess && (
                      <Badge variant="warning" className="h-7 gap-1 px-2 text-xs font-medium">
                        <AlertTriangle className="size-3.5" aria-hidden="true" />
                        <bdi>{detailVm.testResult.statusCode || t("webhooks.testNoResponse")}</bdi>
                      </Badge>
                    )}
                  </div>
                  {vm.validation.urlInvalid && (
                    <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
                      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                      {t("webhooks.urlHttpsRequired")}
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                  {t("webhooks.url")}: {t("webhooks.flagship.posture.restricted")}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {nameRestricted ? (
                  <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                    {t("webhooks.flagship.wizard.nameLabel")}:{" "}
                    {t("webhooks.flagship.posture.restricted")}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-webhook-name" className="text-xs font-medium text-nx-ink">
                      {t("webhooks.flagship.wizard.nameLabel")}
                    </Label>
                    <Input
                      id="edit-webhook-name"
                      maxLength={100}
                      value={draft.name}
                      onChange={(e) => vm.updateField("name", e.target.value)}
                      aria-invalid={vm.validation.nameTooLong}
                      className="text-sm"
                    />
                    {vm.validation.nameTooLong && (
                      <p
                        role="alert"
                        className="flex items-center gap-1.5 text-xs text-destructive"
                      >
                        <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                        {t("webhooks.flagship.edit.nameTooLong")}
                      </p>
                    )}
                  </div>
                )}

                {useCaseRestricted ? (
                  <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                    {t("webhooks.flagship.wizard.useCaseLabel")}:{" "}
                    {t("webhooks.flagship.posture.restricted")}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="edit-webhook-use-case"
                      className="text-xs font-medium text-nx-ink"
                    >
                      {t("webhooks.flagship.wizard.useCaseLabel")}
                    </Label>
                    <Select
                      value={draft.useCase ?? "system_integration"}
                      onValueChange={(val) => vm.selectUseCase(val as WebhookUseCase)}
                    >
                      <SelectTrigger id="edit-webhook-use-case" className="bg-nx-surface text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {WEBHOOK_USE_CASES.map((uc) => {
                          const def = WEBHOOK_USE_CASE_DEFAULTS[uc];
                          const UcIcon = WEBHOOK_ICON_MAP[def.iconKey];
                          return (
                            <SelectItem key={uc} value={uc}>
                              <span className="inline-flex items-center gap-2">
                                <UcIcon
                                  className="size-4 shrink-0 text-nx-ink-3"
                                  strokeWidth={1.5}
                                  aria-hidden="true"
                                />
                                <span>{t(`webhooks.flagship.useCases.${uc}`)}</span>
                              </span>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {!useCaseRestricted &&
                draft.useCase === "custom" &&
                (!iconKeyRestricted || !iconColorRestricted) && (
                  <div className="grid grid-cols-1 gap-3 rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))] p-3 sm:grid-cols-2">
                    {!iconKeyRestricted && (
                      <div className="space-y-1.5">
                        <Label htmlFor="edit-custom-icon" className="text-xs text-nx-ink">
                          {t("webhooks.flagship.wizard.customIconLabel")}
                        </Label>
                        <Select
                          value={draft.iconKey ?? "globe"}
                          onValueChange={(val) => vm.updateField("iconKey", val as WebhookIconKey)}
                        >
                          <SelectTrigger id="edit-custom-icon" className="bg-nx-surface text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {WEBHOOK_ICON_KEYS.map((key) => {
                              const IconComp = WEBHOOK_ICON_MAP[key];
                              return (
                                <SelectItem key={key} value={key}>
                                  <span className="inline-flex items-center gap-2">
                                    <IconComp className="size-3.5" aria-hidden="true" />
                                    <bdi dir="ltr" className="font-mono text-xs">
                                      {key}
                                    </bdi>
                                  </span>
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    {!iconColorRestricted && (
                      <div className="space-y-1.5">
                        <Label htmlFor="edit-custom-color" className="text-xs text-nx-ink">
                          {t("webhooks.flagship.wizard.customColorLabel")}
                        </Label>
                        <Select
                          value={draft.iconColor ?? "slate"}
                          onValueChange={(val) =>
                            vm.updateField("iconColor", val as WebhookIconColor)
                          }
                        >
                          <SelectTrigger id="edit-custom-color" className="bg-nx-surface text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {WEBHOOK_ICON_COLORS.map((color) => (
                              <SelectItem key={color} value={color}>
                                {t(`webhooks.flagship.iconColors.${color}`)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                )}

              {descriptionRestricted ? (
                <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                  {t("webhooks.description_field")}: {t("webhooks.flagship.posture.restricted")}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="edit-webhook-desc" className="text-xs font-medium text-nx-ink">
                    {t("webhooks.description_field")}
                  </Label>
                  <Textarea
                    id="edit-webhook-desc"
                    rows={2}
                    maxLength={500}
                    value={draft.description}
                    onChange={(e) => vm.updateField("description", e.target.value)}
                    aria-invalid={vm.validation.descriptionTooLong}
                    className="resize-none text-sm"
                  />
                  {vm.validation.descriptionTooLong && (
                    <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
                      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                      {t("webhooks.flagship.edit.descriptionTooLong")}
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* 2. Event Subscriptions (Subscribe-All toggle + chip picker + collapsible catalog) */}
          <section className="grid gap-4 p-5 md:grid-cols-[minmax(0,30%)_minmax(0,1fr)]">
            <div className="flex items-start gap-2.5">
              <Zap
                className="mt-0.5 size-[18px] shrink-0 text-nx-ink-3"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <h2 className="text-sm font-semibold text-nx-ink">
                  {t("webhooks.flagship.edit.eventsSection")}
                </h2>
                <p className="text-xs leading-relaxed text-nx-ink-3">
                  {t("webhooks.flagship.edit.eventsHint")}
                </p>
              </div>
            </div>
            <div className="min-w-0 space-y-3">
              {eventsRestricted ? (
                <p className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                  {t("webhooks.flagship.posture.restricted")}
                </p>
              ) : (
                <>
                  {!subscribeAllRestricted && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))] px-3.5 py-2.5">
                      <div className="min-w-0">
                        <Label
                          htmlFor="edit-subscribe-all"
                          className="cursor-pointer text-xs font-medium text-nx-ink"
                        >
                          {t("webhooks.flagship.edit.subscribeAllLabel")}
                        </Label>
                        <p className="text-xs text-nx-ink-3">
                          {t("webhooks.flagship.edit.subscribeAllHint")}
                        </p>
                      </div>
                      <Switch
                        id="edit-subscribe-all"
                        checked={draft.subscribeAllEvents}
                        onCheckedChange={(checked) => vm.updateField("subscribeAllEvents", checked)}
                      />
                    </div>
                  )}

                  {!draft.subscribeAllEvents && (
                    <>
                      {/* Chip bar of currently subscribed events */}
                      {draft.events.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap gap-1.5 rounded-xl border border-nx-line bg-nx-ground p-2.5 dark:bg-nx-header">
                            {draft.events.map((evtKey) => (
                              <span
                                key={evtKey}
                                className="inline-flex max-w-full items-center gap-1 rounded-md border border-[color:color-mix(in_srgb,var(--nx-line)_80%,transparent)] bg-nx-surface px-2 py-0.5 text-xs text-nx-ink"
                              >
                                <bdi
                                  dir="ltr"
                                  className="truncate font-mono text-xs"
                                  title={webhookEventLabel(t, evtKey)}
                                >
                                  {evtKey}
                                </bdi>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  aria-label={t("webhooks.flagship.edit.removeEventAria", {
                                    event: evtKey,
                                  })}
                                  onClick={() => eventsCatalog.toggleEvent(evtKey)}
                                  className="size-4 shrink-0 rounded-sm p-0 text-nx-ink-3 hover:text-nx-ink"
                                >
                                  <X className="size-3" aria-hidden="true" />
                                </Button>
                              </span>
                            ))}
                          </div>
                          <p className="text-xs text-nx-ink-3 tabular-nums">
                            {t("webhooks.flagship.edit.selectedEventsCount", {
                              count: draft.events.length,
                            })}
                          </p>
                        </div>
                      )}

                      {eventsCatalog.retainedEvents.length > 0 && (
                        <div className="space-y-2 rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_60%,var(--nx-surface))] p-3">
                          <p className="text-xs text-nx-ink-2">{t("webhooks.retainedEvents")}</p>
                          {eventsCatalog.retainedEvents.map((key) => (
                            <label
                              key={key}
                              htmlFor={`edit-retained-${key}`}
                              className="flex cursor-pointer items-center gap-2 text-xs text-nx-ink"
                            >
                              <Checkbox
                                id={`edit-retained-${key}`}
                                checked={draft.events.includes(key)}
                                onCheckedChange={() => eventsCatalog.toggleEvent(key)}
                              />
                              <bdi dir="ltr" className="break-all font-mono text-xs">
                                {key}
                              </bdi>
                            </label>
                          ))}
                        </div>
                      )}

                      <div className="relative">
                        <Search
                          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-nx-ink-3"
                          aria-hidden="true"
                        />
                        <Input
                          placeholder={t("webhooks.flagship.edit.addEventsPlaceholder")}
                          value={eventsCatalog.eventSearchTerm}
                          onChange={(e) => eventsCatalog.setEventSearchTerm(e.target.value)}
                          className="h-9 ps-9 text-sm"
                        />
                      </div>

                      <div className="overflow-hidden rounded-nx-lg border border-nx-line">
                        <Accordion type="multiple" className="w-full">
                          {Object.entries(eventsCatalog.eventsByCategory).map(
                            ([category, events]) => {
                              const selectedCount = events.filter((e) =>
                                draft.events.includes(e.key),
                              ).length;
                              return (
                                <AccordionItem
                                  key={category}
                                  value={category}
                                  className="border-b border-nx-line last:border-b-0"
                                >
                                  <AccordionTrigger className="px-4 py-2.5 text-sm hover:no-underline">
                                    <span className="capitalize text-nx-ink">
                                      {webhookEventCategoryLabel(t, category)}
                                    </span>
                                    <Badge
                                      variant={selectedCount > 0 ? "secondary" : "outline"}
                                      className="me-2 ms-auto text-xs tabular-nums"
                                    >
                                      <bdi dir="ltr">
                                        {selectedCount} / {events.length}
                                      </bdi>
                                    </Badge>
                                  </AccordionTrigger>
                                  <AccordionContent className="space-y-1 px-4 pb-3">
                                    {events.map((evt) => {
                                      const checked = draft.events.includes(evt.key);
                                      return (
                                        <label
                                          key={evt.key}
                                          htmlFor={`edit-evt-${evt.key}`}
                                          className="flex cursor-pointer items-start gap-2.5 rounded-nx-md px-2 py-1.5 hover:bg-nx-hover"
                                        >
                                          <Checkbox
                                            id={`edit-evt-${evt.key}`}
                                            checked={checked}
                                            onCheckedChange={() =>
                                              eventsCatalog.toggleEvent(evt.key)
                                            }
                                            className="mt-0.5"
                                          />
                                          <div className="min-w-0">
                                            <div className="text-xs font-medium text-nx-ink">
                                              {webhookEventLabel(t, evt.key, evt.description)}
                                            </div>
                                            <bdi
                                              dir="ltr"
                                              className="font-mono text-xs text-nx-ink-3"
                                            >
                                              {evt.key}
                                            </bdi>
                                          </div>
                                        </label>
                                      );
                                    })}
                                  </AccordionContent>
                                </AccordionItem>
                              );
                            },
                          )}
                        </Accordion>
                      </div>
                    </>
                  )}

                  {vm.validation.eventsEmpty && (
                    <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
                      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                      {t("webhooks.eventsRequired")}
                    </p>
                  )}
                </>
              )}
            </div>
          </section>

          {/* 3. Security Settings (fixed GET-masked sentinel + real X-Webhook-Signature) */}
          <section className="grid gap-4 p-5 md:grid-cols-[minmax(0,30%)_minmax(0,1fr)]">
            <div className="flex items-start gap-2.5">
              <Shield
                className="mt-0.5 size-[18px] shrink-0 text-nx-ink-3"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <h2 className="text-sm font-semibold text-nx-ink">
                  {t("webhooks.flagship.edit.securitySection")}
                </h2>
                <p className="text-xs leading-relaxed text-nx-ink-3">
                  {t("webhooks.flagship.edit.securityHint")}
                </p>
              </div>
            </div>
            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-nx-md border border-nx-line bg-nx-raised px-3.5 py-2.5">
                <span
                  dir="ltr"
                  aria-label={t("webhooks.secret")}
                  className="select-none font-mono text-sm tracking-widest text-nx-ink-2"
                >
                  {MASKED_SENTINEL}
                </span>
                <Badge variant="secondary" className="gap-1">
                  <Lock className="size-3" aria-hidden="true" />
                  {t("webhooks.flagship.detail.secretNotExposed")}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-nx-ink-2">
                <span className="text-nx-ink-3">{t("webhooks.flagship.edit.headerLabel")}:</span>
                <Badge variant="outline" className="font-mono text-xs">
                  <bdi dir="ltr">{WEBHOOK_SIGNATURE_HEADER}</bdi>
                </Badge>
                <Badge variant="outline" className="font-mono text-xs">
                  <bdi dir="ltr">{WEBHOOK_TIMESTAMP_HEADER}</bdi>
                </Badge>
              </div>
              <p className="text-xs text-nx-ink-3">
                {t("webhooks.flagship.edit.secretReadOnlyNote")}
              </p>
            </div>
          </section>

          {/* 4. Retry Policy (3-col + Max Delay + Timeout + Circuit Breaker + DLQ + Schedule) */}
          <section className="grid gap-4 p-5 md:grid-cols-[minmax(0,30%)_minmax(0,1fr)]">
            <div className="flex items-start gap-2.5">
              <RotateCcw
                className="mt-0.5 size-[18px] shrink-0 text-nx-ink-3"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <h2 className="text-sm font-semibold text-nx-ink">
                  {t("webhooks.flagship.edit.retriesSection")}
                </h2>
                <p className="text-xs leading-relaxed text-nx-ink-3">
                  {t("webhooks.flagship.edit.retriesHint")}
                </p>
              </div>
            </div>
            <div className="min-w-0 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,0.9fr)_minmax(0,1.3fr)]">
                {!maxRetriesRestricted ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-max-retries" className="text-xs font-medium text-nx-ink">
                      {t("webhooks.maxRetries")}
                    </Label>
                    <Input
                      id="edit-max-retries"
                      dir="ltr"
                      inputMode="numeric"
                      value={draft.maxRetries}
                      onChange={(e) => vm.updateField("maxRetries", e.target.value)}
                      aria-invalid={vm.validation.maxRetriesInvalid}
                      className="tabular-nums"
                    />
                    {vm.validation.maxRetriesInvalid && (
                      <p role="alert" className="text-xs text-destructive">
                        {t("webhooks.flagship.edit.maxRetriesInvalid")}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                    {t("webhooks.maxRetries")}: {t("webhooks.flagship.posture.restricted")}
                  </div>
                )}

                {!initialDelayRestricted ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-initial-delay" className="text-xs font-medium text-nx-ink">
                      {t("webhooks.flagship.retry.initialDelayLabel")}
                    </Label>
                    <Input
                      id="edit-initial-delay"
                      dir="ltr"
                      inputMode="numeric"
                      value={draft.initialRetryDelaySeconds}
                      onChange={(e) => vm.updateField("initialRetryDelaySeconds", e.target.value)}
                      aria-invalid={vm.validation.initialDelayInvalid}
                      className="tabular-nums"
                    />
                    {vm.validation.initialDelayInvalid && (
                      <p role="alert" className="text-xs text-destructive">
                        {t("webhooks.flagship.retry.initialDelayInvalid")}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                    {t("webhooks.flagship.retry.initialDelayLabel")}:{" "}
                    {t("webhooks.flagship.posture.restricted")}
                  </div>
                )}

                {!retryStrategyRestricted ? (
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="edit-retry-strategy"
                      className="text-xs font-medium text-nx-ink"
                    >
                      {t("webhooks.flagship.retry.strategyLabel")}
                    </Label>
                    <Select
                      value={draft.retryBackoffStrategy}
                      onValueChange={(val) =>
                        vm.updateField("retryBackoffStrategy", val as WebhookRetryBackoffStrategy)
                      }
                    >
                      <SelectTrigger id="edit-retry-strategy" className="bg-nx-surface text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {WEBHOOK_RETRY_STRATEGIES.map((strategy) => (
                          <SelectItem key={strategy} value={strategy}>
                            {t(`webhooks.flagship.retry.${strategy}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                    {t("webhooks.flagship.retry.strategyLabel")}:{" "}
                    {t("webhooks.flagship.posture.restricted")}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,0.9fr)_minmax(0,1.3fr)]">
                {!maxDelayRestricted ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-max-delay" className="text-xs font-medium text-nx-ink">
                      {t("webhooks.flagship.retry.maxDelayLabel")}
                    </Label>
                    <Input
                      id="edit-max-delay"
                      dir="ltr"
                      inputMode="numeric"
                      value={draft.maxRetryDelaySeconds}
                      onChange={(e) => vm.updateField("maxRetryDelaySeconds", e.target.value)}
                      aria-invalid={vm.validation.maxDelayInvalid}
                      className="tabular-nums"
                    />
                    {vm.validation.maxDelayInvalid && (
                      <p role="alert" className="text-xs text-destructive">
                        {t("webhooks.flagship.retry.maxDelayInvalid")}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                    {t("webhooks.flagship.retry.maxDelayLabel")}:{" "}
                    {t("webhooks.flagship.posture.restricted")}
                  </div>
                )}

                {!timeoutRestricted ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-timeout" className="text-xs font-medium text-nx-ink">
                      {t("webhooks.flagship.retry.timeoutLabel")}
                    </Label>
                    <Input
                      id="edit-timeout"
                      dir="ltr"
                      inputMode="numeric"
                      value={draft.timeoutSeconds}
                      onChange={(e) => vm.updateField("timeoutSeconds", e.target.value)}
                      aria-invalid={vm.validation.timeoutInvalid}
                      className="tabular-nums"
                    />
                    {vm.validation.timeoutInvalid && (
                      <p role="alert" className="text-xs text-destructive">
                        {t("webhooks.flagship.retry.timeoutInvalid")}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                    {t("webhooks.flagship.retry.timeoutLabel")}:{" "}
                    {t("webhooks.flagship.posture.restricted")}
                  </div>
                )}

                {!maxFailuresRestricted ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-max-failures" className="text-xs font-medium text-nx-ink">
                      {t("webhooks.maxConsecutiveFailures")}
                    </Label>
                    <Input
                      id="edit-max-failures"
                      dir="ltr"
                      inputMode="numeric"
                      value={draft.maxConsecutiveFailures}
                      onChange={(e) => vm.updateField("maxConsecutiveFailures", e.target.value)}
                      aria-invalid={vm.validation.maxConsecutiveFailuresInvalid}
                      className="tabular-nums"
                    />
                    {vm.validation.maxConsecutiveFailuresInvalid && (
                      <p role="alert" className="text-xs text-destructive">
                        {t("webhooks.flagship.edit.maxFailuresInvalid")}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                    {t("webhooks.maxConsecutiveFailures")}:{" "}
                    {t("webhooks.flagship.posture.restricted")}
                  </div>
                )}
              </div>

              {!maxRetriesRestricted &&
                !initialDelayRestricted &&
                !maxDelayRestricted &&
                !retryStrategyRestricted && (
                  <p className="rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-2 tabular-nums">
                    {schedulePreviewText}
                  </p>
                )}

              {!deadLetterRestricted && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] px-3.5 py-2.5">
                  <div className="min-w-0">
                    <Label
                      htmlFor="edit-dlq-enabled"
                      className="cursor-pointer text-xs font-medium text-nx-ink"
                    >
                      {t("webhooks.flagship.retry.deadLetterLabel")}
                    </Label>
                    <p className="text-xs text-nx-ink-3">
                      {t("webhooks.flagship.retry.deadLetterHint")}
                    </p>
                  </div>
                  <Switch
                    id="edit-dlq-enabled"
                    checked={draft.deadLetterEnabled}
                    onCheckedChange={(checked) => vm.updateField("deadLetterEnabled", checked)}
                  />
                </div>
              )}
            </div>
          </section>

          {/* 5. Alerting */}
          <section className="grid gap-4 p-5 md:grid-cols-[minmax(0,30%)_minmax(0,1fr)]">
            <div className="flex items-start gap-2.5">
              <Bell
                className="mt-0.5 size-[18px] shrink-0 text-nx-ink-3"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <h2 className="text-sm font-semibold text-nx-ink">
                  {t("webhooks.flagship.alerting.sectionTitle")}
                </h2>
                <p className="text-xs leading-relaxed text-nx-ink-3">
                  {t("webhooks.flagship.alerting.sectionHint")}
                </p>
              </div>
            </div>
            <div className="min-w-0 space-y-3">
              {alertingEnabledRestricted ? (
                <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                  {t("webhooks.flagship.alerting.enableLabel")}:{" "}
                  {t("webhooks.flagship.posture.restricted")}
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Label
                        htmlFor="edit-alerting-enabled"
                        className="cursor-pointer text-xs font-medium text-nx-ink"
                      >
                        {t("webhooks.flagship.alerting.enableLabel")}
                      </Label>
                      <p className="text-xs text-nx-ink-3">
                        {t("webhooks.flagship.alerting.enableHint")}
                      </p>
                    </div>
                    <Switch
                      id="edit-alerting-enabled"
                      checked={draft.alertingEnabled}
                      onCheckedChange={(checked) => vm.updateField("alertingEnabled", checked)}
                    />
                  </div>
                  {draft.alertingEnabled && (
                    <div className="grid grid-cols-1 gap-3 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_40%,var(--nx-surface))] p-3 sm:grid-cols-2">
                      {!alertRateRestricted && (
                        <div className="space-y-1.5">
                          <Label
                            htmlFor="edit-alert-rate"
                            className="text-xs font-medium text-nx-ink"
                          >
                            {t("webhooks.flagship.alerting.failureRateLabel")}
                          </Label>
                          <Input
                            id="edit-alert-rate"
                            dir="ltr"
                            inputMode="numeric"
                            value={draft.alertFailureRatePercent}
                            onChange={(e) =>
                              vm.updateField("alertFailureRatePercent", e.target.value)
                            }
                            aria-invalid={vm.validation.alertFailureRateInvalid}
                            className="tabular-nums"
                          />
                          {vm.validation.alertFailureRateInvalid && (
                            <p role="alert" className="text-xs text-destructive">
                              {t("webhooks.flagship.alerting.rateInvalid")}
                            </p>
                          )}
                        </div>
                      )}
                      {!alertWindowRestricted && (
                        <div className="space-y-1.5">
                          <Label
                            htmlFor="edit-alert-window"
                            className="text-xs font-medium text-nx-ink"
                          >
                            {t("webhooks.flagship.alerting.windowMinutesLabel")}
                          </Label>
                          <Input
                            id="edit-alert-window"
                            dir="ltr"
                            inputMode="numeric"
                            value={draft.alertWindowMinutes}
                            onChange={(e) => vm.updateField("alertWindowMinutes", e.target.value)}
                            aria-invalid={vm.validation.alertWindowInvalid}
                            className="tabular-nums"
                          />
                          {vm.validation.alertWindowInvalid && (
                            <p role="alert" className="text-xs text-destructive">
                              {t("webhooks.flagship.alerting.windowInvalid")}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          {/* 6. Metadata (Environment read-only + Owner avatar + Tags chips) */}
          <section className="grid gap-4 p-5 md:grid-cols-[minmax(0,30%)_minmax(0,1fr)]">
            <div className="flex items-start gap-2.5">
              <Tag
                className="mt-0.5 size-[18px] shrink-0 text-nx-ink-3"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <h2 className="text-sm font-semibold text-nx-ink">
                  {t("webhooks.flagship.edit.metadataSection")}
                </h2>
                <p className="text-xs leading-relaxed text-nx-ink-3">
                  {t("webhooks.flagship.edit.metadataHint")}
                </p>
              </div>
            </div>
            <div className="min-w-0 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-nx-ink">
                    {t("webhooks.flagship.detail.environmentLabel")}
                  </span>
                  <div className="flex h-10 items-center justify-between rounded-nx-control border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_55%,var(--nx-surface))] px-3">
                    <Badge variant={resolveWebhookEnvironmentBadgeVariant(vm.environment)}>
                      {t(`webhooks.flagship.environments.${vm.environment}`)}
                    </Badge>
                    <Lock className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                  </div>
                  <p className="text-xs text-nx-ink-3">
                    {t("webhooks.flagship.environments.immutableNote")}
                  </p>
                </div>

                {ownerRestricted ? (
                  <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                    {t("webhooks.flagship.owner.label")}:{" "}
                    {t("webhooks.flagship.posture.restricted")}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-webhook-owner" className="text-xs font-medium text-nx-ink">
                      {t("webhooks.flagship.owner.label")}
                    </Label>
                    <Select
                      value={draft.ownerUserId ?? UNASSIGNED_OWNER}
                      onValueChange={(val) =>
                        vm.updateField("ownerUserId", val === UNASSIGNED_OWNER ? null : val)
                      }
                    >
                      <SelectTrigger id="edit-webhook-owner" className="bg-nx-surface text-sm">
                        <SelectValue placeholder={t("webhooks.flagship.owner.placeholder")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={UNASSIGNED_OWNER}>
                          {t("webhooks.flagship.owner.unassigned")}
                        </SelectItem>
                        {vm.ownerOptions.map((opt) => (
                          <SelectItem key={opt.userId} value={opt.userId}>
                            <span className="inline-flex items-center gap-2">
                              <span
                                aria-hidden="true"
                                className="inline-grid size-5 shrink-0 place-items-center rounded-full bg-[color:color-mix(in_srgb,var(--nx-raised)_90%,var(--nx-line))] text-xs font-medium text-nx-ink-2"
                              >
                                {getOwnerInitials(opt.displayName, opt.initials)}
                              </span>
                              <span>{opt.displayName}</span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-nx-ink-3">
                      {t("webhooks.flagship.owner.stewardHint")}
                    </p>
                  </div>
                )}
              </div>

              {tagsRestricted ? (
                <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                  {t("webhooks.flagship.tags.label")}: {t("webhooks.flagship.posture.restricted")}
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="edit-webhook-tags" className="text-xs font-medium text-nx-ink">
                    {t("webhooks.flagship.tags.label")}
                  </Label>
                  {draft.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {draft.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-md border border-[color:color-mix(in_srgb,var(--nx-line)_80%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_65%,var(--nx-surface))] px-2 py-0.5 text-xs text-nx-ink"
                        >
                          <bdi dir="ltr" className="font-mono text-xs">
                            {tag}
                          </bdi>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={t("webhooks.flagship.tags.removeAria", { tag })}
                            onClick={() => vm.removeTag(tag)}
                            className="size-4 shrink-0 rounded-sm p-0 text-nx-ink-3 hover:text-nx-ink"
                          >
                            <X className="size-3" aria-hidden="true" />
                          </Button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Input
                      id="edit-webhook-tags"
                      dir={tagInput ? "ltr" : direction}
                      value={tagInput}
                      disabled={draft.tags.length >= MAX_WEBHOOK_TAGS}
                      onChange={(e) => {
                        setTagInput(e.target.value);
                        if (tagErrorKey) setTagErrorKey(null);
                      }}
                      onKeyDown={handleTagKeyDown}
                      placeholder={t("webhooks.flagship.tags.placeholder")}
                      className="h-9 flex-1 font-mono text-xs"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={draft.tags.length >= MAX_WEBHOOK_TAGS || !tagInput.trim()}
                      onClick={handleAddTag}
                      className="h-9 gap-1 px-3 text-xs"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      {t("webhooks.flagship.tags.addAction")}
                    </Button>
                  </div>
                  <p className="text-xs text-nx-ink-3">{t("webhooks.flagship.tags.hint")}</p>
                  {tagErrorKey && (
                    <p role="alert" className="text-xs text-destructive">
                      {t(tagErrorKey)}
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>
        </Card>

        {/* Sticky Right Rail: Delivery Health + Recent Attempts + Secret Management + Posture */}
        <aside className="min-w-0 space-y-4 self-start xl:sticky xl:top-6 xl:col-span-4">
          {/* 1. Delivery Health */}
          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">
                {t("webhooks.flagship.edit.deliveryHealthTitle")}
              </CardTitle>
              <CardDescription className="text-xs text-nx-ink-3">
                {t("webhooks.flagship.kpi.daysWindow", { days: 30 })}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2.5 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))] px-3 py-2.5">
                {healthState === "healthy" ? (
                  <CheckCircle2
                    className="size-5 shrink-0 text-success"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                ) : healthState === "degraded" ? (
                  <AlertTriangle
                    className="size-5 shrink-0 text-warning"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                ) : (
                  <PauseCircle
                    className="size-5 shrink-0 text-nx-ink-3"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-nx-ink">
                    {t(
                      healthState === "restricted"
                        ? "webhooks.flagship.posture.restricted"
                        : healthState === "healthy"
                          ? "webhooks.flagship.edit.deliveryHealthy"
                          : healthState === "degraded"
                            ? "webhooks.flagship.edit.deliveryDegraded"
                            : "webhooks.flagship.edit.deliveryPaused",
                    )}
                  </div>
                  <div className="text-xs text-nx-ink-3">
                    {t(
                      healthState === "restricted"
                        ? "webhooks.flagship.posture.restricted"
                        : healthState === "healthy"
                          ? "webhooks.flagship.edit.deliveryHealthyHint"
                          : healthState === "degraded"
                            ? "webhooks.flagship.edit.deliveryDegradedHint"
                            : "webhooks.flagship.edit.deliveryPausedHint",
                    )}
                  </div>
                </div>
              </div>

              <dl className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <dd className="text-base font-semibold tabular-nums text-nx-ink">
                    {successRateRestricted || totalDeliveriesRestricted ? (
                      t("webhooks.flagship.posture.restricted")
                    ) : webhook.totalDeliveries > 0 ? (
                      <bdi dir="ltr">{webhook.successRate.toFixed(1)}%</bdi>
                    ) : (
                      "—"
                    )}
                  </dd>
                  <dt className="text-nx-ink-3">{t("webhooks.stats.successRate")}</dt>
                </div>
                <div>
                  <dd className="text-base font-semibold tabular-nums text-nx-ink">
                    {successfulDeliveriesRestricted
                      ? t("webhooks.flagship.posture.restricted")
                      : formatCompactCount(webhook.successfulDeliveries, language)}
                  </dd>
                  <dt className="text-nx-ink-3">
                    {t("webhooks.flagship.intelligence.deliveredSeries")}
                  </dt>
                </div>
                <div>
                  <dd className="text-base font-semibold tabular-nums text-nx-ink">
                    {failedDeliveriesRestricted
                      ? t("webhooks.flagship.posture.restricted")
                      : numbers.format(webhook.failedDeliveries)}
                  </dd>
                  <dt className="text-nx-ink-3">
                    {t("webhooks.flagship.intelligence.failedSeries")}
                  </dt>
                </div>
              </dl>

              <SectionState
                isLoading={vm.isLoadingAnalytics7d}
                isEmpty={healthMetricsRestricted || sparkData7d.length === 0}
                emptyMessage={t(
                  healthMetricsRestricted
                    ? "webhooks.flagship.posture.restricted"
                    : "webhooks.analytics.noData",
                )}
                height={68}
                skeletonType="chart"
              >
                <ScripeAreaChart
                  ariaLabel={t("webhooks.flagship.edit.deliveryHealthTitle")}
                  data={sparkData7d}
                  xKey="date"
                  height={68}
                  showGrid={false}
                  showLegend={false}
                  compactAxes
                  xTickFormatter={(value) => formatChartDayTick(value, language)}
                  tooltipLabelFormatter={(value) => formatChartFullDate(value, language)}
                  series={[
                    {
                      key: "total",
                      label: t("webhooks.flagship.kpi.sparklineValue"),
                      color: "var(--nx-accent-fill-border)",
                      areaOpacity: 0.35,
                      areaEndOpacity: 0.02,
                      lineWidth: 2,
                    },
                  ]}
                />
              </SectionState>
            </CardContent>
          </Card>

          {/* 2. Recent Attempts mini-table */}
          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">
                {t("webhooks.flagship.edit.recentAttemptsTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              {recentAttempts.length === 0 ? (
                <p className="py-2 text-xs text-nx-ink-3">
                  {t("webhooks.flagship.detail.recentDeliveriesEmpty")}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)]">
                        <TableHead className="px-2 py-1.5 text-xs">
                          {t("webhooks.flagship.edit.recentTime")}
                        </TableHead>
                        <TableHead className="px-2 py-1.5 text-xs">
                          {t("webhooks.flagship.edit.recentEvent")}
                        </TableHead>
                        <TableHead className="px-2 py-1.5 text-end text-xs">
                          {t("webhooks.flagship.edit.recentStatus")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentAttempts.map((log) => (
                        <TableRow
                          key={log.id}
                          className="border-[color:color-mix(in_srgb,var(--nx-line)_50%,transparent)]"
                        >
                          <TableCell className="whitespace-nowrap px-2 py-2 text-xs tabular-nums text-nx-ink-3">
                            {formatRelativeTimeCompact(log.createdAt, language)}
                          </TableCell>
                          <TableCell className="max-w-[120px] truncate px-2 py-2 text-xs font-medium text-nx-ink">
                            <bdi dir="ltr">{log.eventType}</bdi>
                          </TableCell>
                          <TableCell className="whitespace-nowrap px-2 py-2 text-end">
                            <CellStatusDot
                              label={String(log.httpStatusCode || "—")}
                              tone={log.isSuccess ? "success" : "danger"}
                              className="justify-end leading-normal [&>span:last-child]:py-0.5"
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => router.push(`/integrations/webhooks/${webhookId}`)}
                className="h-8 w-full justify-center gap-1.5 text-xs text-nx-ink-2 hover:text-nx-ink"
              >
                <span>{t("webhooks.flagship.edit.viewFullLog")}</span>
                <ForwardIcon className="size-3.5" aria-hidden="true" />
              </Button>
            </CardContent>
          </Card>

          {/* 3. Secret Management callout */}
          <Card className="rounded-2xl border-[color:color-mix(in_srgb,var(--nx-accent-fill)_32%,var(--nx-line))] bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_8%,var(--nx-surface))]">
            <CardContent className="flex items-start gap-2.5 p-4 text-xs">
              <Lock
                className="mt-0.5 size-4 shrink-0 text-nx-ink"
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <div className="space-y-1">
                <div className="font-semibold text-nx-ink">
                  {t("webhooks.flagship.edit.secretManagementTitle")}
                </div>
                <p className="leading-relaxed text-nx-ink-2">
                  {t("webhooks.flagship.edit.secretManagementNote")}
                </p>
              </div>
            </CardContent>
          </Card>

          {postureProps && vm.posturePreview && vm.posturePreview.maxScore > 0 && (
            <SecurityPostureCard
              visual="segments"
              compact
              collapsibleFactors
              toggleFactorsLabel={t("webhooks.flagship.posture.viewFactors")}
              eyebrow={t("webhooks.flagship.posture.eyebrow")}
              title={t("webhooks.flagship.posture.title")}
              gaugeAriaLabel={t("webhooks.flagship.posture.title")}
              recommendationsTitle={t("webhooks.flagship.posture.recommendationsTitle")}
              className="rounded-2xl"
              {...postureProps}
            />
          )}
        </aside>
      </div>

      {/* Sticky bottom action footer */}
      <footer className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-nx-surface px-4 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="text-xs text-nx-ink-2">
          {vm.validation.hasValidationErrors
            ? t("webhooks.flagship.edit.validationHint")
            : vm.isDirty
              ? t("webhooks.flagship.edit.unsavedChanges")
              : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(`/integrations/webhooks/${webhookId}`)}
          >
            {t("webhooks.flagship.edit.cancel")}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={detailVm.isRotating}
            loading={detailVm.isRotating}
            onClick={() => setRotateConfirmOpen(true)}
            className="gap-1.5 border-rose-200/80 bg-rose-50/70 text-rose-700 hover:bg-rose-100/70 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/50"
          >
            {!detailVm.isRotating && <RefreshCw className="size-3.5" aria-hidden="true" />}
            {t("webhooks.flagship.edit.rotateSecret")}
          </Button>
          <Button
            type="button"
            disabled={!canSave}
            loading={detailVm.isUpdating}
            onClick={() => vm.save()}
            className="min-w-32 gap-1.5 font-semibold disabled:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_45%,var(--nx-line))] disabled:bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_45%,var(--nx-surface))] disabled:text-nx-ink-2"
          >
            {!detailVm.isUpdating && (
              <Check className="size-4" strokeWidth={2.25} aria-hidden="true" />
            )}
            {detailVm.isUpdating
              ? t("webhooks.flagship.edit.saving")
              : t("webhooks.flagship.edit.saveChanges")}
          </Button>
        </div>
      </footer>

      {/* Rotate secret confirmation */}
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
                detailVm.rotateSecret();
                setRotateConfirmOpen(false);
              }}
            >
              {t("webhooks.rotateSecretConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* One-time rotated secret reveal */}
      <RotatedWebhookSecretDialog
        secret={detailVm.rotatedSecret}
        previousSecretExpiresAt={detailVm.rotatedPreviousSecretExpiresAt}
        onClose={detailVm.clearRotatedSecret}
      />
    </div>
  );
}
