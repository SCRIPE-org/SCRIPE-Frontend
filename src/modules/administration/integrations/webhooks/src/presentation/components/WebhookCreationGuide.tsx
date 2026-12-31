"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  FlaskConical,
  Globe,
  LockKeyhole,
  Pencil,
  Server,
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
import { Card } from "@core/ui/card";
import { EntityIconTile } from "@core/ui/entity-icon-tile";
import { HorizontalStepper, type HorizontalStepperItem } from "@core/ui/horizontal-stepper";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { SecurityPostureCard } from "@core/ui/security-posture-card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Separator } from "@core/ui/separator";
import { VisualOptionCardGrid, type VisualOptionCardItem } from "@core/ui/visual-option-card-grid";
import type { WebhookSubscription } from "../../domain/entities/Webhook";
import {
  WEBHOOK_ENVIRONMENTS,
  WEBHOOK_ICON_COLORS,
  WEBHOOK_ICON_KEYS,
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
  WEBHOOK_USE_CASES,
  WEBHOOK_USE_CASE_DEFAULTS,
  type WebhookEnvironment,
  type WebhookIconColor,
  type WebhookIconKey,
  type WebhookUseCase,
} from "../../domain/entities/WebhookMetadata";
import { computeWebhookSecurityPosture } from "../../domain/entities/WebhookSecurityPosture";
import { isValidWebhookUrl, useWebhookFormViewModel } from "../viewmodels/useWebhookFormViewModel";
import { useWebhookOwnerOptions } from "../viewmodels/useWebhookOwnerOptions";
import { webhookEventLabel } from "../webhookEventLabel";
import {
  WEBHOOK_ICON_MAP,
  getOwnerInitials,
  mapWebhookPostureToCardProps,
  resolveWebhookEnvironmentBadgeVariant,
  resolveWebhookIcon,
  resolveWebhookIconTone,
} from "../webhookVisualMeta";
import { WebhookFormEndpointSection } from "./WebhookFormEndpointSection";
import { WebhookFormEventsSection } from "./WebhookFormEventsSection";
import { WebhookFormOptionsSection } from "./WebhookFormOptionsSection";
import { WebhookFormCustomFieldsSection } from "./WebhookFormCustomFieldsSection";
import { WebhookSetupGuideLink } from "./WebhookSetupGuideLink";

const STEPS = ["endpoint", "events", "delivery", "review"] as const;
type WizardStep = (typeof STEPS)[number];

const UNASSIGNED_OWNER = "__unassigned__";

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

