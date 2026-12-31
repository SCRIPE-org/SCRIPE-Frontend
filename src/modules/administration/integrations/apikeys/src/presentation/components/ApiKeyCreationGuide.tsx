"use client";

import { resolveIntlLocale } from "@core/common/utils";
import { useMemo, useRef, useState } from "react";
import {
  AlignLeft,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarClock,
  ChartNoAxesColumn,
  Check,
  FileKey,
  FlaskConical,
  Gauge,
  Info,
  KeyRound,
  Layers,
  Link2,
  ListChecks,
  LockKeyhole,
  Network,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  UserRound,
  X,
  Box,
  type LucideIcon,
} from "lucide-react";
import { CustomFieldsExtensionTrigger } from "@core/crud/components/crud-write-form";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";
import { useI18n } from "@core/providers/i18n-provider";
import { useSettings } from "@core/providers/settings-provider";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Checkbox } from "@core/ui/checkbox";
import { EntityIconTile } from "@core/ui/entity-icon-tile";
import { GenericFormField } from "@core/ui/forms/GenericFormField";
import { resolveFormLayout } from "@core/ui/forms/form-layout";
import { HorizontalStepper } from "@core/ui/horizontal-stepper";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { RadioGroup, RadioGroupItem } from "@core/ui/radio-group";
import { SecurityPostureCard } from "@core/ui/security-posture-card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Switch } from "@core/ui/switch";
import { VisualOptionCardGrid, type VisualOptionCardItem } from "@core/ui/visual-option-card-grid";
import {
  API_KEY_ENVIRONMENTS,
  API_KEY_ICON_COLORS,
  API_KEY_ICON_KEYS,
  API_KEY_RATE_LIMIT_PROFILES,
  API_KEY_SCOPE_PRESETS,
  API_KEY_USE_CASES,
  API_KEY_USE_CASE_DEFAULTS,
  isApiKeyEnvironment,
  isApiKeyIconColor,
  isApiKeyIconKey,
  isApiKeyUseCase,
  normalizeAllowedOrigins,
  resolveApiKeyOwnerInitials,
  resolveRateLimitProfileId,
  type ApiKeyEnvironment,
  type ApiKeyIconColor,
  type ApiKeyIconKey,
  type ApiKeyRateLimitProfileId,
  type ApiKeyScopePreset,
  type ApiKeyUseCase,
} from "../../domain/entities/ApiKeyMetadata";
import { computeApiKeySecurityPosture } from "../../domain/entities/ApiKeySecurityPosture";
import { apiKeyGuide } from "../apiKeyGuide";
import { mapPostureToCardProps, resolveApiKeyIcon } from "../apiKeyVisualMeta";
import { apiKeyOpenNetwork } from "../viewmodels/apiKeyAddresses";
import { inferScopePreset, resolveScopeCodesForPreset } from "../viewmodels/apiKeyScopePresets";
import {
  steps,
  useApiKeyCreationGuide,
  type CreationProps,
} from "../viewmodels/useApiKeyCreationGuide";
import { useApiKeyOwnerOptions } from "../viewmodels/useApiKeyOwnerOptions";
import { useIsApiKeyFieldRestricted } from "../viewmodels/useApiKeyRestrictedFields";
import { ApiKeyAddressList, ApiKeyNetworkNotice } from "./ApiKeyAddressList";
import { ApiKeyOriginsList } from "./ApiKeyOriginsList";
import { ApiKeyScopePicker } from "./ApiKeyScopePicker";
import { ApiKeySetupGuideLink } from "./ApiKeySetupGuideLink";
import { ApiKeySetupReview } from "./ApiKeySetupReview";

const icons = {
  basics: FileKey,
  permissions: ListChecks,
  security: SlidersHorizontal,
  review: ShieldCheck,
};

const ENV_ICONS: Record<ApiKeyEnvironment, LucideIcon> = {
  Production: ShieldCheck,
  Staging: FlaskConical,
  Development: Layers,
};

const ENV_TONES: Record<ApiKeyEnvironment, "sky" | "amber" | "emerald"> = {
  Production: "sky",
  Staging: "amber",
  Development: "emerald",
};

const PRESET_ICONS: Record<ApiKeyScopePreset, LucideIcon> = {
  read_only: BookOpen,
  standard: Layers,
  integrations: Link2,
  custom: SlidersHorizontal,
};

const FLAGSHIP_CUSTOM_FIELDS = new Set([
  "scopes",
  "ipWhitelist",
  "environment",
  "useCase",
  "iconKey",
  "iconColor",
  "ownerUserId",
  "allowedOrigins",
  "notifyOnExpiry",
  "notifyOnUnusualActivity",
]);

function SummaryRow({
  icon: Icon,
  title,
  value,
}: {
  icon: LucideIcon;
  title: string;
  value: string | number;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="flex shrink-0 items-center gap-2 text-nx-ink-2">
        <Icon aria-hidden="true" className="size-3.5 shrink-0 text-nx-ink-3" strokeWidth={1.75} />
        {title}
      </dt>
      <dd className="min-w-0 truncate text-end font-medium tabular-nums text-nx-ink">
        <bdi>{value}</bdi>
      </dd>
    </div>
  );
}

const titles = {
  basics: "purpose",
  permissions: "permissionTitle",
  security: "securityTitle",
  review: "reviewTitle",
} as const;
const hints = {
  basics: "purposeHint",
  permissions: "permissionHint",
  security: "securityHint",
  review: "reviewHint",
} as const;

function capScopesToServerBudget(codes: readonly string[]): string[] {
  const result: string[] = [];
  let length = 0;
  for (const code of codes) {
    const addition = code.length + (result.length > 0 ? 1 : 0);
    if (length + addition > 200) break;
    result.push(code);
    length += addition;
  }
  return result;
}

