"use client";

import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Globe,
  LockKeyhole,
  Pencil,
  ShieldCheck,
  SlidersHorizontal,
  Webhook as WebhookIcon,
  Zap,
  Box,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleQueryScope } from "@core/cache";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import { Separator } from "@core/ui/separator";
import { resolveIntlLocale } from "@core/common/utils";
import type { WebhookSubscription } from "../../domain/entities/Webhook";
import { isValidWebhookUrl, useWebhookFormViewModel } from "../viewmodels/useWebhookFormViewModel";
import { webhookEventLabel } from "../webhookEventLabel";
import { WebhookFormEndpointSection } from "./WebhookFormEndpointSection";
import { WebhookFormEventsSection } from "./WebhookFormEventsSection";
import { WebhookFormOptionsSection } from "./WebhookFormOptionsSection";
import { WebhookFormCustomFieldsSection } from "./WebhookFormCustomFieldsSection";
import { WebhookSetupGuideLink } from "./WebhookSetupGuideLink";

const STEPS = ["endpoint", "events", "delivery", "review"] as const;
type WizardStep = (typeof STEPS)[number];

const STEP_META: Record<
  WizardStep,
  {
    titleKey: string;
    descKey: string;
    icon: typeof Globe;
  }
> = {
  endpoint: {
    titleKey: "webhooks.wizard.stepEndpoint",
    descKey: "webhooks.wizard.stepEndpointDesc",
    icon: Globe,
  },
  events: {
    titleKey: "webhooks.wizard.stepEvents",
    descKey: "webhooks.wizard.stepEventsDesc",
    icon: Zap,
  },
  delivery: {
    titleKey: "webhooks.wizard.stepDelivery",
    descKey: "webhooks.wizard.stepDeliveryDesc",
    icon: SlidersHorizontal,
  },
  review: {
    titleKey: "webhooks.wizard.stepReview",
    descKey: "webhooks.wizard.stepReviewDesc",
    icon: ShieldCheck,
  },
};

const SCOPE_LABELS: Record<string, string> = {
  platform_only: "webhooks.scope.platformOnly",
  all_tenants: "webhooks.scope.allTenants",
  tenant_only: "webhooks.scope.tenantOnly",
  tenant_with_children: "webhooks.scope.tenantWithChildren",
};

interface WebhookCreationGuideProps {
  onCancel: () => void;
  onSuccess: (created?: WebhookSubscription) => void;
}

/**
 * In-page 4-step guided webhook creation wizard aligned with CN-VR-27/CN-VR-26
 * and SCRIPE Nexus flat-matte tokens.
 */
