"use client";

import { Check, CheckCircle2 } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import { EntityIconTile } from "@core/ui/entity-icon-tile";
import { SecurityPostureCard } from "@core/ui/security-posture-card";
import type { WebhookFormViewModel } from "../viewmodels/useWebhookFormViewModel";
import { computeWebhookSecurityPosture } from "../../domain/entities/WebhookSecurityPosture";
import {
  mapWebhookPostureToCardProps,
  resolveWebhookEnvironmentBadgeVariant,
  resolveWebhookIcon,
  resolveWebhookIconTone,
} from "../webhookVisualMeta";
import { WebhookSetupGuideLink } from "./WebhookSetupGuideLink";

interface WebhookWizardRailProps {
  vm: WebhookFormViewModel;
  endpointValid: boolean;
  eventsValid: boolean;
  deliveryValid: boolean;
  securityValid: boolean;
  reviewReady: boolean;
}

/**
 * Right sticky rail for the 5-step webhook wizard (CN-VR-27):
 * Live `POST https://...` preview, 3 mini-tiles, circular Security Score gauge,
 * and 5-item Configuration Checklist.
 */
export function WebhookWizardRail({
  vm,
  endpointValid,
  eventsValid,
  deliveryValid,
  securityValid,
  reviewReady,
}: WebhookWizardRailProps) {
  const { t, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const ActiveIcon = resolveWebhookIcon(vm.iconKey, vm.useCase);
  const activeTone = resolveWebhookIconTone(vm.iconColor, vm.useCase);

  const eventCount = vm.subscribeAllEvents ? vm.availableEvents.length : vm.selectedEvents.length;
  const effectiveEvents = vm.subscribeAllEvents
    ? vm.availableEvents.map((e) => e.key)
    : vm.selectedEvents;

  const posture = computeWebhookSecurityPosture({
    url: vm.url,
    events: effectiveEvents,
    maxRetries: vm.maxRetries,
    maxConsecutiveFailures: vm.maxConsecutiveFailures,
    isActive: true,
    consecutiveFailures: 0,
    totalDeliveries: 0,
    successRatePct: 100,
  });
  const postureProps = mapWebhookPostureToCardProps(posture, t);

  const checklist = [
    { label: t("webhooks.wizard.stepEndpoint"), ready: endpointValid },
    { label: t("webhooks.wizard.stepEvents"), ready: eventsValid },
    { label: t("webhooks.wizard.stepDelivery"), ready: deliveryValid },
    { label: t("webhooks.flagship.wizard.stepSecurity"), ready: securityValid },
    { label: t("webhooks.wizard.stepReview"), ready: reviewReady },
  ];
  const doneCount = checklist.filter((item) => item.ready).length;

  return (
    <aside aria-label={t("webhooks.wizard.summaryTitle")} className="min-w-0 lg:sticky lg:top-4">
      <Card className="divide-y divide-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] overflow-hidden rounded-2xl">
        {/* Header + Live POST Preview */}
        <div className="space-y-3 p-4">
          <header className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <EntityIconTile icon={ActiveIcon} tone={activeTone} size="sm" />
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-nx-ink">
                  {vm.name.trim() || t("webhooks.wizard.summaryTitle")}
                </h2>
                <p className="text-xs text-nx-ink-3">{t("webhooks.wizard.summaryHint")}</p>
              </div>
            </div>
            <Badge variant="success" className="shrink-0 text-xs">
              {t("webhooks.flagship.wizard.livePreviewBadge")}
            </Badge>
          </header>

          <div className="rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_55%,var(--nx-surface))] px-3 py-2.5">
            <span className="text-xs font-medium text-nx-ink-3">
              {t("webhooks.flagship.wizard.livePreviewTitle")}
            </span>
            <p dir="ltr" className="mt-1 truncate font-mono text-xs text-nx-ink">
              <span className="me-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                {t("webhooks.flagship.wizard.httpMethodPost")}
              </span>
              {vm.url || t("webhooks.wizard.unset")}
            </p>
          </div>

          {/* 3 mini-tiles */}
          <dl className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-lg border border-nx-line bg-nx-surface p-2 text-center">
              <dt className="truncate text-nx-ink-3">
                {t("webhooks.flagship.wizard.selectedEventsTile")}
              </dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums text-nx-ink">
                {numbers.format(eventCount)}
              </dd>
            </div>
            <div className="rounded-lg border border-nx-line bg-nx-surface p-2 text-center">
              <dt className="truncate text-nx-ink-3">{t("webhooks.flagship.wizard.envTile")}</dt>
              <dd className="mt-0.5">
                <Badge
                  variant={resolveWebhookEnvironmentBadgeVariant(vm.environment)}
                  className="max-w-full truncate px-1.5 text-xs"
                >
                  {t(`webhooks.flagship.environments.${vm.environment}`)}
                </Badge>
              </dd>
            </div>
            <div className="rounded-lg border border-nx-line bg-nx-surface p-2 text-center">
              <dt className="truncate text-nx-ink-3">
                {t("webhooks.flagship.wizard.retryProfileTile")}
              </dt>
              <dd className="mt-0.5 truncate text-xs font-semibold text-nx-ink">
                {t(`webhooks.flagship.retry.${vm.retryBackoffStrategy}Short`)}
              </dd>
            </div>
          </dl>
        </div>

        {/* Circular Security Score Gauge */}
        {posture.maxScore > 0 && (
          <SecurityPostureCard
            visual="gauge"
            compact
            collapsibleFactors
            toggleFactorsLabel={t("webhooks.flagship.posture.viewFactors")}
            eyebrow={t("webhooks.flagship.posture.eyebrow")}
            title={t("webhooks.flagship.posture.title")}
            gaugeAriaLabel={t("webhooks.flagship.posture.title")}
            recommendationsTitle={t("webhooks.flagship.posture.recommendationsTitle")}
            className="rounded-none border-0 shadow-none"
            {...postureProps}
          />
        )}

        {/* 5-step Configuration Checklist */}
        <div className="space-y-2.5 px-4 py-3.5">
          <h3 className="flex items-center justify-between gap-2 text-xs font-semibold text-nx-ink">
            <span>{t("webhooks.flagship.wizard.checklistTitle")}</span>
            <span className="tabular-nums text-nx-ink-3">
              {t("webhooks.flagship.wizard.checklistProgress", {
                done: numbers.format(doneCount),
                total: numbers.format(checklist.length),
              })}
            </span>
          </h3>
          <ul aria-label={t("webhooks.flagship.wizard.checklistTitle")} className="space-y-1.5">
            {checklist.map(({ label, ready }) => (
              <li key={label} className="flex items-center gap-2 text-xs">
                <span
                  aria-hidden="true"
                  className={`grid size-4 shrink-0 place-items-center rounded-full ${
                    ready
                      ? "bg-nx-accent-fill text-nx-on-fill"
                      : "border border-nx-line bg-nx-ground"
                  }`}
                >
                  {ready && <Check className="size-2.5" strokeWidth={3} />}
                </span>
                <span className={ready ? "font-medium text-nx-ink" : "text-nx-ink-2"}>{label}</span>
                <span className="sr-only">
                  {t(ready ? "webhooks.wizard.readyChoice" : "webhooks.wizard.pendingChoice")}
                </span>
              </li>
            ))}
          </ul>
          <div className="border-t border-[color:color-mix(in_srgb,var(--nx-line)_55%,transparent)] pt-2.5">
            <ul className="space-y-1 text-xs leading-relaxed text-nx-ink-3">
              <li className="flex items-start gap-1.5">
                <CheckCircle2
                  aria-hidden="true"
                  strokeWidth={1.5}
                  className="mt-0.5 size-3.5 shrink-0 text-nx-ink-3"
                />
                <span>{t("webhooks.wizard.noteSignature")}</span>
              </li>
            </ul>
            <div className="mt-2">
              <WebhookSetupGuideLink />
            </div>
          </div>
        </div>
      </Card>
    </aside>
  );
}