export function ApiKeyCreationGuide(props: CreationProps) {
  const { t, direction, language } = useI18n();
  const { spacingSize } = useSettings();
  const layout = resolveFormLayout({ spacingSize });
  const guide = useApiKeyCreationGuide(props);
  const restricted = useIsApiKeyFieldRestricted();
  const { step, index, visible, values, selected, reviewing, busy, locked, issued } = guide;
  const label = apiKeyGuide(t);
  useBreadcrumbOverride(label("title"));
  const ownerOptions = useApiKeyOwnerOptions(!issued && !locked && !guide.blocked);
  const [customPresetActive, setCustomPresetActive] = useState(false);
  const [showAllUseCases, setShowAllUseCases] = useState(false);
  const [expiryUnit, setExpiryUnit] = useState<"days" | "weeks" | "months">("days");
  const [expiryQuantity, setExpiryQuantity] = useState<string | null>(null);
  const [expiryDateInput, setExpiryDateInput] = useState("");
  const [minExpiryDate] = useState(() =>
    new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
  );
  const unitMultiplier = expiryUnit === "months" ? 30 : expiryUnit === "weeks" ? 7 : 1;

  const StepIcon = icons[step];
  const showCatalog =
    !issued &&
    (step === "permissions" || reviewing) &&
    (guide.catalogNotice || (reviewing && guide.scopeIssue));
  const custom = reviewing && guide.customNotice;
  const name = String(values.name ?? "").trim();
  const environment: ApiKeyEnvironment = isApiKeyEnvironment(values.environment)
    ? values.environment
    : "Production";
  const useCase: ApiKeyUseCase = isApiKeyUseCase(values.useCase)
    ? values.useCase
    : "system_integration";
  const selectedIconKey: ApiKeyIconKey = isApiKeyIconKey(values.iconKey)
    ? values.iconKey
    : API_KEY_USE_CASE_DEFAULTS[useCase].iconKey;
  const selectedIconColor: ApiKeyIconColor = isApiKeyIconColor(values.iconColor)
    ? values.iconColor
    : API_KEY_USE_CASE_DEFAULTS[useCase].iconColor;

  const choices = [
    { title: t("apikeys.name"), chosen: !!name },
    {
      title: label("permissions"),
      chosen: selected.length > 0 && !guide.catalogNotice && !guide.scopeIssue,
    },
    { title: t("apikeys.expiration"), chosen: guide.expirySelected },
  ];
  const chosenCount = choices.filter((choice) => choice.chosen).length;
  const expiry = visible.find((field) => field.name === "expiryDays");
  const days = String(values.expiryDays ?? "");
  const selectedDuration = guide.customExpiry ? "custom" : days;
  const durationControl = useRef<HTMLButtonElement>(null);
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const duration = !guide.expirySelected
    ? undefined
    : guide.customExpiry
      ? label("days", {
          count: Number(days),
          days: numbers.format(Number(days)),
        })
      : expiry?.options?.find((opt) => opt.value === days)?.label;

  function limitSummary(value: unknown) {
    const raw = String(value ?? "").trim();
    return raw && Number.isSafeInteger(Number(raw)) ? numbers.format(Number(raw)) : raw;
  }

  const quota = limitSummary(values.monthlyQuota);
  const canExit = !props.unconfirmed;
  const count = guide.addresses ? guide.addresses.split(",").length : 0;
  const openNetwork = apiKeyOpenNetwork(guide.addresses);
  const networkSummary = guide.addressIssue
    ? label("checkAddresses")
    : openNetwork
      ? label(({ v4: "allV4", v6: "allV6", both: "allNetworks" } as const)[openNetwork])
      : count
        ? numbers.format(count)
        : label(guide.restrictNetwork ? "unset" : "noIpLimit");
  const zeroLimit = [values.rateLimitPerMinute, values.monthlyQuota].some(
    (value) => String(value ?? "").trim() !== "" && Number(value) === 0,
  );
  const editableFields = guide.currentFields.filter(
    (field) => !FLAGSHIP_CUSTOM_FIELDS.has(field.name),
  );

  const catalogCodes = useMemo(() => guide.options.map((option) => option.value), [guide.options]);
  const activeScopePreset: ApiKeyScopePreset = customPresetActive
    ? "custom"
    : inferScopePreset(selected, catalogCodes);

  const envCards: VisualOptionCardItem<ApiKeyEnvironment>[] = API_KEY_ENVIRONMENTS.map((env) => ({
    value: env,
    title: t(`apikeys.flagship.environments.${env}`),
    description: t(`apikeys.flagship.environments.${env}Hint`),
    icon: ENV_ICONS[env],
    iconTone: ENV_TONES[env],
    disabled: busy || locked,
  }));

  const useCaseCards: VisualOptionCardItem<ApiKeyUseCase>[] = API_KEY_USE_CASES.map((uc) => {
    const def = API_KEY_USE_CASE_DEFAULTS[uc];
    return {
      value: uc,
      title: t(`apikeys.flagship.useCases.${uc}`),
      description: t(`apikeys.flagship.useCases.${uc}Hint`),
      icon: resolveApiKeyIcon(def.iconKey, uc),
      iconTone: def.iconColor,
      disabled: busy || locked,
    };
  });
  const coreUseCaseIds = new Set<ApiKeyUseCase>([
    "system_integration",
    "automation",
    "mobile_app",
    "analytics",
  ]);
  const secondarySelected = !coreUseCaseIds.has(useCase);
  const visibleUseCaseCards =
    showAllUseCases || secondarySelected
      ? useCaseCards
      : useCaseCards.filter((card) => coreUseCaseIds.has(card.value));
  const hiddenUseCaseCount = useCaseCards.length - 4;
  const nameField = step === "basics" ? editableFields.find((f) => f.name === "name") : undefined;
  const remainingEditableFields =
    step === "basics" && nameField
      ? editableFields.filter((f) => f.name !== "name")
      : editableFields;

  const presetCards: VisualOptionCardItem<ApiKeyScopePreset>[] = API_KEY_SCOPE_PRESETS.map(
    (preset) => ({
      value: preset,
      title: t(`apikeys.flagship.scopePresets.${preset}`),
      description: t(`apikeys.flagship.scopePresets.${preset}Hint`),
      icon: PRESET_ICONS[preset],
      iconTone: preset === "custom" ? "slate" : preset === "integrations" ? "violet" : "sky",
      disabled:
        busy ||
        locked ||
        (guide.catalogNotice !== null && guide.catalogNotice !== "catalogEmpty") ||
        (preset !== "custom" && resolveScopeCodesForPreset(preset, catalogCodes).length === 0),
    }),
  );

  const numericRateLimit =
    values.rateLimitPerMinute != null && String(values.rateLimitPerMinute).trim() !== ""
      ? Number(values.rateLimitPerMinute)
      : null;
  const numericMonthlyQuota =
    values.monthlyQuota != null && String(values.monthlyQuota).trim() !== ""
      ? Number(values.monthlyQuota)
      : null;
  const activeRateProfileId: ApiKeyRateLimitProfileId = resolveRateLimitProfileId(
    Number.isFinite(numericRateLimit) ? numericRateLimit : null,
  );

  const normalizedOrigins =
    typeof values.allowedOrigins === "string" && values.allowedOrigins.trim()
      ? normalizeAllowedOrigins(values.allowedOrigins, environment)
      : null;

  const posture = useMemo(
    () =>
      computeApiKeySecurityPosture({
        isCurrentlyActive: true,
        expiresInDays:
          guide.expirySelected && days !== "0" && Number.isFinite(Number(days))
            ? Number(days)
            : null,
        ipWhitelist: guide.addresses || null,
        scopes: selected,
        rateLimitPerMinute: Number.isFinite(numericRateLimit) ? numericRateLimit : null,
        monthlyQuota: Number.isFinite(numericMonthlyQuota) ? numericMonthlyQuota : null,
        allowedOrigins: normalizedOrigins?.serialized ?? null,
        ageDays: 0,
        useCase,
        isFieldRestricted: restricted,
      }),
    [
      days,
      guide.addresses,
      guide.expirySelected,
      normalizedOrigins?.serialized,
      numericMonthlyQuota,
      numericRateLimit,
      restricted,
      selected,
      useCase,
    ],
  );
  const postureCardProps = useMemo(() => mapPostureToCardProps(posture, t), [posture, t]);

  const stepperItems = steps.map((part) => ({
    key: part,
    label: label(part),
    description: label(`${part}Detail`),
  }));

  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;
  const NextIcon = direction === "rtl" ? ArrowLeft : ArrowRight;

  return (
    <section
      className="mx-auto w-full min-w-0 max-w-7xl space-y-4"
      dir={direction}
      aria-labelledby="key-setup-title"
    >
      <div
        className={
          issued || locked
            ? "min-w-0"
            : "grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]"
        }
      >
        <div className="min-w-0 space-y-4">
          <header className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#133a27] bg-[#133a27] text-nx-accent-fill dark:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_35%,transparent)] dark:bg-[#133a27]"
            >
              <KeyRound className="size-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <h1 id="key-setup-title" className="text-2xl font-semibold leading-tight text-nx-ink">
                {label("title")}
              </h1>
              <p className="mt-0.5 max-w-prose text-sm leading-relaxed text-nx-ink-2">
                {label("subtitle")}
              </p>
            </div>
          </header>

          <HorizontalStepper
            steps={stepperItems}
            activeIndex={index}
            ariaLabel={label("title")}
            onStepSelect={(nextIdx) => {
              if (nextIdx < index && !locked && !busy) guide.back(steps[nextIdx]);
            }}
          />

          <div className="min-w-0 overflow-hidden rounded-2xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-nx-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <div className="flex items-center gap-3 border-b border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] px-5 py-3.5 sm:px-6">
              <StepIcon
                className="h-[18px] w-[18px] shrink-0 text-nx-ink-3"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-0.5">
                <h2
                  ref={guide.heading}
                  tabIndex={-1}
                  className="flex items-center gap-2 text-base font-semibold text-nx-ink outline-none [--nx-focus:none] [--shadow-nx-focus:none] focus:outline-none focus:shadow-none focus-visible:outline-none focus-visible:shadow-none"
                >
                  <span className="sr-only">
                    {t("apikeys.guide.step", {
                      step: numbers.format(index + 1),
                      total: numbers.format(steps.length),
                    })}{" "}
                  </span>
                  {label(titles[step])}
                </h2>
                {step !== "permissions" && (
                  <p className="text-xs leading-relaxed text-nx-ink-2 sm:text-sm">
                    {label(hints[step])}
                  </p>
                )}
              </div>
            </div>
            <form
              className="min-w-0"
              ref={guide.formRef}
              onSubmit={guide.submit}
              noValidate
              autoComplete="off"
              aria-busy={busy}
            >
              <div
                className={
                  reviewing
                    ? "space-y-4 px-5 py-4 sm:px-6"
                    : "space-y-4 px-5 py-4 sm:px-6 [&_label]:text-sm [&_label]:font-medium [&_label]:text-nx-ink [&_input]:bg-nx-surface [&_textarea]:bg-nx-surface"
                }
              >
                {guide.blocked ? (
                  <Alert variant="warning">
                    <AlertDescription>
                      {label(guide.lostRestriction ? "restrictionChanged" : "denied")}
                    </AlertDescription>
                  </Alert>
                ) : (
                  <>
                    {step === "permissions" && (
                      <p className="flex items-start gap-2.5 rounded-nx-md border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_70%,var(--nx-surface))] px-3.5 py-2.5 text-xs leading-relaxed text-nx-ink-2">
                        <Info
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0 text-nx-ink-3"
                          strokeWidth={1.75}
                        />
                        {label("permissionHint")}
                      </p>
                    )}
                    {showCatalog && (
                      <Alert variant="warning">
                        <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                          {label(showCatalog)}
                          {(showCatalog === "catalogError" || showCatalog === "catalogEmpty") && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => void props.catalog.refetch()}
                            >
                              {t("apikeys.error.retry")}
                            </Button>
                          )}
                        </AlertDescription>
                      </Alert>
                    )}
                    {custom && (
                      <Alert variant="warning">
                        <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                          {label(custom)}
                          {guide.discovery.error && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => void guide.discovery.refetch()}
                            >
                              {t("apikeys.error.retry")}
                            </Button>
                          )}
                        </AlertDescription>
                      </Alert>
                    )}
                    {step === "security" && !guide.currentFields.length && (
                      <p className="text-sm text-nx-ink-2">{label("emptySecurity")}</p>
                    )}
                    {reviewing && (
                      <ApiKeySetupReview
                        guide={guide}
                        duration={duration}
                        ownerOptions={ownerOptions.options}
                      />
                    )}
                    {step === "permissions" &&
                      (guide.options.length > 0 || selected.length > 0) && (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <span className="block text-sm font-medium text-nx-ink">
                              {t("apikeys.flagship.wizard.presetsLabel")}
                            </span>
                            <VisualOptionCardGrid
                              options={presetCards}
                              value={activeScopePreset}
                              columns={4}
                              density="compact"
                              iconAppearance="plain"
                              ariaLabel={t("apikeys.flagship.wizard.presetsLabel")}
                              onChange={(preset) => {
                                if (preset === "custom") {
                                  setCustomPresetActive(true);
                                  return;
                                }
                                setCustomPresetActive(false);
                                const next = capScopesToServerBudget(
                                  resolveScopeCodesForPreset(preset, catalogCodes, selected),
                                );
                                guide.change("scopes", next);
                              }}
                            />
                          </div>
                          <ApiKeyScopePicker
                            options={guide.options}
                            permissions={props.catalog.data}
                            selected={selected}
                            disabled={
                              busy ||
                              locked ||
                              (guide.catalogNotice !== null &&
                                guide.catalogNotice !== "catalogEmpty")
                            }
                            onChange={(next) => {
                              setCustomPresetActive(false);
                              guide.change("scopes", next);
                            }}
                            error={guide.errors.scopes}
                          />
                        </div>
                      )}
                    {step === "basics" && !issued && nameField && (
                      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
                        <div className="relative min-w-0 [&_input]:ps-9">
                          <Tag
                            aria-hidden="true"
                            strokeWidth={1.6}
                            className="pointer-events-none absolute start-3 top-[38px] z-10 size-4 text-nx-ink-3"
                          />
                          <GenericFormField
                            field={nameField}
                            formData={values}
                            handleChange={guide.change}
                            error={guide.errors[nameField.name]}
                            gridded={false}
                            readOnly={busy || props.unconfirmed}
                            fieldSpacing={layout.fieldSpacing}
                            inputHeight={layout.inputHeight}
                          />
                        </div>
                        {"environment" in values && (
                          <div className="min-w-0 space-y-1.5">
                            <Label htmlFor="wizard-environment">
                              {t("apikeys.flagship.wizard.envStepLabel")}{" "}
                              <span aria-hidden="true" className="text-destructive">
                                *
                              </span>
                            </Label>
                            <Select
                              value={environment}
                              disabled={busy || locked}
                              onValueChange={(nextEnv) => {
                                if (isApiKeyEnvironment(nextEnv)) {
                                  guide.change("environment", nextEnv);
                                }
                              }}
                            >
                              <SelectTrigger
                                id="wizard-environment"
                                aria-label={t("apikeys.flagship.wizard.envStepLabel")}
                                className="h-10 bg-nx-surface"
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {API_KEY_ENVIRONMENTS.map((env) => {
                                  const EnvIcon = ENV_ICONS[env];
                                  return (
                                    <SelectItem key={env} value={env}>
                                      <span className="inline-flex items-center gap-2">
                                        <EnvIcon
                                          className="size-3.5 text-nx-ink-3"
                                          aria-hidden="true"
                                        />
                                        <span>{t(`apikeys.flagship.environments.${env}`)}</span>
                                      </span>
                                    </SelectItem>
                                  );
                                })}
                              </SelectContent>
                            </Select>
                            <p className="text-[11px] text-nx-ink-3">
                              {t(`apikeys.flagship.environments.${environment}Hint`)}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                    {remainingEditableFields.length > 0 && (
                      <div
                        className={
                          reviewing
                            ? "grid gap-4 border-t border-nx-line pt-4 sm:grid-cols-2"
                            : step === "security"
                              ? "grid gap-4 sm:grid-cols-2"
                              : "space-y-4"
                        }
                      >
                        {reviewing && (
                          <h3 className="col-span-full text-sm font-semibold text-nx-ink">
                            {label("additional")}
                          </h3>
                        )}
                        {remainingEditableFields.map((field) => (
                          <div
                            key={field.name}
                            className={`min-w-0 ${field.name === "expiryDays" ? "col-span-full" : ""}`}
                          >
                            {step === "security" && field.name === "rateLimitPerMinute" && (
                              <div className="mb-3 space-y-1.5">
                                <Label htmlFor="rateLimitProfile">
                                  {t("apikeys.stats.rateLimit")}
                                </Label>
                                <Select
                                  value={activeRateProfileId}
                                  disabled={busy || locked}
                                  onValueChange={(next) => {
                                    if (next === "custom") return;
                                    const profile = API_KEY_RATE_LIMIT_PROFILES.find(
                                      (p) => p.id === next,
                                    );
                                    if (!profile) return;
                                    guide.change("rateLimitPerMinute", profile.requestsPerMinute);
                                  }}
                                >
                                  <SelectTrigger id="rateLimitProfile" className="bg-nx-surface">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {API_KEY_RATE_LIMIT_PROFILES.map((profile) => (
                                      <SelectItem key={profile.id} value={profile.id}>
                                        {t(`apikeys.flagship.rateLimitProfiles.${profile.id}`)}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            )}
                            {field.name === "expiryDays" ? (
                              <div data-field-name="expiryDays" className="min-w-0 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    id="expiryLabel"
                                    className="text-sm font-medium text-nx-ink"
                                  >
                                    {t("apikeys.expiration")}{" "}
                                    <span aria-hidden="true" className="text-destructive">
                                      *
                                    </span>
                                  </span>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 gap-1 px-2 text-xs text-nx-ink-2"
                                    disabled={busy || locked || (!days && !guide.customExpiry)}
                                    aria-label={t("common.clearSelection")}
                                    onClick={() => {
                                      durationControl.current?.focus();
                                      setExpiryQuantity(null);
                                      setExpiryUnit("days");
                                      setExpiryDateInput("");
                                      guide.chooseExpiry("");
                                    }}
                                  >
                                    <X aria-hidden="true" className="size-3.5" />
                                    {t("common.clearSelection")}
                                  </Button>
                                </div>
                                <RadioGroup
                                  id="expiryDays"
                                  dir={direction}
                                  aria-required="true"
                                  aria-labelledby="expiryLabel"
                                  aria-describedby="expiryHint"
                                  aria-invalid={!!guide.errors.expiryDays}
                                  disabled={busy || locked}
                                  className="flex flex-wrap gap-2"
                                  value={selectedDuration}
                                  onValueChange={(nextVal) => {
                                    setExpiryQuantity(null);
                                    setExpiryUnit("days");
                                    setExpiryDateInput("");
                                    guide.chooseExpiry(nextVal);
                                  }}
                                >
                                  {[
                                    ...(field.options ?? []),
                                    { label: t("apikeys.expirations.custom"), value: "custom" },
                                  ].map((item) => (
                                    <Label
                                      key={item.value}
                                      className="flex min-h-10 flex-auto cursor-pointer items-center justify-center gap-2 rounded-nx-control border border-nx-line bg-nx-surface px-3.5 py-2 text-sm font-medium hover:border-nx-line-hi has-[[data-state=checked]]:border-nx-accent-fill-border has-[[data-state=checked]]:bg-nx-accent-wash has-[[data-state=checked]]:text-nx-ink has-[:disabled]:cursor-not-allowed"
                                    >
                                      <RadioGroupItem
                                        ref={
                                          item.value === selectedDuration
                                            ? durationControl
                                            : undefined
                                        }
                                        value={item.value}
                                        disabled={"disabled" in item && !!item.disabled}
                                      />
                                      {item.label}
                                    </Label>
                                  ))}
                                </RadioGroup>
                                {guide.customExpiry ? (
                                  <div className="space-y-2.5">
                                    <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                                      <Label htmlFor="customDays" className="shrink-0">
                                        {t("apikeys.customDays")}
                                      </Label>
                                      <Input
                                        id="customDays"
                                        inputMode="numeric"
                                        dir="ltr"
                                        aria-required="true"
                                        aria-invalid={!!guide.errors.expiryDays}
                                        aria-describedby="expiryHint"
                                        value={
                                          expiryUnit === "days" ? days : (expiryQuantity ?? days)
                                        }
                                        disabled={busy || locked}
                                        placeholder={t("apikeys.customDaysPlaceholder")}
                                        className="w-20 shrink-0 tabular-nums"
                                        onChange={(event) => {
                                          const raw = event.target.value;
                                          setExpiryQuantity(expiryUnit === "days" ? null : raw);
                                          setExpiryDateInput("");
                                          const trimmed = raw.trim();
                                          if (!trimmed || expiryUnit === "days") {
                                            guide.changeDays(raw);
                                            return;
                                          }
                                          const parsed = Number(trimmed);
                                          if (
                                            Number.isInteger(parsed) &&
                                            parsed > 0 &&
                                            Number.isSafeInteger(parsed * unitMultiplier)
                                          ) {
                                            guide.changeDays(String(parsed * unitMultiplier));
                                          } else {
                                            // Forward raw input (e.g. "1.5", "0", "-1") so native validation rejects it honestly.
                                            guide.changeDays(raw);
                                          }
                                        }}
                                      />
                                      <Select
                                        value={expiryUnit}
                                        disabled={busy || locked}
                                        onValueChange={(next) => {
                                          const unit = next as "days" | "weeks" | "months";
                                          const nextMultiplier =
                                            unit === "months" ? 30 : unit === "weeks" ? 7 : 1;
                                          const currentRaw = (
                                            expiryUnit === "days" ? days : (expiryQuantity ?? days)
                                          ).trim();
                                          setExpiryUnit(unit);
                                          setExpiryDateInput("");
                                          if (unit === "days") {
                                            setExpiryQuantity(null);
                                          }
                                          if (!currentRaw) return;
                                          const parsed = Number(currentRaw);
                                          if (
                                            Number.isInteger(parsed) &&
                                            parsed > 0 &&
                                            Number.isSafeInteger(parsed * nextMultiplier)
                                          ) {
                                            setExpiryQuantity(
                                              unit === "days" ? null : String(parsed),
                                            );
                                            guide.changeDays(String(parsed * nextMultiplier));
                                          } else if (unit !== "days") {
                                            setExpiryQuantity(currentRaw);
                                          }
                                        }}
                                      >
                                        <SelectTrigger
                                          aria-label={t("apikeys.flagship.wizard.expireIn")}
                                          className="h-10 w-28 shrink-0 bg-nx-surface text-xs"
                                        >
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="days">
                                            {t("apikeys.flagship.wizard.expireUnitDays")}
                                          </SelectItem>
                                          <SelectItem value="weeks">
                                            {t("apikeys.flagship.wizard.expireUnitWeeks")}
                                          </SelectItem>
                                          <SelectItem value="months">
                                            {t("apikeys.flagship.wizard.expireUnitMonths")}
                                          </SelectItem>
                                        </SelectContent>
                                      </Select>
                                      <div className="flex min-w-0 items-center gap-2">
                                        <Label
                                          htmlFor="customExpiryDate"
                                          className="shrink-0 text-xs font-normal text-nx-ink-3"
                                        >
                                          {t("apikeys.flagship.wizard.expireCustomDate")}
                                        </Label>
                                        <Input
                                          id="customExpiryDate"
                                          type="date"
                                          dir="ltr"
                                          disabled={busy || locked}
                                          value={expiryDateInput}
                                          min={minExpiryDate}
                                          aria-label={t("apikeys.flagship.wizard.expireDateLabel")}
                                          className="h-10 min-w-0 flex-1 bg-nx-surface text-xs"
                                          onChange={(event) => {
                                            const picked = event.target.value;
                                            setExpiryDateInput(picked);
                                            if (!picked) return;
                                            const targetMs = Date.parse(`${picked}T23:59:59.000Z`);
                                            if (!Number.isFinite(targetMs)) return;
                                            const diffDays = Math.ceil(
                                              (targetMs - Date.now()) / 86_400_000,
                                            );
                                            if (diffDays > 0) {
                                              setExpiryUnit("days");
                                              setExpiryQuantity(String(diffDays));
                                              guide.changeDays(String(diffDays));
                                            } else {
                                              setExpiryUnit("days");
                                              setExpiryQuantity("0");
                                              guide.changeDays("0");
                                            }
                                          }}
                                        />
                                      </div>
                                    </div>
                                    <p
                                      id="expiryHint"
                                      className={
                                        guide.errors.expiryDays
                                          ? "text-sm text-destructive"
                                          : "text-xs text-nx-ink-2"
                                      }
                                    >
                                      {guide.errors.expiryDays || label("daysHint")}
                                    </p>
                                  </div>
                                ) : (
                                  <p
                                    id="expiryHint"
                                    className={
                                      guide.errors.expiryDays
                                        ? "text-sm text-destructive"
                                        : "text-xs text-nx-ink-2"
                                    }
                                  >
                                    {guide.errors.expiryDays ||
                                      label(guide.permanent ? "noExpiryHint" : "expiryTip")}
                                  </p>
                                )}
                              </div>
                            ) : field.name === "description" ? (
                              <div className="relative min-w-0 [&_textarea]:ps-9">
                                <AlignLeft
                                  aria-hidden="true"
                                  strokeWidth={1.6}
                                  className="pointer-events-none absolute start-3 top-[38px] z-10 size-4 text-nx-ink-3"
                                />
                                <GenericFormField
                                  field={field}
                                  formData={values}
                                  handleChange={guide.change}
                                  error={guide.errors[field.name]}
                                  gridded={false}
                                  readOnly={busy || props.unconfirmed}
                                  fieldSpacing={layout.fieldSpacing}
                                  inputHeight={layout.inputHeight}
                                />
                              </div>
                            ) : (
                              <GenericFormField
                                field={field}
                                formData={values}
                                handleChange={guide.change}
                                error={guide.errors[field.name]}
                                gridded={false}
                                readOnly={busy || props.unconfirmed}
                                fieldSpacing={layout.fieldSpacing}
                                inputHeight={layout.inputHeight}
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Basics: Flagship Compact Use Case/Icon and Owner */}
                    {step === "basics" && !issued && (
                      <div className="space-y-4 border-t border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] pt-4">
                        {"environment" in values && !nameField && (
                          <div className="space-y-2">
                            <span className="block text-sm font-medium text-nx-ink">
                              {t("apikeys.flagship.wizard.envStepLabel")}
                            </span>
                            <VisualOptionCardGrid
                              options={envCards}
                              value={environment}
                              columns={3}
                              density="compact"
                              iconAppearance="plain"
                              ariaLabel={t("apikeys.flagship.wizard.envStepLabel")}
                              onChange={(nextEnv) => guide.change("environment", nextEnv)}
                            />
                          </div>
                        )}

                        {"useCase" in values && (
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="block text-sm font-medium text-nx-ink">
                                {t("apikeys.flagship.wizard.useCaseStepLabel")}
                              </span>
                              {!secondarySelected && hiddenUseCaseCount > 0 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setShowAllUseCases((prev) => !prev)}
                                  className="h-auto min-h-0 px-1.5 py-0.5 text-xs font-medium text-nx-ink-2 hover:bg-transparent hover:text-nx-ink hover:underline"
                                >
                                  {showAllUseCases
                                    ? t("apikeys.flagship.wizard.fewerUseCases")
                                    : t("apikeys.flagship.wizard.moreUseCases", {
                                        count: hiddenUseCaseCount,
                                      })}
                                </Button>
                              )}
                            </div>
                            <VisualOptionCardGrid
                              options={visibleUseCaseCards}
                              value={useCase}
                              columns={4}
                              density="compact"
                              iconAppearance="plain"
                              ariaLabel={t("apikeys.flagship.wizard.useCaseStepLabel")}
                              onChange={(nextUseCase) => {
                                const def = API_KEY_USE_CASE_DEFAULTS[nextUseCase];
                                guide.change("useCase", nextUseCase, {
                                  iconKey: def.iconKey,
                                  iconColor: def.iconColor,
                                });
                              }}
                            />

                            {useCase === "custom" && (
                              <div className="grid gap-4 rounded-nx-md border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_40%,var(--nx-surface))] p-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                  <span className="block text-xs font-medium text-nx-ink-2">
                                    {t("apikeys.flagship.wizard.customIconLabel")}
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {API_KEY_ICON_KEYS.map((key) => {
                                      const Icon = resolveApiKeyIcon(key, "custom");
                                      const active = selectedIconKey === key;
                                      return (
                                        <Button
                                          key={key}
                                          type="button"
                                          size="icon"
                                          variant={active ? "secondary" : "outline"}
                                          aria-pressed={active}
                                          aria-label={key}
                                          onClick={() => guide.change("iconKey", key)}
                                          className={
                                            active
                                              ? "border-nx-accent-fill-border bg-nx-accent-wash"
                                              : ""
                                          }
                                        >
                                          <Icon className="size-4" aria-hidden="true" />
                                        </Button>
                                      );
                                    })}
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  <span className="block text-xs font-medium text-nx-ink-2">
                                    {t("apikeys.flagship.wizard.customColorLabel")}
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {API_KEY_ICON_COLORS.map((color) => {
                                      const active = selectedIconColor === color;
                                      return (
                                        <Button
                                          key={color}
                                          type="button"
                                          size="sm"
                                          variant={active ? "secondary" : "outline"}
                                          aria-pressed={active}
                                          onClick={() => guide.change("iconColor", color)}
                                          className={
                                            active
                                              ? "gap-1.5 border-nx-accent-fill-border bg-nx-accent-wash"
                                              : "gap-1.5"
                                          }
                                        >
                                          <EntityIconTile
                                            icon={resolveApiKeyIcon(selectedIconKey, "custom")}
                                            tone={color}
                                            size="sm"
                                          />
                                          {t(`apikeys.flagship.iconColors.${color}`)}
                                        </Button>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {"ownerUserId" in values && (
                          <div className="space-y-1.5">
                            <Label htmlFor="ownerUserId" className="flex items-center gap-1.5">
                              <UserRound className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                              {t("apikeys.flagship.owner.label")}
                            </Label>
                            {ownerOptions.options.length > 0 ? (
                              <Select
                                value={
                                  typeof values.ownerUserId === "string" && values.ownerUserId
                                    ? values.ownerUserId
                                    : "__unassigned__"
                                }
                                disabled={busy || locked}
                                onValueChange={(next) =>
                                  guide.change("ownerUserId", next === "__unassigned__" ? "" : next)
                                }
                              >
                                <SelectTrigger id="ownerUserId" className="bg-nx-surface">
                                  <SelectValue
                                    placeholder={t("apikeys.flagship.owner.placeholder")}
                                  />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="__unassigned__">
                                    {t("apikeys.flagship.owner.unassigned")}
                                  </SelectItem>
                                  {ownerOptions.options.map((member) => {
                                    const initials =
                                      member.initials ||
                                      resolveApiKeyOwnerInitials(member.displayName);
                                    return (
                                      <SelectItem key={member.userId} value={member.userId}>
                                        <span className="inline-flex items-center gap-2">
                                          <span
                                            aria-hidden="true"
                                            className="grid size-5 shrink-0 place-items-center rounded-full border border-[color:color-mix(in_srgb,var(--nx-line)_75%,transparent)] bg-nx-raised text-[10px] font-medium text-nx-ink-2"
                                          >
                                            {initials.slice(0, 2)}
                                          </span>
                                          <span>{member.displayName}</span>
                                        </span>
                                      </SelectItem>
                                    );
                                  })}
                                </SelectContent>
                              </Select>
                            ) : (
                              <p className="rounded-nx-md border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_40%,var(--nx-surface))] px-3 py-2 text-xs text-nx-ink-3">
                                {t("apikeys.flagship.owner.pickerUnavailable")}
                              </p>
                            )}
                            <p className="text-xs text-nx-ink-3">
                              {t("apikeys.flagship.owner.stewardHint")}
                            </p>
                          </div>
                        )}

                        <p className="flex items-center gap-2 text-xs leading-relaxed text-nx-ink-3">
                          <LockKeyhole
                            className="size-3.5 shrink-0 text-nx-ink-3"
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                          {label("safeDetails")}
                        </p>
                      </div>
                    )}

                    {step === "security" && "ipWhitelist" in values && (
                      <div className="min-w-0 space-y-3 border-t border-nx-line pt-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0 space-y-0.5">
                            <Label
                              htmlFor="networkRestrictSwitch"
                              id="networkLabel"
                              className="cursor-pointer text-sm font-medium text-nx-ink"
                            >
                              {label("networkAccess")}
                            </Label>
                            <p id="networkHint" className="text-xs leading-relaxed text-nx-ink-2">
                              {label(guide.restrictNetwork ? "listedHint" : "anyNetworkHint")}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2.5">
                            <span className="text-xs font-medium text-nx-ink-2">
                              {label(guide.restrictNetwork ? "onlyListed" : "noIpLimit")}
                            </span>
                            <Switch
                              id="networkRestrictSwitch"
                              aria-labelledby="networkLabel"
                              aria-describedby="networkHint"
                              checked={guide.restrictNetwork}
                              disabled={
                                busy || locked || (guide.restrictNetwork && !!values.ipWhitelist)
                              }
                              onCheckedChange={(checked) =>
                                guide.chooseNetwork(checked ? "listed" : "any")
                              }
                            />
                          </div>
                        </div>
                        {guide.restrictNetwork && (
                          <ApiKeyAddressList
                            value={String(values.ipWhitelist ?? "")}
                            onChange={(next) => guide.change("ipWhitelist", next)}
                            disabled={busy || locked}
                            error={guide.errors.ipWhitelist}
                            hint={label("addressEntry")}
                          />
                        )}
                      </div>
                    )}

                    {step === "security" && "allowedOrigins" in values && (
                      <div className="border-t border-nx-line pt-5">
                        <ApiKeyOriginsList
                          value={String(values.allowedOrigins ?? "")}
                          environment={environment}
                          onChange={(next) => guide.change("allowedOrigins", next)}
                          disabled={busy || locked}
                          error={guide.errors.allowedOrigins}
                        />
                      </div>
                    )}

                    {step === "security" &&
                      ("notifyOnExpiry" in values || "notifyOnUnusualActivity" in values) && (
                        <div className="space-y-3 border-t border-nx-line pt-5">
                          <h3 className="text-sm font-medium text-nx-ink">
                            {t("apikeys.flagship.notifications.title")}
                          </h3>
                          <div className="space-y-2.5">
                            {"notifyOnExpiry" in values && (
                              <div className="flex items-start gap-2.5">
                                <Checkbox
                                  id="notifyOnExpiry"
                                  checked={Boolean(values.notifyOnExpiry)}
                                  disabled={busy || locked}
                                  onCheckedChange={(checked) =>
                                    guide.change("notifyOnExpiry", Boolean(checked))
                                  }
                                />
                                <div className="grid gap-0.5 leading-snug">
                                  <Label htmlFor="notifyOnExpiry" className="cursor-pointer">
                                    {t("apikeys.flagship.notifications.notifyOnExpiry")}
                                  </Label>
                                  <p className="text-xs text-nx-ink-3">
                                    {t("apikeys.flagship.notifications.notifyOnExpiryHint")}
                                  </p>
                                </div>
                              </div>
                            )}
                            {"notifyOnUnusualActivity" in values && (
                              <div className="flex items-start gap-2.5">
                                <Checkbox
                                  id="notifyOnUnusualActivity"
                                  checked={Boolean(values.notifyOnUnusualActivity)}
                                  disabled={busy || locked}
                                  onCheckedChange={(checked) =>
                                    guide.change("notifyOnUnusualActivity", Boolean(checked))
                                  }
                                />
                                <div className="grid gap-0.5 leading-snug">
                                  <Label
                                    htmlFor="notifyOnUnusualActivity"
                                    className="cursor-pointer"
                                  >
                                    {t("apikeys.flagship.notifications.notifyOnUnusualActivity")}
                                  </Label>
                                  <p className="text-xs text-nx-ink-3">
                                    {t(
                                      "apikeys.flagship.notifications.notifyOnUnusualActivityHint",
                                    )}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                    {reviewing && "ipWhitelist" in values && (
                      <ApiKeyNetworkNotice value={guide.addresses} />
                    )}
                    {(step === "security" || reviewing) && zeroLimit && (
                      <Alert variant="warning">
                        <AlertDescription>{label("zeroLimit")}</AlertDescription>
                      </Alert>
                    )}
                    {reviewing && !busy && !locked && guide.writableEntityTypeKey && (
                      <CustomFieldsExtensionTrigger
                        entityTypeKey={guide.writableEntityTypeKey}
                        entityDisplayName={t("apikeys.title")}
                        onCreated={() => void guide.discovery.refetch()}
                      />
                    )}
                    {(guide.notice || issued || props.unconfirmed) && (
                      <Alert variant="warning">
                        <AlertDescription>
                          {issued
                            ? label("issued")
                            : props.unconfirmed
                              ? t("apikeys.issuanceUnconfirmed")
                              : guide.notice}
                        </AlertDescription>
                      </Alert>
                    )}
                  </>
                )}
              </div>
              {reviewing && !locked && (
                <div className="flex items-start gap-2.5 border-t border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_60%,var(--nx-surface))] px-5 py-2.5 text-xs leading-relaxed text-nx-ink-2 sm:px-6">
                  <LockKeyhole
                    className="mt-0.5 size-4 shrink-0 text-nx-ink-3"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  {t("apikeys.flagship.wizard.reviewSecurityNote")}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2 border-t border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_40%,var(--nx-surface))] px-5 py-3.5 sm:px-6">
                <Button
                  type="button"
                  variant="outline"
                  className="max-sm:px-2"
                  disabled={busy}
                  onClick={guide.cancel}
                >
                  {locked || guide.blocked ? label("leave") : t("common.cancel")}
                </Button>
                <div className="ms-auto flex flex-wrap items-center gap-2">
                  {index > 0 && !locked && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => guide.back(steps[index - 1])}
                    >
                      <BackIcon
                        className="me-1.5 hidden size-4 sm:inline"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      {label("back")}
                    </Button>
                  )}
                  {canExit && !guide.blocked && (
                    <Button
                      type="submit"
                      size="default"
                      className="gap-2 px-5 font-semibold max-sm:px-3 sm:min-w-36"
                      disabled={guide.disabled}
                    >
                      {reviewing && !issued && (
                        <KeyRound aria-hidden="true" className="hidden size-4 sm:inline" />
                      )}
                      {issued
                        ? label("retryFields")
                        : busy
                          ? label("saving")
                          : reviewing
                            ? t("apikeys.create")
                            : label("next")}
                      {!reviewing && (
                        <NextIcon aria-hidden="true" className="size-4" strokeWidth={2} />
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
        {!issued && !locked && (
          <aside
            aria-label={label("summary")}
            className={reviewing ? "hidden min-w-0 space-y-3 lg:block" : "min-w-0 space-y-3"}
          >
            <Card className="divide-y divide-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] overflow-hidden rounded-2xl border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface">
              <div>
                <header className="flex items-center gap-2.5 border-b border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] px-4 py-3">
                  <Box
                    className="size-4 shrink-0 text-nx-ink-3"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-nx-ink">{label("summary")}</h2>
                    <p className="text-xs text-nx-ink-3">{label("summaryHint")}</p>
                  </div>
                </header>
                <dl className="divide-y divide-[color:color-mix(in_srgb,var(--nx-line)_55%,transparent)] px-4 text-xs">
                  {"name" in values && (
                    <SummaryRow
                      icon={Tag}
                      title={t("apikeys.name")}
                      value={name || label("unset")}
                    />
                  )}
                  {"environment" in values && (
                    <SummaryRow
                      icon={ShieldCheck}
                      title={t("apikeys.flagship.table.environment")}
                      value={t(`apikeys.flagship.environments.${environment}`)}
                    />
                  )}
                  {"scopes" in values && (
                    <SummaryRow
                      icon={ListChecks}
                      title={label("permissions")}
                      value={
                        guide.scopeIssue
                          ? label("checkScopes")
                          : guide.catalogNotice && selected.length
                            ? label("unverified")
                            : numbers.format(selected.length)
                      }
                    />
                  )}
                  {expiry && (
                    <SummaryRow
                      icon={CalendarClock}
                      title={t("apikeys.expiration")}
                      value={duration || label("unset")}
                    />
                  )}
                  {"rateLimitPerMinute" in values && (
                    <SummaryRow
                      icon={Gauge}
                      title={label("perMinute")}
                      value={limitSummary(values.rateLimitPerMinute) || label("defaults")}
                    />
                  )}
                  {quota && (
                    <SummaryRow
                      icon={ChartNoAxesColumn}
                      title={t("apikeys.stats.monthlyQuota")}
                      value={quota}
                    />
                  )}
                  {"ipWhitelist" in values && (
                    <SummaryRow icon={Network} title={label("addresses")} value={networkSummary} />
                  )}
                </dl>
                {!guide.blocked && (
                  <div className="border-t border-[color:color-mix(in_srgb,var(--nx-line)_55%,transparent)] px-4 py-3">
                    <h3 className="flex items-center justify-between gap-2 text-xs font-medium text-nx-ink">
                      <span>{label("requiredChoices")}</span>
                      <span dir="ltr" className="tabular-nums text-nx-ink-3">
                        {numbers.format(chosenCount)} / {numbers.format(choices.length)}
                      </span>
                    </h3>
                    <ul aria-label={label("requiredChoices")} className="mt-2 space-y-1.5">
                      {choices.map(({ title, chosen }) => (
                        <li key={title} className="flex items-center gap-2 text-xs">
                          <span
                            aria-hidden="true"
                            className={`grid size-4 shrink-0 place-items-center rounded-full ${
                              chosen
                                ? "bg-nx-accent-fill text-nx-on-fill"
                                : "border border-nx-line bg-nx-ground"
                            }`}
                          >
                            {chosen && <Check className="size-2.5" strokeWidth={3} />}
                          </span>
                          <span className={chosen ? "font-medium text-nx-ink" : "text-nx-ink-2"}>
                            {title}
                          </span>
                          <span className="sr-only">
                            {label(chosen ? "chosen" : "pendingChoice")}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {!guide.blocked && (
                <SecurityPostureCard
                  title={t("apikeys.flagship.posture.title")}
                  score={posture.score}
                  maxScore={posture.maxScore}
                  grade={posture.grade}
                  gradeLabel={postureCardProps.gradeLabel}
                  gaugeAriaLabel={t("apikeys.flagship.posture.title")}
                  visual="bar"
                  compact
                  collapsibleFactors
                  toggleFactorsLabel={t("apikeys.flagship.posture.viewFactors", {
                    count: posture.checks.length,
                  })}
                  checks={postureCardProps.checks}
                  className="rounded-none border-0 shadow-none"
                />
              )}

              {!reviewing && (
                <div className="space-y-2.5 px-4 py-3.5">
                  <h3 className="flex items-center gap-2 text-xs font-semibold text-nx-ink">
                    <ShieldCheck
                      className="size-3.5 text-nx-ink-3"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    {label("practices")}
                  </h3>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-nx-ink-2">
                    {(
                      ["purposeTip", "accessTip", "limitsTip", "expiryTip", "storageTip"] as const
                    ).map((key) => (
                      <li key={key} className="flex items-start gap-2">
                        <Check
                          strokeWidth={1.75}
                          className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                        <span>{label(key)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-1">
                    <ApiKeySetupGuideLink className="h-auto p-0 text-xs font-medium text-[#3f6212] hover:bg-transparent hover:underline dark:text-nx-accent" />
                  </div>
                </div>
              )}
            </Card>
          </aside>
        )}
      </div>
      {guide.dirtyGuardDialog}
    </section>
  );
}