export function WebhookCreationGuide(props: WebhookCreationGuideProps) {
  const { tenantScope, epoch, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  if (!isScopeReady) return null;
  const sessionKey = JSON.stringify([tenantScope, epoch]);
  return <WebhookCreationGuideSession key={sessionKey} {...props} />;
}

function WebhookCreationGuideSession({ onCancel, onSuccess }: WebhookCreationGuideProps) {
  const { t, direction, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const vm = useWebhookFormViewModel({ mode: "create", onSuccess });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<WizardStep>("endpoint");

  const index = STEPS.indexOf(step);
  const StepIcon = STEP_META[step].icon;
  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;
  const NextIcon = direction === "rtl" ? ArrowLeft : ArrowRight;

  const endpointValid = vm.url.trim().length > 0 && isValidWebhookUrl(vm.url);
  const eventsValid = vm.selectedEvents.length > 0;
  const requiredChoices = [
    { label: t("webhooks.url"), ready: endpointValid },
    { label: t("webhooks.events"), ready: eventsValid },
  ];
  const readyCount = requiredChoices.filter((choice) => choice.ready).length;

  function goToStep(next: WizardStep) {
    setStep(next);
    queueMicrotask(() => headingRef.current?.focus({ preventScroll: true }));
  }

  function handleNext() {
    if (step === "endpoint" && !endpointValid) return;
    if (step === "events" && !eventsValid) return;
    if (index < STEPS.length - 1) {
      goToStep(STEPS[index + 1]);
    }
  }

  const nextDisabled =
    vm.isSubmitting ||
    (step === "endpoint" && !endpointValid) ||
    (step === "events" && !eventsValid) ||
    (step === "review" && !vm.isValid);

  const scopeText = t(SCOPE_LABELS[vm.scope] ?? "webhooks.scope.tenantOnly");

  return (
    <section
      dir={direction}
      aria-labelledby="webhook-wizard-title"
      className="mx-auto w-full min-w-0 max-w-7xl space-y-4"
    >
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_21.5rem]">
        <div className="min-w-0 space-y-4">
          <header className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="grid size-11 shrink-0 place-items-center rounded-nx-lg border border-nx-line bg-nx-raised text-nx-ink"
            >
              <WebhookIcon className="size-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <h1
                id="webhook-wizard-title"
                className="text-2xl font-semibold leading-tight text-nx-ink"
              >
                {t("webhooks.wizard.title")}
              </h1>
              <p className="mt-0.5 max-w-prose text-sm leading-relaxed text-nx-ink-2">
                {t("webhooks.wizard.subtitle")}
              </p>
            </div>
          </header>

          {/* Open 4-step architectural stepper */}
          <ol className="grid grid-cols-4 items-start gap-2 py-1 sm:gap-3">
            {STEPS.map((part, i) => (
              <li
                key={part}
                aria-current={i === index ? "step" : undefined}
                className={`flex min-w-0 items-center gap-2 sm:after:h-px sm:after:flex-1 sm:last:after:hidden ${
                  i < index ? "sm:after:bg-nx-accent-fill-border/60" : "sm:after:bg-nx-line"
                }`}
              >
                <span className="flex w-full min-w-0 flex-col items-center gap-1.5 text-center text-xs sm:w-auto sm:flex-row sm:items-center sm:gap-2.5 sm:text-start sm:text-sm">
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums sm:size-8 ${
                      i === index
                        ? "bg-nx-accent-fill text-nx-on-fill"
                        : i < index
                          ? "border border-nx-accent-fill-border/60 bg-nx-accent-wash text-nx-accent"
                          : "border border-nx-line bg-nx-surface text-nx-ink-3"
                    }`}
                  >
                    {i < index ? (
                      <Check aria-hidden="true" className="size-3.5" strokeWidth={2.25} />
                    ) : (
                      numbers.format(i + 1)
                    )}
                  </span>
                  <span
                    className={`min-w-0 [overflow-wrap:anywhere] ${
                      i <= index ? "font-semibold text-nx-ink" : "font-medium text-nx-ink-2"
                    }`}
                  >
                    {t(STEP_META[part].titleKey)}
                    <span className="sr-only xl:not-sr-only xl:block xl:text-xs xl:font-normal xl:text-nx-ink-3">
                      {" "}
                      {t(STEP_META[part].descKey)}
                    </span>
                  </span>
                </span>
              </li>
            ))}
          </ol>

          <div className="min-w-0 overflow-hidden rounded-nx-lg border border-nx-line bg-nx-surface">
            <div className="flex items-center gap-3 border-b border-nx-line px-5 py-4 sm:px-6">
              <span className="grid size-8 shrink-0 place-items-center rounded-nx-md border border-nx-line bg-nx-raised text-nx-ink-2">
                <StepIcon aria-hidden="true" className="size-4" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 space-y-0.5">
                <h2
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-base font-semibold text-nx-ink outline-none [--nx-focus:none] [--shadow-nx-focus:none] focus:outline-none focus:shadow-none focus-visible:outline-none focus-visible:shadow-none"
                >
                  <span className="sr-only">
                    {t("webhooks.wizard.step", {
                      step: numbers.format(index + 1),
                      total: numbers.format(STEPS.length),
                    })}{" "}
                  </span>
                  {t(STEP_META[step].titleKey)}
                </h2>
                <p className="text-xs leading-relaxed text-nx-ink-2 sm:text-sm">
                  {t(STEP_META[step].descKey)}
                </p>
              </div>
            </div>

            <div className="space-y-5 px-5 py-5 sm:px-6">
              {step === "endpoint" && <WebhookFormEndpointSection vm={vm} hideHeader />}
              {step === "events" && <WebhookFormEventsSection vm={vm} hideHeader />}
              {step === "delivery" && (
                <div className="space-y-5">
                  <WebhookFormOptionsSection vm={vm} inline />
                  <Separator />
                  <WebhookFormCustomFieldsSection vm={vm} />
                </div>
              )}
              {step === "review" && (
                <div className="space-y-4">
                  <div className="grid min-w-0 gap-4 lg:grid-cols-2">
                    <section className="min-w-0 space-y-2 rounded-nx-md border border-nx-line bg-nx-ground/40 p-4">
                      <header className="flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
                          <Globe
                            className="size-4 text-nx-ink-3"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          {t("webhooks.wizard.stepEndpoint")}
                        </h3>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 gap-1 px-2 text-xs"
                          aria-label={t("webhooks.wizard.editSection", {
                            section: t("webhooks.wizard.stepEndpoint"),
                          })}
                          onClick={() => goToStep("endpoint")}
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          {t("common.edit")}
                        </Button>
                      </header>
                      <dl className="space-y-2 text-xs">
                        <div>
                          <dt className="text-nx-ink-3">{t("webhooks.url")}</dt>
                          <dd className="mt-0.5 break-all font-mono font-medium text-nx-ink">
                            <bdi dir="ltr">{vm.url || t("webhooks.wizard.unset")}</bdi>
                          </dd>
                        </div>
                        {vm.description && (
                          <div>
                            <dt className="text-nx-ink-3">{t("webhooks.description_field")}</dt>
                            <dd className="mt-0.5 text-nx-ink">{vm.description}</dd>
                          </div>
                        )}
                        <div>
                          <dt className="text-nx-ink-3">{t("webhooks.scope.label")}</dt>
                          <dd className="mt-1">
                            <Badge variant="outline" className="text-xs font-normal">
                              {scopeText}
                            </Badge>
                          </dd>
                        </div>
                      </dl>
                    </section>

                    <section className="min-w-0 space-y-2 rounded-nx-md border border-nx-line bg-nx-ground/40 p-4">
                      <header className="flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
                          <SlidersHorizontal
                            className="size-4 text-nx-ink-3"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          {t("webhooks.wizard.stepDelivery")}
                        </h3>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 gap-1 px-2 text-xs"
                          aria-label={t("webhooks.wizard.editSection", {
                            section: t("webhooks.wizard.stepDelivery"),
                          })}
                          onClick={() => goToStep("delivery")}
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          {t("common.edit")}
                        </Button>
                      </header>
                      <dl className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <dt className="text-nx-ink-3">{t("webhooks.maxRetries")}</dt>
                          <dd className="mt-0.5 font-semibold tabular-nums text-nx-ink">
                            {numbers.format(vm.maxRetries)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-nx-ink-3">{t("webhooks.maxConsecutiveFailures")}</dt>
                          <dd className="mt-0.5 font-semibold tabular-nums text-nx-ink">
                            {numbers.format(vm.maxConsecutiveFailures)}
                          </dd>
                        </div>
                        <div className="col-span-2">
                          <dt className="text-nx-ink-3">{t("webhooks.retrySchedule")}</dt>
                          <dd className="mt-0.5 font-mono text-nx-ink">
                            <bdi dir="ltr">{t("webhooks.retryScheduleValue")}</bdi>
                          </dd>
                        </div>
                      </dl>
                    </section>

                    <section className="min-w-0 space-y-2 rounded-nx-md border border-nx-line bg-nx-ground/40 p-4 lg:col-span-2">
                      <header className="flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
                          <Zap
                            className="size-4 text-nx-ink-3"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          {t("webhooks.wizard.stepEvents")}
                          <span className="text-xs font-medium tabular-nums text-nx-ink-3">
                            ({numbers.format(vm.selectedEvents.length)})
                          </span>
                        </h3>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 gap-1 px-2 text-xs"
                          aria-label={t("webhooks.wizard.editSection", {
                            section: t("webhooks.wizard.stepEvents"),
                          })}
                          onClick={() => goToStep("events")}
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          {t("common.edit")}
                        </Button>
                      </header>
                      <div className="flex flex-wrap gap-1.5">
                        {vm.selectedEvents.slice(0, 8).map((key) => (
                          <span
                            key={key}
                            className="inline-flex items-center gap-1.5 rounded-nx-sm border border-nx-line bg-nx-raised px-2 py-1 text-xs text-nx-ink"
                          >
                            <span>{webhookEventLabel(t, key)}</span>
                            <bdi dir="ltr" className="font-mono text-nx-ink-3">
                              {key}
                            </bdi>
                          </span>
                        ))}
                        {vm.selectedEvents.length > 8 && (
                          <span className="inline-flex items-center rounded-nx-sm border border-nx-line bg-nx-surface px-2 py-1 text-xs tabular-nums text-nx-ink-2">
                            +{numbers.format(vm.selectedEvents.length - 8)}
                          </span>
                        )}
                      </div>
                    </section>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-nx-md border border-nx-line bg-nx-raised/70 px-3.5 py-2.5 text-xs leading-relaxed text-nx-ink-2">
                    <LockKeyhole
                      className="mt-0.5 size-4 shrink-0 text-nx-ink-3"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-nx-ink">
                        {t("webhooks.wizard.secretNoteTitle")}
                      </p>
                      <p className="mt-0.5">{t("webhooks.wizard.secretNoteBody")}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <footer className="flex flex-wrap items-center gap-2 border-t border-nx-line bg-nx-raised/40 px-5 py-3.5 sm:px-6">
              <Button type="button" variant="outline" disabled={vm.isSubmitting} onClick={onCancel}>
                {t("common.cancel")}
              </Button>
              <div className="ms-auto flex flex-wrap items-center gap-2">
                {index > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={vm.isSubmitting}
                    onClick={() => goToStep(STEPS[index - 1])}
                  >
                    <BackIcon className="me-1.5 size-4" strokeWidth={1.75} aria-hidden="true" />
                    {t("webhooks.wizard.back")}
                  </Button>
                )}
                {step === "review" ? (
                  <Button
                    type="button"
                    size="default"
                    className="gap-2 px-5 font-semibold sm:min-w-36"
                    disabled={nextDisabled}
                    loading={vm.isSubmitting}
                    onClick={() => void vm.handleSubmit()}
                  >
                    {t("webhooks.create")}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="default"
                    className="gap-2 px-5 font-semibold sm:min-w-36"
                    disabled={nextDisabled}
                    onClick={handleNext}
                  >
                    {t("webhooks.wizard.next")}
                    <NextIcon aria-hidden="true" className="size-4" strokeWidth={2} />
                  </Button>
                )}
              </div>
            </footer>
          </div>
        </div>

        {/* Compact 2-card right rail */}
        <aside aria-label={t("webhooks.wizard.summaryTitle")} className="min-w-0 space-y-3">
          <Card className="overflow-hidden border-nx-line bg-nx-surface">
            <header className="flex items-center gap-2.5 border-b border-nx-line px-4 py-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-nx-md border border-nx-line bg-nx-raised text-nx-ink-2">
                <Box className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-nx-ink">
                  {t("webhooks.wizard.summaryTitle")}
                </h2>
                <p className="text-xs text-nx-ink-3">{t("webhooks.wizard.summaryHint")}</p>
              </div>
            </header>
            <dl className="divide-y divide-nx-line px-4 text-xs">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 py-2">
                <dt className="text-nx-ink-2">{t("webhooks.url")}</dt>
                <dd className="max-w-[10rem] truncate font-mono font-medium text-nx-ink">
                  <bdi dir="ltr">{vm.url || t("webhooks.wizard.unset")}</bdi>
                </dd>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 py-2">
                <dt className="text-nx-ink-2">{t("webhooks.scope.label")}</dt>
                <dd className="font-medium text-nx-ink">{scopeText}</dd>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 py-2">
                <dt className="text-nx-ink-2">{t("webhooks.events")}</dt>
                <dd className="font-medium tabular-nums text-nx-ink">
                  {numbers.format(vm.selectedEvents.length)}
                </dd>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 py-2">
                <dt className="text-nx-ink-2">{t("webhooks.maxRetries")}</dt>
                <dd className="font-medium tabular-nums text-nx-ink">
                  {numbers.format(vm.maxRetries)}
                </dd>
              </div>
            </dl>
            <div className="border-t border-nx-line px-4 py-3">
              <h3 className="flex items-center justify-between gap-2 text-xs font-semibold text-nx-ink">
                <span>{t("webhooks.wizard.requiredChoices")}</span>
                <span dir="ltr" className="tabular-nums text-nx-ink-3">
                  {numbers.format(readyCount)} / {numbers.format(requiredChoices.length)}
                </span>
              </h3>
              <ul aria-label={t("webhooks.wizard.requiredChoices")} className="mt-2 space-y-1.5">
                {requiredChoices.map(({ label, ready }) => (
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
                    <span className={ready ? "font-medium text-nx-ink" : "text-nx-ink-2"}>
                      {label}
                    </span>
                    <span className="sr-only">
                      {t(ready ? "webhooks.wizard.readyChoice" : "webhooks.wizard.pendingChoice")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card className="space-y-3 border-nx-line bg-nx-surface p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
              <ShieldCheck className="size-4 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
              {t("webhooks.wizard.notesTitle")}
            </h3>
            <ul className="space-y-1.5 border-t border-nx-line pt-2.5 text-xs leading-relaxed text-nx-ink-2">
              {(["noteHttps", "noteSignature", "noteRotation"] as const).map((key) => (
                <li key={key} className="flex items-start gap-2">
                  <Check
                    aria-hidden="true"
                    strokeWidth={2.25}
                    className="mt-0.5 size-3.5 shrink-0 text-nx-accent"
                  />
                  <span>{t(`webhooks.wizard.${key}`)}</span>
                </li>
              ))}
            </ul>
            <WebhookSetupGuideLink />
          </Card>
        </aside>
      </div>
    </section>
  );
}
