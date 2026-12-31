"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Clock, Code2, Copy, Database, RefreshCw } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Separator } from "@core/ui/separator";
import { Switch } from "@core/ui/switch";
import {
  WEBHOOK_RETRY_STRATEGIES,
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
  computeRetryScheduleSeconds,
  computeTotalRetryDurationSeconds,
  type WebhookRetryBackoffStrategy,
} from "../../domain/entities/WebhookMetadata";
import type { WebhookFormViewModel } from "../viewmodels/useWebhookFormViewModel";
import { formatRetryDelayCompact } from "../webhookVisualMeta";
import { WebhookFormCustomFieldsSection } from "./WebhookFormCustomFieldsSection";

interface WebhookWizardDeliveryStepProps {
  vm: WebhookFormViewModel;
}

const BACKOFF_FACTOR_LABEL: Record<WebhookRetryBackoffStrategy, string> = {
  Exponential: "2×",
  Linear: "+1×",
  Fixed: "1×",
};

/**
 * Step 3 of the 5-step webhook wizard (CN-VR-27): Retry Strategy + 4-stat schedule strip,
 * Timeout card, Dead-Letter Queue toggle, dark JSON Sample Payload Preview with Copy,
 * and optional workspace custom fields.
 */
export function WebhookWizardDeliveryStep({ vm }: WebhookWizardDeliveryStepProps) {
  const { t, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const [previewKey, setPreviewKey] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [maxRetriesDraft, setMaxRetriesDraft] = useState(() => String(vm.maxRetries));
  const [initialDelayDraft, setInitialDelayDraft] = useState(() =>
    String(vm.initialRetryDelaySeconds),
  );
  const [maxDelayDraft, setMaxDelayDraft] = useState(() => String(vm.maxRetryDelaySeconds));
  const [breakerDraft, setBreakerDraft] = useState(() => String(vm.maxConsecutiveFailures));
  const [timeoutDraft, setTimeoutDraft] = useState(() => String(vm.timeoutSeconds));
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function parseNumericDraft(raw: string, setter: (next: number) => void) {
    const trimmed = raw.trim();
    if (!trimmed) {
      setter(Number.NaN);
      return;
    }
    const parsed = Number(trimmed);
    setter(Number.isInteger(parsed) ? parsed : Number.NaN);
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const hasFiniteRetryParams =
    Number.isFinite(vm.maxRetries) &&
    Number.isFinite(vm.initialRetryDelaySeconds) &&
    Number.isFinite(vm.maxRetryDelaySeconds);
  const scheduleSeconds = computeRetryScheduleSeconds(
    vm.maxRetries,
    vm.initialRetryDelaySeconds,
    vm.maxRetryDelaySeconds,
    vm.retryBackoffStrategy,
  );
  const totalDurationSec = computeTotalRetryDurationSeconds(scheduleSeconds);
  const timelineSteps = scheduleSeconds
    .slice(0, 6)
    .map((sec) => formatRetryDelayCompact(sec, t))
    .join(", ");

  const candidateEvents =
    vm.selectedEvents.length > 0
      ? vm.availableEvents.filter((item) => vm.selectedEvents.includes(item.key))
      : vm.availableEvents;
  const effectivePreviewKey =
    (previewKey && candidateEvents.some((item) => item.key === previewKey) && previewKey) ||
    candidateEvents[0]?.key ||
    vm.selectedEvents[0] ||
    "domain.event.occurred";
  const matchedEvent = vm.availableEvents.find((item) => item.key === effectivePreviewKey);

  const rawSamplePayload =
    matchedEvent?.samplePayloadJson?.trim() ||
    JSON.stringify(
      {
        id: "evt_01JXYZ9EXAMPLE000001",
        type: effectivePreviewKey,
        environment: vm.environment,
        timestamp: "2026-12-31T12:00:00Z",
        data: {
          resourceId: "res_example_01",
          status: "updated",
        },
      },
      null,
      2,
    );

  const handleCopyPayload = () => {
    navigator.clipboard
      ?.writeText(rawSamplePayload)
      .then(() => {
        setCopied(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {
        // Ignore clipboard denials in restricted browser contexts.
      });
  };

  const isRecommendedTimeout = vm.timeoutSeconds >= 15 && vm.timeoutSeconds <= 30;

  return (
    <div className="space-y-4">
      {/* Retry Strategy Card */}
      <section className="space-y-4 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-nx-line bg-nx-raised text-nx-ink-2">
              <RefreshCw className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-nx-ink">
                {t("webhooks.flagship.wizard.retryStrategyTitle")}
              </h3>
              <p className="text-xs text-nx-ink-3">
                {t("webhooks.flagship.wizard.retryStrategyDesc")}
              </p>
            </div>
          </div>
          <div className="w-full sm:w-56">
            <Label htmlFor="wizard-retry-strategy" className="sr-only">
              {t("webhooks.flagship.retry.strategyLabel")}
            </Label>
            <Select
              value={vm.retryBackoffStrategy}
              onValueChange={(val) =>
                vm.setRetryBackoffStrategy(val as WebhookRetryBackoffStrategy)
              }
            >
              <SelectTrigger id="wizard-retry-strategy" className="h-9 bg-nx-surface text-xs">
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
        </div>

        {/* 4-stat schedule strip */}
        <dl className="grid grid-cols-2 divide-y divide-nx-line rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_45%,var(--nx-surface))] sm:grid-cols-4 sm:divide-y-0 sm:[&>div:not(:first-child)]:border-s [&>div]:border-nx-line">
          <div className="px-3 py-2.5">
            <dt className="text-xs text-nx-ink-3">
              {t("webhooks.flagship.wizard.retryMaxAttemptsTile")}
            </dt>
            <dd className="mt-0.5 text-sm font-semibold tabular-nums text-nx-ink">
              {Number.isFinite(vm.maxRetries) ? numbers.format(vm.maxRetries) : "—"}
            </dd>
          </div>
          <div className="px-3 py-2.5">
            <dt className="text-xs text-nx-ink-3">
              {t("webhooks.flagship.wizard.retryInitialDelayTile")}
            </dt>
            <dd className="mt-0.5 text-sm font-semibold tabular-nums text-nx-ink">
              <bdi>{formatRetryDelayCompact(vm.initialRetryDelaySeconds, t)}</bdi>
            </dd>
          </div>
          <div className="px-3 py-2.5">
            <dt className="text-xs text-nx-ink-3">
              {t("webhooks.flagship.wizard.retryBackoffFactorTile")}
            </dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold text-nx-ink">
              <bdi dir="ltr">{BACKOFF_FACTOR_LABEL[vm.retryBackoffStrategy]}</bdi>
            </dd>
          </div>
          <div className="px-3 py-2.5">
            <dt className="text-xs text-nx-ink-3">
              {t("webhooks.flagship.wizard.retryMaxDelayTile")}
            </dt>
            <dd className="mt-0.5 text-sm font-semibold tabular-nums text-nx-ink">
              <bdi>{formatRetryDelayCompact(vm.maxRetryDelaySeconds, t)}</bdi>
            </dd>
          </div>
        </dl>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="wizard-max-retries" className="text-xs font-medium text-nx-ink">
              {t("webhooks.maxRetries")}
            </Label>
            <Input
              id="wizard-max-retries"
              type="number"
              min={0}
              max={10}
              value={maxRetriesDraft}
              onChange={(e) => {
                setMaxRetriesDraft(e.target.value);
                parseNumericDraft(e.target.value, vm.setMaxRetries);
              }}
              aria-invalid={Boolean(vm.maxRetriesError)}
              className="h-9 text-sm tabular-nums"
            />
            {vm.maxRetriesError && (
              <p role="alert" className="text-xs text-destructive">
                {vm.maxRetriesError}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wizard-initial-delay" className="text-xs font-medium text-nx-ink">
              {t("webhooks.flagship.retry.initialDelayLabel")}
            </Label>
            <Input
              id="wizard-initial-delay"
              type="number"
              min={1}
              max={300}
              value={initialDelayDraft}
              onChange={(e) => {
                setInitialDelayDraft(e.target.value);
                parseNumericDraft(e.target.value, vm.setInitialRetryDelaySeconds);
              }}
              aria-invalid={Boolean(vm.initialDelayError)}
              className="h-9 text-sm tabular-nums"
            />
            {vm.initialDelayError && (
              <p role="alert" className="text-xs text-destructive">
                {vm.initialDelayError}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wizard-max-delay" className="text-xs font-medium text-nx-ink">
              {t("webhooks.flagship.retry.maxDelayLabel")}
            </Label>
            <Input
              id="wizard-max-delay"
              type="number"
              min={10}
              max={86400}
              value={maxDelayDraft}
              onChange={(e) => {
                setMaxDelayDraft(e.target.value);
                parseNumericDraft(e.target.value, vm.setMaxRetryDelaySeconds);
              }}
              aria-invalid={Boolean(vm.maxDelayError)}
              className="h-9 text-sm tabular-nums"
            />
            {vm.maxDelayError && (
              <p role="alert" className="text-xs text-destructive">
                {vm.maxDelayError}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wizard-breaker" className="text-xs font-medium text-nx-ink">
              {t("webhooks.maxConsecutiveFailures")}
            </Label>
            <Input
              id="wizard-breaker"
              type="number"
              min={1}
              max={100}
              value={breakerDraft}
              onChange={(e) => {
                setBreakerDraft(e.target.value);
                parseNumericDraft(e.target.value, vm.setMaxConsecutiveFailures);
              }}
              aria-invalid={Boolean(vm.maxFailuresError)}
              className="h-9 text-sm tabular-nums"
            />
            {vm.maxFailuresError && (
              <p role="alert" className="text-xs text-destructive">
                {vm.maxFailuresError}
              </p>
            )}
          </div>
        </div>

        <p className="text-xs text-nx-ink-2">
          {!hasFiniteRetryParams
            ? "—"
            : scheduleSeconds.length === 0
              ? t("webhooks.flagship.retry.noRetries")
              : t("webhooks.flagship.retry.schedulePreview", {
                  total: formatRetryDelayCompact(totalDurationSec, t),
                  steps: `${timelineSteps}${scheduleSeconds.length > 6 ? ", …" : ""}`,
                })}
        </p>
      </section>

      {/* Timeout + DLQ Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="space-y-3 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-nx-line bg-nx-raised text-nx-ink-2">
                <Clock className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-nx-ink">
                  {t("webhooks.flagship.wizard.timeoutTitle")}
                </h3>
                <p className="text-xs text-nx-ink-3">{t("webhooks.flagship.wizard.timeoutDesc")}</p>
              </div>
            </div>
            {isRecommendedTimeout && (
              <Badge variant="success" className="shrink-0 text-xs">
                {t("webhooks.flagship.wizard.timeoutRecommended")}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="wizard-timeout" className="sr-only">
              {t("webhooks.flagship.retry.timeoutLabel")}
            </Label>
            <Input
              id="wizard-timeout"
              type="number"
              min={1}
              max={60}
              value={timeoutDraft}
              onChange={(e) => {
                setTimeoutDraft(e.target.value);
                parseNumericDraft(e.target.value, vm.setTimeoutSeconds);
              }}
              aria-invalid={Boolean(vm.timeoutError)}
              className="h-9 w-28 text-sm tabular-nums"
            />
            <span className="text-xs text-nx-ink-2">
              {t("webhooks.flagship.wizard.timeoutSecondsUnit")}
            </span>
          </div>
          {vm.timeoutError && (
            <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
              <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
              {vm.timeoutError}
            </p>
          )}
        </section>

        <section className="flex flex-col justify-between gap-3 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-nx-line bg-nx-raised text-nx-ink-2">
                <Database className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div>
                <Label htmlFor="wizard-dlq-switch" className="text-sm font-semibold text-nx-ink">
                  {t("webhooks.flagship.wizard.dlqCardTitle")}
                </Label>
                <p className="mt-0.5 text-xs leading-relaxed text-nx-ink-3">
                  {t("webhooks.flagship.wizard.dlqCardDesc")}
                </p>
              </div>
            </div>
            <Switch
              id="wizard-dlq-switch"
              checked={vm.deadLetterEnabled}
              onCheckedChange={vm.setDeadLetterEnabled}
            />
          </div>
          <p className="text-xs text-nx-ink-3">{t("webhooks.flagship.retry.deadLetterHint")}</p>
        </section>
      </div>

      {/* Dark JSON Sample Payload Preview Card */}
      <section className="space-y-3 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Code2 className="size-4 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
            <h3 className="text-sm font-semibold text-nx-ink">
              {t("webhooks.flagship.wizard.samplePayloadTitle")}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {candidateEvents.length > 0 && (
              <Select value={effectivePreviewKey} onValueChange={setPreviewKey}>
                <SelectTrigger
                  aria-label={t("webhooks.flagship.wizard.sampleEventSelectLabel")}
                  className="h-8 w-48 bg-nx-surface font-mono text-xs"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {candidateEvents.map((evt) => (
                    <SelectItem key={evt.key} value={evt.key}>
                      <bdi dir="ltr" className="font-mono text-xs">
                        {evt.key}
                      </bdi>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 px-2.5 text-xs"
              onClick={handleCopyPayload}
            >
              {copied ? (
                <Check className="size-3.5 text-success" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
              <span>
                {t(
                  copied
                    ? "webhooks.flagship.commandCenter.payloadCopied"
                    : "webhooks.flagship.commandCenter.copyPayload",
                )}
              </span>
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="outline" className="font-mono text-xs">
            <bdi dir="ltr">{WEBHOOK_SIGNATURE_HEADER}</bdi>
          </Badge>
          <Badge variant="outline" className="font-mono text-xs">
            <bdi dir="ltr">{WEBHOOK_TIMESTAMP_HEADER}</bdi>
          </Badge>
          <span className="text-xs text-nx-ink-3">
            {t("webhooks.flagship.wizard.signatureContract")}
          </span>
        </div>
        <pre
          dir="ltr"
          className="max-h-56 overflow-auto rounded-xl border border-nx-line bg-[#0f1419] p-3.5 text-left font-mono text-xs leading-relaxed text-[#e6edf3] [overflow-wrap:anywhere]"
        >
          {rawSamplePayload}
        </pre>
      </section>

      {(vm.customFieldsLoading || vm.customFieldConfigs.length > 0) && (
        <>
          <Separator />
          <WebhookFormCustomFieldsSection vm={vm} hideWhenEmpty />
        </>
      )}
    </div>
  );
}