const ENV_ICON: Record<WebhookEnvironment, typeof Server> = {
  Production: Server,
  Staging: ShieldCheck,
  Development: FlaskConical,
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
 * In-page 4-step flagship webhook creation wizard featuring HorizontalStepper,
 * Environment & Use-Case metadata cards, live X-Webhook-Signature sample payload,
 * and deterministic SecurityPostureCard radial gauge.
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
  const [showAllUseCases, setShowAllUseCases] = useState(
    () => !PRIMARY_USE_CASES.includes(vm.useCase),
  );

  const index = STEPS.indexOf(step);
  const StepIcon = STEP_META[step].icon;
  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;
  const NextIcon = direction === "rtl" ? ArrowLeft : ArrowRight;

  const endpointValid = vm.url.trim().length > 0 && isValidWebhookUrl(vm.url) && !vm.nameError;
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
  const ActiveIcon = resolveWebhookIcon(vm.iconKey, vm.useCase);
  const activeTone = resolveWebhookIconTone(vm.iconColor, vm.useCase);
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

  const posture = computeWebhookSecurityPosture({
    url: vm.url,
    events: vm.selectedEvents,
    maxRetries: vm.maxRetries,
    maxConsecutiveFailures: vm.maxConsecutiveFailures,
    isActive: true,
    consecutiveFailures: 0,
    totalDeliveries: 0,
    successRatePct: 100,
  });
  const postureProps = mapWebhookPostureToCardProps(posture, t);

  const sampleEventType = vm.selectedEvents[0] ?? "domain.event.occurred";
  const samplePayload = JSON.stringify(
    {
      id: "evt_01JXYZ9EXAMPLE000001",
      type: sampleEventType,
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

  return (
    <section
      dir={direction}
      aria-labelledby="webhook-wizard-title"
      className="mx-auto w-full min-w-0 max-w-7xl space-y-4"
    >
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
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
                  {/* Row 1: Endpoint name beside Environment */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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

                    <div className="space-y-1.5">
                      <Label htmlFor="webhook-env" className="text-sm font-medium text-nx-ink">
                        {t("webhooks.flagship.wizard.envLabel")}{" "}
                        <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={vm.environment}
                        onValueChange={(val) => vm.setEnvironment(val as WebhookEnvironment)}
                      >
                        <SelectTrigger id="webhook-env" className="bg-nx-surface text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {WEBHOOK_ENVIRONMENTS.map((env) => {
                            const EnvIcon = ENV_ICON[env];
                            return (
                              <SelectItem key={env} value={env}>
                                <span className="inline-flex items-center gap-2">
                                  <EnvIcon className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                                  <span>{t(`webhooks.flagship.environments.${env}`)}</span>
                                </span>
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-nx-ink-3">
                        {t("webhooks.flagship.environments.enforcedNote")}
                      </p>
                    </div>
                  </div>

                  <WebhookFormEndpointSection vm={vm} hideHeader />

                  <Separator className="bg-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)]" />

                  {/* Compact Use Case & Icon grid (4 in 1 row + toggle) */}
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
                        <p className="text-xs text-nx-ink-3 sm:col-span-2">
                          {t("webhooks.flagship.wizard.customIconHint")}
                        </p>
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

                  <Separator />

                  {/* Operational owner */}
                  <div className="space-y-2">
                    <Label htmlFor="webhook-owner" className="text-sm font-medium text-nx-ink">
                      {t("webhooks.flagship.owner.label")}
                    </Label>
                    <Select
                      value={vm.ownerUserId ?? UNASSIGNED_OWNER}
                      onValueChange={(val) =>
                        vm.setOwnerUserId(val === UNASSIGNED_OWNER ? null : val)
                      }
                    >
                      <SelectTrigger id="webhook-owner" className="bg-nx-surface text-sm">
                        <SelectValue placeholder={t("webhooks.flagship.owner.placeholder")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={UNASSIGNED_OWNER}>
                          {t("webhooks.flagship.owner.unassigned")}
                        </SelectItem>
                        {ownerQuery.options.map((opt) => (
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
                      {ownerQuery.options.length === 0 && !ownerQuery.isLoading
                        ? t("webhooks.flagship.wizard.noOwnerOption")
                        : t("webhooks.flagship.owner.stewardHint")}
                    </p>
                  </div>
                </div>
              )}

              {step === "events" && <WebhookFormEventsSection vm={vm} hideHeader />}

              {step === "delivery" && (
                <div className="space-y-5">
                  <WebhookFormOptionsSection vm={vm} inline />

                  <Separator />

                  {/* Live sample payload & real X-Webhook-Signature contract */}
                  <section className="space-y-2.5 rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-ground)_45%,var(--nx-surface))] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Code2
                          className="size-4 text-nx-ink-3"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <h3 className="text-sm font-semibold text-nx-ink">
                          {t("webhooks.flagship.wizard.samplePayloadTitle")}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="font-mono text-xs">
                          <bdi dir="ltr">{WEBHOOK_SIGNATURE_HEADER}</bdi>
                        </Badge>
                        <Badge variant="outline" className="font-mono text-xs">
                          <bdi dir="ltr">{WEBHOOK_TIMESTAMP_HEADER}</bdi>
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-nx-ink-3">
                      {t("webhooks.flagship.wizard.samplePayloadDesc")}{" "}
                      {t("webhooks.flagship.wizard.signatureContract")}
                    </p>
                    <pre
                      dir="ltr"
                      className="max-h-56 overflow-auto whitespace-pre-wrap break-all rounded-nx-md border border-nx-line bg-nx-raised p-3 text-left font-mono text-xs text-nx-ink"
                    >
                      {samplePayload}
                    </pre>
                  </section>

                  <Separator />
                  <WebhookFormCustomFieldsSection vm={vm} />
                </div>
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
                        {vm.description && (
                          <div>
                            <dt className="text-nx-ink-3">{t("webhooks.description_field")}</dt>
                            <dd className="mt-0.5 text-nx-ink">{vm.description}</dd>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2 pt-1">
                          <Badge
                            variant={resolveWebhookEnvironmentBadgeVariant(vm.environment)}
                            className="text-xs font-medium"
                          >
                            {t(`webhooks.flagship.environments.${vm.environment}`)}
                          </Badge>
                          <Badge variant="outline" className="text-xs font-normal">
                            {scopeText}
                          </Badge>
                          <Badge variant="secondary" className="text-xs font-normal">
                            {t(`webhooks.flagship.useCases.${vm.useCase}`)}
                          </Badge>
                        </div>
                        {selectedOwner && (
                          <div>
                            <dt className="text-nx-ink-3">{t("webhooks.flagship.owner.label")}</dt>
                            <dd className="mt-0.5 text-nx-ink">{selectedOwner.displayName}</dd>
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
                            {t("webhooks.retryScheduleValue")}
                          </dd>
                        </div>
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

        {/* Single consolidated compact right rail (eliminates dead empty void) */}
        <aside
          aria-label={t("webhooks.wizard.summaryTitle")}
          className="min-w-0 lg:sticky lg:top-4"
        >
          <Card className="divide-y divide-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] overflow-hidden rounded-2xl">
            <div>
              <header className="flex items-center gap-2.5 border-b border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] px-4 py-3">
                <EntityIconTile icon={ActiveIcon} tone={activeTone} size="sm" />
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-nx-ink">
                    {vm.name.trim() || t("webhooks.wizard.summaryTitle")}
                  </h2>
                  <p className="text-xs text-nx-ink-3">{t("webhooks.wizard.summaryHint")}</p>
                </div>
              </header>
              <dl className="divide-y divide-[color:color-mix(in_srgb,var(--nx-line)_55%,transparent)] px-4 text-xs">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 py-2">
                  <dt className="text-nx-ink-2">{t("webhooks.flagship.wizard.envLabel")}</dt>
                  <dd>
                    <Badge
                      variant={resolveWebhookEnvironmentBadgeVariant(vm.environment)}
                      className="text-xs font-medium"
                    >
                      {t(`webhooks.flagship.environments.${vm.environment}`)}
                    </Badge>
                  </dd>
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 py-2">
                  <dt className="text-nx-ink-2">{t("webhooks.url")}</dt>
                  <dd
                    dir="ltr"
                    className="max-w-[10rem] truncate text-start font-mono font-medium text-nx-ink"
                  >
                    {vm.url || t("webhooks.wizard.unset")}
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
              <div className="border-t border-[color:color-mix(in_srgb,var(--nx-line)_55%,transparent)] px-4 py-3">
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
            </div>

            {posture.maxScore > 0 && (
              <SecurityPostureCard
                visual="segments"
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

            <div className="space-y-2.5 px-4 py-3.5">
              <h3 className="flex items-center gap-2 text-xs font-semibold text-nx-ink">
                <Box className="size-3.5 text-nx-ink-3" strokeWidth={1.5} aria-hidden="true" />
                {t("webhooks.wizard.notesTitle")}
              </h3>
              <ul className="space-y-1.5 text-xs leading-relaxed text-nx-ink-2">
                {(["noteHttps", "noteSignature", "noteRotation"] as const).map((key) => (
                  <li key={key} className="flex items-start gap-2">
                    <CheckCircle2
                      aria-hidden="true"
                      strokeWidth={1.5}
                      className="mt-0.5 size-3.5 shrink-0 text-nx-ink-3"
                    />
                    <span>{t(`webhooks.wizard.${key}`)}</span>
                  </li>
                ))}
              </ul>
              <WebhookSetupGuideLink />
            </div>
          </Card>
        </aside>
      </div>
    </section>
  );
}
