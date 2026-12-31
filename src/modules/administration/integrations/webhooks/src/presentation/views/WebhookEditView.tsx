// FILE-EXCEPTION: file length
/**
 * Dedicated Flagship Webhook Edit Screen (`/integrations/webhooks/$id/edit`).
 *
 * Horizontal 2-column section layout:
 * - Endpoint details & identity (immutable Environment badge + note)
 * - Event subscriptions (real catalog search + retained events)
 * - Security & signing (static GET-masked sentinel + X-Webhook-Signature + Rotate Secret)
 * - Retry policy (FLS-safe max retries & circuit breaker threshold)
 * - Ownership (non-PII tenant member steward selector)
 * Right rail: live per-endpoint 7d delivery health sparkline, SecurityPostureCard preview,
 * and recent delivery attempts. Sticky bottom footer with Cancel / Rotate Secret / Save Changes.
 */
"use client";

import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Users,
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
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Checkbox } from "@core/ui/checkbox";
import { EmptyState } from "@core/ui/empty-state";
import { IdentityNoticeBanner } from "@core/ui/identity-notice-banner";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { SectionState } from "@core/ui/section-state";
import { SecurityPostureCard } from "@core/ui/security-posture-card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Skeleton } from "@core/ui/skeleton";
import { Textarea } from "@core/ui/textarea";
import { ScripeBarChart } from "@core/ui/chart";
import {
  WEBHOOK_ICON_COLORS,
  WEBHOOK_ICON_KEYS,
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
  WEBHOOK_USE_CASES,
  WEBHOOK_USE_CASE_DEFAULTS,
  type WebhookIconColor,
  type WebhookIconKey,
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
  formatChartWeekdayTick,
  formatCompactCount,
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
          title={t("webhooks.notFound")}
          description={detailVm.error?.message || t("webhooks.notFoundDesc")}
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
  const maxRetriesRestricted = restricted("maxRetries");
  const maxFailuresRestricted = restricted("maxConsecutiveFailures");
  const ownerRestricted = restricted("ownerUserId");

  const ActiveIcon = resolveWebhookIcon(draft.iconKey, draft.useCase);
  const activeTone = resolveWebhookIconTone(draft.iconColor, draft.useCase);

  const postureProps = vm.posturePreview
    ? mapWebhookPostureToCardProps(vm.posturePreview, t)
    : null;

  const daily7d = (vm.analytics7d?.dailyStats ?? []).slice(-7);
  const barData7d = daily7d.map((d) => ({ date: d.date, total: d.total }));
  const total7d = daily7d.reduce((sum, d) => sum + (Number.isFinite(d.total) ? d.total : 0), 0);
  const recentAttempts = detailVm.deliveryLogs.slice(0, 4);
  const selectedOwnerName =
    vm.ownerOptions.find((opt) => opt.userId === draft.ownerUserId)?.displayName ??
    webhook.ownerName ??
    null;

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
          {/* 1. Endpoint details & identity */}
          <section className="grid gap-4 p-5 md:grid-cols-[minmax(0,32%)_minmax(0,1fr)]">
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
                    <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
                      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                      {t("webhooks.flagship.edit.nameTooLong")}
                    </p>
                  )}
                </div>
              )}

              {!urlRestricted ? (
                <div className="space-y-1.5">
                  <Label htmlFor="edit-webhook-url" className="text-xs font-medium text-nx-ink">
                    {t("webhooks.url")} <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="edit-webhook-url"
                    dir="ltr"
                    value={draft.url}
                    onChange={(e) => vm.updateField("url", e.target.value)}
                    aria-invalid={vm.validation.urlInvalid}
                    className="font-mono text-sm"
                  />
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

              {/* Immutable Environment readout */}
              <div className="space-y-1.5 rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-nx-ink">
                    {t("webhooks.flagship.detail.environmentLabel")}
                  </span>
                  <Badge variant={resolveWebhookEnvironmentBadgeVariant(vm.environment)}>
                    {t(`webhooks.flagship.environments.${vm.environment}`)}
                  </Badge>
                </div>
                <p className="text-xs text-nx-ink-3">
                  {t("webhooks.flagship.environments.immutableNote")}
                </p>
              </div>

              {/* Compact quiet Select for Use case & icon (zero rainbow wall!) */}
              {useCaseRestricted ? (
                <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                  {t("webhooks.flagship.wizard.useCaseLabel")}:{" "}
                  {t("webhooks.flagship.posture.restricted")}
                </div>
              ) : (
                <div className="space-y-2.5">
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
                  {draft.useCase === "custom" && (!iconKeyRestricted || !iconColorRestricted) && (
                    <div className="grid grid-cols-1 gap-3 rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))] p-3 sm:grid-cols-2">
                      {!iconKeyRestricted && (
                        <div className="space-y-1.5">
                          <Label htmlFor="edit-custom-icon" className="text-xs text-nx-ink">
                            {t("webhooks.flagship.wizard.customIconLabel")}
                          </Label>
                          <Select
                            value={draft.iconKey ?? "globe"}
                            onValueChange={(val) =>
                              vm.updateField("iconKey", val as WebhookIconKey)
                            }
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
                </div>
              )}
            </div>
          </section>

          {/* 2. Event subscriptions */}
          <section className="grid gap-4 p-5 md:grid-cols-[minmax(0,32%)_minmax(0,1fr)]">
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
                      placeholder={t("webhooks.form.searchEvents")}
                      value={eventsCatalog.eventSearchTerm}
                      onChange={(e) => eventsCatalog.setEventSearchTerm(e.target.value)}
                      className="h-9 ps-9 text-sm"
                    />
                  </div>
                  <div className="overflow-hidden rounded-nx-lg border border-nx-line">
                    <Accordion type="multiple" className="w-full">
                      {Object.entries(eventsCatalog.eventsByCategory).map(([category, events]) => {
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
                                      onCheckedChange={() => eventsCatalog.toggleEvent(evt.key)}
                                      className="mt-0.5"
                                    />
                                    <div className="min-w-0">
                                      <div className="text-xs font-medium text-nx-ink">
                                        {webhookEventLabel(t, evt.key, evt.description)}
                                      </div>
                                      <bdi dir="ltr" className="font-mono text-xs text-nx-ink-3">
                                        {evt.key}
                                      </bdi>
                                    </div>
                                  </label>
                                );
                              })}
                            </AccordionContent>
                          </AccordionItem>
                        );
                      })}
                    </Accordion>
                  </div>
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

          {/* 3. Security & signing */}
          <section className="grid gap-4 p-5 md:grid-cols-[minmax(0,32%)_minmax(0,1fr)]">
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

          {/* 4. Retry policy */}
          <section className="grid gap-4 p-5 md:grid-cols-[minmax(0,32%)_minmax(0,1fr)]">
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
            <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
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
          </section>

          {/* 5. Ownership */}
          <section className="grid gap-4 p-5 md:grid-cols-[minmax(0,32%)_minmax(0,1fr)]">
            <div className="flex items-start gap-2.5">
              <Users
                className="mt-0.5 size-[18px] shrink-0 text-nx-ink-3"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <h2 className="text-sm font-semibold text-nx-ink">
                  {t("webhooks.flagship.edit.ownershipSection")}
                </h2>
                <p className="text-xs leading-relaxed text-nx-ink-3">
                  {t("webhooks.flagship.edit.ownershipHint")}
                </p>
              </div>
            </div>
            <div className="min-w-0 space-y-2">
              {ownerRestricted ? (
                <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                  {t("webhooks.flagship.owner.label")}: {t("webhooks.flagship.posture.restricted")}
                </div>
              ) : (
                <>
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
                </>
              )}
            </div>
          </section>
        </Card>

        {/* Sticky Right Rail: Endpoint Summary + 7d Delivery Health + Posture + Recent Attempts */}
        <aside className="min-w-0 space-y-4 self-start xl:sticky xl:top-6 xl:col-span-4">
          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">
                {t("webhooks.flagship.edit.summaryTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <dl className="divide-y divide-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)]">
                <div className="flex items-center justify-between gap-2 py-2 first:pt-0">
                  <dt className="text-nx-ink-3">{t("webhooks.flagship.table.status")}</dt>
                  <dd>
                    <WebhookStatusBadge
                      isActive={webhook.isActive}
                      isAutoDisabled={webhook.isAutoDisabled}
                    />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2">
                  <dt className="text-nx-ink-3">
                    {t("webhooks.flagship.detail.environmentLabel")}
                  </dt>
                  <dd>
                    <Badge variant={resolveWebhookEnvironmentBadgeVariant(vm.environment)}>
                      {t(`webhooks.flagship.environments.${vm.environment}`)}
                    </Badge>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2">
                  <dt className="text-nx-ink-3">{t("common.created")}</dt>
                  <dd className="font-medium text-nx-ink">
                    <span className="tabular-nums">
                      {formatChartDayTick(webhook.createdAt, language)}
                    </span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2">
                  <dt className="text-nx-ink-3">{t("webhooks.flagship.detail.ownerLabel")}</dt>
                  <dd className="max-w-[160px] truncate font-medium text-nx-ink">
                    {ownerRestricted
                      ? t("webhooks.flagship.posture.restricted")
                      : selectedOwnerName || t("webhooks.flagship.owner.unassigned")}
                  </dd>
                </div>
              </dl>
              {!eventsRestricted && draft.events.length > 0 && (
                <div className="space-y-1.5 border-t border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] pt-2.5">
                  <div className="font-medium text-nx-ink-3">{t("webhooks.events")}</div>
                  <div className="flex flex-wrap gap-1">
                    {draft.events.slice(0, 4).map((eventKey) => (
                      <Badge
                        key={eventKey}
                        variant="secondary"
                        className="max-w-full truncate px-2 py-0.5 text-xs font-normal"
                      >
                        <span className="truncate">{webhookEventLabel(t, eventKey)}</span>
                      </Badge>
                    ))}
                    {draft.events.length > 4 && (
                      <Badge variant="outline" className="px-1.5 py-0.5 text-xs tabular-nums">
                        <bdi dir="ltr">+{draft.events.length - 4}</bdi>
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">
                {t("webhooks.flagship.edit.deliveryHealthTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl font-semibold leading-tight tabular-nums text-nx-ink">
                  {formatCompactCount(total7d, language)}
                </span>
                <span className="text-xs text-nx-ink-3">
                  {t("webhooks.flagship.kpi.daysWindow", { days: 7 })}
                </span>
              </div>
              <SectionState
                isLoading={vm.isLoadingAnalytics7d}
                isEmpty={barData7d.length === 0}
                emptyMessage={t("webhooks.analytics.noData")}
                height={104}
                skeletonType="chart"
              >
                <ScripeBarChart
                  ariaLabel={t("webhooks.flagship.edit.deliveryHealthTitle")}
                  data={barData7d}
                  xKey="date"
                  height={104}
                  showGrid={false}
                  showValueAxis={false}
                  xTickFormatter={(value) => formatChartWeekdayTick(value, language)}
                  tooltipLabelFormatter={(value) => formatChartFullDate(value, language)}
                  series={[
                    {
                      key: "total",
                      label: t("webhooks.flagship.kpi.sparklineValue"),
                      color: "var(--nx-accent-fill-border)",
                      barMaxWidth: 28,
                      barRadius: [5, 5, 0, 0],
                    },
                  ]}
                />
              </SectionState>
              <dl className="grid grid-cols-2 gap-2 border-t border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] pt-2.5 text-xs">
                <div>
                  <dt className="text-nx-ink-3">{t("webhooks.stats.total")}</dt>
                  <dd className="font-semibold tabular-nums text-nx-ink">
                    {numbers.format(webhook.totalDeliveries)}
                  </dd>
                </div>
                <div>
                  <dt className="text-nx-ink-3">{t("webhooks.stats.successRate")}</dt>
                  <dd className="font-semibold tabular-nums text-nx-ink">
                    {webhook.totalDeliveries > 0 ? (
                      <bdi dir="ltr">{webhook.successRate.toFixed(1)}%</bdi>
                    ) : (
                      "—"
                    )}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {postureProps && vm.posturePreview && vm.posturePreview.maxScore > 0 && (
            <SecurityPostureCard
              visual="segments"
              eyebrow={t("webhooks.flagship.posture.eyebrow")}
              title={t("webhooks.flagship.posture.title")}
              gaugeAriaLabel={t("webhooks.flagship.posture.title")}
              recommendationsTitle={t("webhooks.flagship.posture.recommendationsTitle")}
              className="rounded-2xl"
              {...postureProps}
            />
          )}

          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">
                {t("webhooks.flagship.edit.recentAttemptsTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {recentAttempts.length === 0 ? (
                <p className="py-2 text-xs text-nx-ink-3">
                  {t("webhooks.flagship.detail.recentDeliveriesEmpty")}
                </p>
              ) : (
                <ul className="m-0 list-none divide-y divide-[color:color-mix(in_srgb,var(--nx-line)_55%,transparent)] p-0">
                  {recentAttempts.map((log) => (
                    <li
                      key={log.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs first:pt-1 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-nx-ink">
                          {webhookEventLabel(t, log.eventType)}
                        </div>
                        <span className="text-xs tabular-nums text-nx-ink-3">
                          {formatChartDayTick(log.createdAt, language)}
                        </span>
                      </div>
                      <CellStatusDot
                        label={String(log.httpStatusCode || "—")}
                        tone={log.isSuccess ? "success" : "danger"}
                        className="shrink-0 leading-normal [&>span:last-child]:py-0.5"
                      />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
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
            className="min-w-32 gap-1.5 font-semibold"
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
