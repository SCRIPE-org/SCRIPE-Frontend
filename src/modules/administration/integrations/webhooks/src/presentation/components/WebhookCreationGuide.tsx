"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Globe,
  LockKeyhole,
  Pencil,
  ShieldCheck,
  SlidersHorizontal,
  Webhook as WebhookIcon,
  Zap,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleQueryScope } from "@core/cache";
import { resolveIntlLocale } from "@core/common/utils";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { EntityIconTile } from "@core/ui/entity-icon-tile";
import { HorizontalStepper, type HorizontalStepperItem } from "@core/ui/horizontal-stepper";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Separator } from "@core/ui/separator";
import { VisualOptionCardGrid, type VisualOptionCardItem } from "@core/ui/visual-option-card-grid";
import type { WebhookSubscription } from "../../domain/entities/Webhook";
import {
  WEBHOOK_ICON_COLORS,
  WEBHOOK_ICON_KEYS,
  WEBHOOK_USE_CASES,
  WEBHOOK_USE_CASE_DEFAULTS,
  computeRetryScheduleSeconds,
  computeTotalRetryDurationSeconds,
  type WebhookIconColor,
  type WebhookIconKey,
  type WebhookUseCase,
} from "../../domain/entities/WebhookMetadata";
import { isValidWebhookUrl, useWebhookFormViewModel } from "../viewmodels/useWebhookFormViewModel";
import { useWebhookOwnerOptions } from "../viewmodels/useWebhookOwnerOptions";
import { webhookEventLabel } from "../webhookEventLabel";
import {
  WEBHOOK_ICON_MAP,
  formatRetryDelayCompact,
  resolveWebhookEnvironmentBadgeVariant,
} from "../webhookVisualMeta";
import { WebhookFormEndpointSection } from "./WebhookFormEndpointSection";
import { WebhookWizardEventsStep } from "./WebhookWizardEventsStep";
import { WebhookWizardDeliveryStep } from "./WebhookWizardDeliveryStep";
import { WebhookWizardSecurityStep } from "./WebhookWizardSecurityStep";
import { WebhookWizardRail } from "./WebhookWizardRail";

const STEPS = ["endpoint", "events", "delivery", "security", "review"] as const;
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
  security: {
    titleKey: "webhooks.flagship.wizard.stepSecurity",
    descKey: "webhooks.flagship.wizard.stepSecurityDesc",
    icon: ShieldCheck,
  },
  review: {
    titleKey: "webhooks.wizard.stepReview",
    descKey: "webhooks.wizard.stepReviewDesc",
    icon: LockKeyhole,
  },
};

const PRIMARY_USE_CASES: readonly WebhookUseCase[] = [
  "system_integration",
  "automation",
  "analytics",
  "connector",
];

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
 * In-page 5-step flagship webhook creation wizard (CN-VR-26 / CN-VR-27):
 * `Basics -> Select Events -> Delivery & Retries -> Security & Metadata -> Review & Test`.
 * Never reveals or copies plaintext secrets in the form; hands the one-time created record
 * directly to `onSuccess` for transient dialog display.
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
  const ownerQuery = useWebhookOwnerOptions(true);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<WizardStep>("endpoint");
  const [visitedSteps, setVisitedSteps] = useState<ReadonlySet<WizardStep>>(
    () => new Set<WizardStep>(["endpoint"]),
  );
  const [showAllUseCases, setShowAllUseCases] = useState(
    () => !PRIMARY_USE_CASES.includes(vm.useCase),
  );

  const index = STEPS.indexOf(step);
  const StepIcon = STEP_META[step].icon;
  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;
  const NextIcon = direction === "rtl" ? ArrowLeft : ArrowRight;

  const endpointValid = vm.url.trim().length > 0 && isValidWebhookUrl(vm.url) && !vm.nameError;
  const eventsValid = vm.subscribeAllEvents
    ? vm.availableEvents.length > 0
    : vm.selectedEvents.length > 0;
  const deliveryValid =
    !vm.maxRetriesError &&
    !vm.maxFailuresError &&
    !vm.timeoutError &&
    !vm.initialDelayError &&
    !vm.maxDelayError;
  const securityValid = !vm.alertRateError && !vm.alertWindowError;

  function goToStep(next: WizardStep) {
    setStep(next);
    setVisitedSteps((prev) => {
      if (prev.has(next)) return prev;
      const copy = new Set(prev);
      copy.add(next);
      return copy;
    });
    queueMicrotask(() => headingRef.current?.focus({ preventScroll: true }));
  }

  function handleNext() {
    if (step === "endpoint" && !endpointValid) return;
    if (step === "events" && !eventsValid) return;
    if (step === "delivery" && !deliveryValid) return;
    if (step === "security" && !securityValid) return;
    if (index < STEPS.length - 1) goToStep(STEPS[index + 1]);
  }

  const nextDisabled =
    vm.isSubmitting ||
    (step === "endpoint" && !endpointValid) ||
    (step === "events" && !eventsValid) ||
    (step === "delivery" && !deliveryValid) ||
    (step === "security" && !securityValid) ||
    (step === "review" && !vm.isValid);

  const scopeText = t(SCOPE_LABELS[vm.scope] ?? "webhooks.scope.tenantOnly");
  const selectedOwner = ownerQuery.options.find((opt) => opt.userId === vm.ownerUserId);

  const stepperItems: HorizontalStepperItem[] = STEPS.map((part) => ({
    key: part,
    label: t(STEP_META[part].titleKey),
    description: t(STEP_META[part].descKey),
  }));

  const visibleUseCases =
    showAllUseCases || !PRIMARY_USE_CASES.includes(vm.useCase)
      ? WEBHOOK_USE_CASES
      : PRIMARY_USE_CASES;
  const useCaseOptions: VisualOptionCardItem<WebhookUseCase>[] = visibleUseCases.map((uc) => {
    const def = WEBHOOK_USE_CASE_DEFAULTS[uc];
    return {
      value: uc,
      title: t(`webhooks.flagship.useCases.${uc}`),
      description: t(`webhooks.flagship.useCases.${uc}Hint`),
      icon: WEBHOOK_ICON_MAP[def.iconKey],
      iconTone: def.iconColor,
    };
  });

  const scheduleSeconds = computeRetryScheduleSeconds(
    vm.maxRetries,
    vm.initialRetryDelaySeconds,
    vm.maxRetryDelaySeconds,
    vm.retryBackoffStrategy,
  );
  const totalRetryDuration = computeTotalRetryDurationSeconds(scheduleSeconds);
  const reviewEventCount = vm.subscribeAllEvents
    ? vm.availableEvents.length
    : vm.selectedEvents.length;

  return (
    <section
      dir={direction}
      aria-labelledby="webhook-wizard-title"
      className="mx-auto w-full min-w-0 max-w-7xl space-y-4"
    >
      <header className="flex min-w-0 items-start gap-3">
        <EntityIconTile icon={WebhookIcon} tone="lime" size="lg" />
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

      <HorizontalStepper
        steps={stepperItems}
        activeIndex={index}
        onStepSelect={(nextIdx) => {
          const target = STEPS[nextIdx];
          if (target) goToStep(target);
        }}
        ariaLabel={t("webhooks.wizard.title")}
      />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
          <div className="min-w-0 overflow-hidden rounded-2xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-nx-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <div className="flex items-center gap-3 border-b border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] px-5 py-3.5 sm:px-6">
              <EntityIconTile icon={StepIcon} tone="lime" size="sm" />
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
              {step === "endpoint" && (
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <Label htmlFor="webhook-name" className="text-sm font-medium text-nx-ink">
                      {t("webhooks.flagship.wizard.nameLabel")}
                    </Label>
                    <Input
                      id="webhook-name"
                      maxLength={100}
                      placeholder={t("webhooks.flagship.wizard.namePlaceholder")}
                      value={vm.name}
                      onChange={(e) => vm.setName(e.target.value)}
                      aria-invalid={Boolean(vm.nameError)}
                      className="text-sm"
                    />
                    {vm.nameError && (
                      <p
                        role="alert"
                        className="flex items-center gap-1.5 text-xs text-destructive"
                      >
                        <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                        {vm.nameError}
                      </p>
                    )}
                  </div>

                  <WebhookFormEndpointSection vm={vm} hideHeader />

                  <Separator className="bg-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)]" />

                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label className="text-sm font-medium text-nx-ink">
                        {t("webhooks.flagship.wizard.useCaseLabel")}
                      </Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowAllUseCases((prev) => !prev)}
                        className="h-7 gap-1 px-2 text-xs text-nx-ink-2 hover:text-nx-ink"
                      >
                        <span>
                          {t(
                            showAllUseCases || !PRIMARY_USE_CASES.includes(vm.useCase)
                              ? "webhooks.flagship.wizard.showFewerUseCases"
                              : "webhooks.flagship.wizard.showMoreUseCases",
                          )}
                        </span>
                        {showAllUseCases || !PRIMARY_USE_CASES.includes(vm.useCase) ? (
                          <ChevronUp className="size-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="size-3.5" aria-hidden="true" />
                        )}
                      </Button>
                    </div>
                    <VisualOptionCardGrid
                      options={useCaseOptions}
                      value={vm.useCase}
                      onChange={(val) => vm.selectUseCase(val)}
                      mode="single"
                      columns={4}
                      density="compact"
                      iconAppearance="plain"
                      ariaLabel={t("webhooks.flagship.wizard.useCaseLabel")}
                    />
                    {vm.useCase === "custom" && (
                      <div className="grid grid-cols-1 gap-4 rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_40%,var(--nx-surface))] p-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label
                            htmlFor="webhook-custom-icon"
                            className="text-xs font-medium text-nx-ink"
                          >
                            {t("webhooks.flagship.wizard.customIconLabel")}
                          </Label>
                          <Select
                            value={vm.iconKey}
                            onValueChange={(val) => vm.setIconKey(val as WebhookIconKey)}
                          >
                            <SelectTrigger
                              id="webhook-custom-icon"
                              className="bg-nx-surface text-xs"
                            >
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
                        <div className="space-y-1.5">
                          <Label
                            htmlFor="webhook-custom-color"
                            className="text-xs font-medium text-nx-ink"
                          >
                            {t("webhooks.flagship.wizard.customColorLabel")}
                          </Label>
                          <Select
                            value={vm.iconColor}
                            onValueChange={(val) => vm.setIconColor(val as WebhookIconColor)}
                          >
                            <SelectTrigger
                              id="webhook-custom-color"
                              className="bg-nx-surface text-xs"
                            >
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
                      </div>
                    )}
                  </div>
                </div>
              )}

              {step === "events" && <WebhookWizardEventsStep vm={vm} />}
              {step === "delivery" && <WebhookWizardDeliveryStep vm={vm} />}
              {step === "security" && (
                <WebhookWizardSecurityStep
                  vm={vm}
                  ownerOptions={ownerQuery.options}
                  isLoadingOwners={ownerQuery.isLoading}
                />
              )}

              {step === "review" && (
                <div className="space-y-4">
                  <div className="grid min-w-0 gap-4 lg:grid-cols-2">
                    <section className="min-w-0 space-y-2 rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-ground)_45%,var(--nx-surface))] p-4">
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
                          onClick={() => goToStep("endpoint")}
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          {t("common.edit")}
                        </Button>
                      </header>
                      <dl className="space-y-2 text-xs">
                        {vm.name.trim() && (
                          <div>
                            <dt className="text-nx-ink-3">
                              {t("webhooks.flagship.wizard.nameLabel")}
                            </dt>
                            <dd className="mt-0.5 font-medium text-nx-ink">{vm.name.trim()}</dd>
                          </div>
                        )}
                        <div>
                          <dt className="text-nx-ink-3">{t("webhooks.url")}</dt>
                          <dd className="mt-0.5 break-all font-mono font-medium text-nx-ink">
                            <bdi dir="ltr">{vm.url || t("webhooks.wizard.unset")}</bdi>
                          </dd>
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <Badge
                            variant={resolveWebhookEnvironmentBadgeVariant(vm.environment)}
                            className="text-xs"
                          >
                            {t(`webhooks.flagship.environments.${vm.environment}`)}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {scopeText}
                          </Badge>
                        </div>
                        {selectedOwner && (
                          <div>
                            <dt className="text-nx-ink-3">{t("webhooks.flagship.owner.label")}</dt>
                            <dd className="mt-0.5 text-nx-ink">{selectedOwner.displayName}</dd>
                          </div>
                        )}
                        {vm.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {vm.tags.map((tag) => (
                              <Badge key={tag} variant="secondary" className="font-mono text-xs">
                                <bdi dir="ltr">{tag}</bdi>
                              </Badge>
                            ))}
                          </div>
                        )}
                      </dl>
                    </section>

                    <section className="min-w-0 space-y-2 rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-ground)_45%,var(--nx-surface))] p-4">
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
                          onClick={() => goToStep("delivery")}
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          {t("common.edit")}
                        </Button>
                      </header>
                      <dl className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <dt className="text-nx-ink-3">
                            {t("webhooks.flagship.retry.strategyLabel")}
                          </dt>
                          <dd className="mt-0.5 font-semibold text-nx-ink">
                            {t(`webhooks.flagship.retry.${vm.retryBackoffStrategy}`)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-nx-ink-3">{t("webhooks.maxRetries")}</dt>
                          <dd className="mt-0.5 font-semibold tabular-nums text-nx-ink">
                            {Number.isFinite(vm.maxRetries) ? numbers.format(vm.maxRetries) : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-nx-ink-3">
                            {t("webhooks.flagship.retry.timeoutLabel")}
                          </dt>
                          <dd className="mt-0.5 font-semibold tabular-nums text-nx-ink">
                            <bdi>{formatRetryDelayCompact(vm.timeoutSeconds, t)}</bdi>
                          </dd>
                        </div>
                        <div>
                          <dt className="text-nx-ink-3">
                            {t("webhooks.flagship.detail.dlqLabel")}
                          </dt>
                          <dd className="mt-0.5 font-semibold text-nx-ink">
                            {t(
                              vm.deadLetterEnabled
                                ? "webhooks.flagship.detail.dlqEnabled"
                                : "webhooks.flagship.detail.dlqDisabled",
                            )}
                          </dd>
                        </div>
                        {scheduleSeconds.length > 0 && (
                          <div className="col-span-2">
                            <dt className="text-nx-ink-3">{t("webhooks.retrySchedule")}</dt>
                            <dd className="mt-0.5 font-mono text-nx-ink">
                              {t("webhooks.flagship.retry.schedulePreview", {
                                total: formatRetryDelayCompact(totalRetryDuration, t),
                                steps: scheduleSeconds
                                  .slice(0, 6)
                                  .map((sec) => formatRetryDelayCompact(sec, t))
                                  .join(", "),
                              })}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </section>

                    <section className="min-w-0 space-y-2 rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-ground)_45%,var(--nx-surface))] p-4 lg:col-span-2">
                      <header className="flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
                          <Zap
                            className="size-4 text-nx-ink-3"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          {t("webhooks.wizard.stepEvents")}
                          <span className="text-xs font-medium tabular-nums text-nx-ink-3">
                            ({numbers.format(reviewEventCount)})
                          </span>
                        </h3>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 gap-1 px-2 text-xs"
                          onClick={() => goToStep("events")}
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          {t("common.edit")}
                        </Button>
                      </header>
                      {vm.subscribeAllEvents ? (
                        <Badge variant="success" className="text-xs">
                          {t("webhooks.flagship.detail.subscribeAllActive")}
                        </Badge>
                      ) : (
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
                      )}
                    </section>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_65%,var(--nx-surface))] px-3.5 py-2.5 text-xs leading-relaxed text-nx-ink-2">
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

            <footer className="flex flex-wrap items-center gap-2 border-t border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_40%,var(--nx-surface))] px-5 py-3.5 sm:px-6">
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

        <WebhookWizardRail
          vm={vm}
          endpointValid={endpointValid}
          eventsValid={eventsValid}
          deliveryValid={visitedSteps.has("delivery") && deliveryValid}
          securityValid={visitedSteps.has("security") && securityValid}
          reviewReady={index >= 4 && vm.isValid}
        />
      </div>
    </section>
  );
}
