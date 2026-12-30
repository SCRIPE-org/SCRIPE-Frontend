"use client";

import { resolveIntlLocale } from "@core/common/utils";
import { useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  X,
  KeyRound,
  ShieldCheck,
  FileKey,
  AlignLeft,
  ListChecks,
  SlidersHorizontal,
  Box,
  Info,
  ChartNoAxesColumn,
  CalendarClock,
  Tag,
  LockKeyhole,
  Gauge,
  Network,
  type LucideIcon,
} from "lucide-react";
import { CustomFieldsExtensionTrigger } from "@core/crud/components/crud-write-form";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";
import { useI18n } from "@core/providers/i18n-provider";
import { apiKeyGuide } from "../apiKeyGuide";
import { useSettings } from "@core/providers/settings-provider";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { RadioGroup, RadioGroupItem } from "@core/ui/radio-group";
import { Label } from "@core/ui/label";
import { Card } from "@core/ui/card";
import { Alert, AlertDescription } from "@core/ui/alert";
import { GenericFormField } from "@core/ui/forms/GenericFormField";
import { resolveFormLayout } from "@core/ui/forms/form-layout";
import {
  steps,
  useApiKeyCreationGuide,
  type CreationProps,
} from "../viewmodels/useApiKeyCreationGuide";

import { ApiKeyAddressList, ApiKeyNetworkNotice } from "./ApiKeyAddressList";
import { apiKeyOpenNetwork } from "../viewmodels/apiKeyAddresses";
import { ApiKeyScopePicker } from "./ApiKeyScopePicker";
import { ApiKeySetupGraphic } from "./ApiKeySetupGraphic";
import { ApiKeySetupGuideLink } from "./ApiKeySetupGuideLink";
import { ApiKeySetupReview } from "./ApiKeySetupReview";

const icons = {
  basics: FileKey,
  permissions: ListChecks,
  security: SlidersHorizontal,
  review: ShieldCheck,
};

const fieldIcons = new Map<string, LucideIcon>([
  ["name", Tag],
  ["description", AlignLeft],
  ["expiryDays", CalendarClock],
  ["rateLimitPerMinute", Gauge],
  ["monthlyQuota", ChartNoAxesColumn],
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
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
      <dt className="flex items-center gap-2 text-nx-ink">
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        {title}
      </dt>
      <dd className="ms-auto min-w-0 text-end font-semibold tabular-nums text-nx-ink [overflow-wrap:anywhere]">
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

export function ApiKeyCreationGuide(props: CreationProps) {
  const { t, direction, language } = useI18n();
  const { spacingSize } = useSettings();
  const layout = resolveFormLayout({ spacingSize });
  const guide = useApiKeyCreationGuide(props);
  const { step, index, visible, values, selected, reviewing, busy, locked, issued } = guide;
  const label = apiKeyGuide(t);
  useBreadcrumbOverride(label("title"));
  const StepIcon = icons[step];
  const showCatalog =
    !issued &&
    (step === "permissions" || reviewing) &&
    (guide.catalogNotice || (reviewing && guide.scopeIssue));
  const custom = reviewing && guide.customNotice;
  const name = String(values.name ?? "").trim();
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
    (field) => field.name !== "scopes" && field.name !== "ipWhitelist",
  );

  return (
    <section
      className="mx-auto w-full min-w-0 max-w-7xl space-y-3"
      dir={direction}
      aria-labelledby="key-setup-title"
    >
      <div
        className={
          issued || locked
            ? "min-w-0"
            : "grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,26%)] xl:gap-5"
        }
      >
        <div className="min-w-0 space-y-2 sm:space-y-4">
          <header className="flex min-w-0 items-center justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-nx-lg border border-nx-accent-fill-border/50 bg-nx-accent-wash text-nx-accent sm:size-12">
                <KeyRound className="size-6" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h1
                  id="key-setup-title"
                  className="text-2xl font-extrabold leading-tight text-nx-ink sm:text-3xl ltr:tracking-tight"
                >
                  {label("title")}
                </h1>
                <p className="mt-1 max-w-prose text-sm leading-relaxed text-nx-ink-2">
                  {label("subtitle")}
                </p>
              </div>
            </div>
            <ApiKeySetupGraphic />
          </header>
          <ol className="grid grid-cols-4 items-stretch gap-1 rounded-nx-lg border border-nx-line bg-nx-surface p-2 sm:gap-2">
            {steps.map((part, i) => (
              <li
                key={part}
                aria-current={i === index ? "step" : undefined}
                className="flex min-w-0 items-center gap-2 sm:after:h-px sm:after:flex-1 sm:after:bg-nx-line-hi/60 sm:last:after:hidden"
              >
                <span
                  className={`flex w-full min-w-0 flex-col items-center gap-1 rounded-nx-md border px-1 py-1 text-center text-xs font-semibold sm:w-auto sm:flex-row sm:gap-2 sm:rounded-full sm:py-1.5 sm:ps-1.5 sm:pe-3 sm:text-start sm:text-sm ${i === index ? "border-nx-accent-fill-border/80 bg-nx-accent-fill/25 font-bold text-nx-ink" : "border-transparent text-nx-ink-2"}`}
                >
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-full tabular-nums xl:size-8 ${i === index ? "bg-nx-accent-fill text-nx-on-fill" : i < index ? "bg-nx-accent-fill/20 text-nx-accent" : "border border-nx-line bg-nx-ground"}`}
                  >
                    {i < index ? (
                      <Check aria-hidden="true" className="size-4" />
                    ) : (
                      numbers.format(i + 1)
                    )}
                  </span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {label(part)}
                    <span className="sr-only xl:not-sr-only xl:block xl:text-xs xl:font-normal xl:text-nx-ink-2">
                      {" "}
                      {label(`${part}Detail`)}
                    </span>
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <div className="min-w-0 overflow-hidden rounded-nx-lg border border-nx-line bg-nx-surface">
            <div className="flex items-start gap-3 px-4 pt-3 sm:px-6 sm:pt-5">
              <span className="grid size-9 shrink-0 place-items-center rounded-nx-md bg-nx-accent-wash text-nx-accent">
                <StepIcon aria-hidden="true" className="size-5" />
              </span>
              <div className={step === "permissions" ? "self-center" : "space-y-0.5"}>
                <h2
                  ref={guide.heading}
                  tabIndex={-1}
                  className="flex items-center gap-2.5 text-lg font-bold text-nx-ink outline-none sm:text-xl"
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
                  <p className="text-sm leading-relaxed text-nx-ink-2">{label(hints[step])}</p>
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
                    ? "space-y-3 px-4 py-3 sm:px-5"
                    : "space-y-2 px-4 py-2 sm:space-y-4 sm:px-6 sm:py-5 [&_label]:font-semibold [&_label]:text-nx-ink [&_input]:bg-nx-surface [&_textarea]:bg-nx-surface [&_textarea]:sm:min-h-32"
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
                      <p className="flex items-start gap-2 rounded-nx-md bg-nx-accent-fill/10 px-3 py-2 text-sm font-medium text-nx-ink">
                        <Info
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0 text-nx-accent"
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
                    {reviewing && <ApiKeySetupReview guide={guide} duration={duration} />}
                    {step === "permissions" &&
                      (guide.options.length > 0 || selected.length > 0) && (
                        <ApiKeyScopePicker
                          options={guide.options}
                          permissions={props.catalog.data}
                          selected={selected}
                          disabled={
                            busy ||
                            locked ||
                            (guide.catalogNotice !== null && guide.catalogNotice !== "catalogEmpty")
                          }
                          onChange={(next) => guide.change("scopes", next)}
                          error={guide.errors.scopes}
                        />
                      )}
                    {editableFields.length > 0 && (
                      <div
                        className={
                          reviewing
                            ? "grid gap-2 border-t border-nx-line pt-3 sm:grid-cols-2"
                            : step === "security"
                              ? "grid gap-3 sm:grid-cols-2"
                              : "space-y-4"
                        }
                      >
                        {reviewing && (
                          <h3 className="col-span-full font-semibold text-nx-ink">
                            {label("additional")}
                          </h3>
                        )}
                        {editableFields.map((field) => {
                          const FieldIcon = fieldIcons.get(field.name);
                          return (
                            <div
                              key={field.name}
                              className={`min-w-0 ${field.name === "expiryDays" ? "col-span-full" : ""} ${FieldIcon ? "grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2.5" : ""}`}
                            >
                              {FieldIcon && (
                                <FieldIcon
                                  aria-hidden="true"
                                  className="mt-0.5 size-[1.125rem] text-nx-accent"
                                />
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
                                    onValueChange={guide.chooseExpiry}
                                  >
                                    {[
                                      ...(field.options ?? []),
                                      { label: t("apikeys.expirations.custom"), value: "custom" },
                                    ].map((item) => (
                                      <Label
                                        key={item.value}
                                        className="flex min-h-10 flex-auto cursor-pointer items-center justify-center gap-2 rounded-nx-md border border-nx-line bg-nx-surface px-3 py-2 text-sm font-medium hover:border-nx-line-hi has-[[data-state=checked]]:border-nx-accent-fill-border has-[[data-state=checked]]:bg-nx-accent-fill/15 has-[:disabled]:cursor-not-allowed"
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
                                    <div className="grid items-center gap-2 sm:grid-cols-[auto_minmax(6rem,9rem)_1fr]">
                                      <Label htmlFor="customDays">{t("apikeys.customDays")}</Label>
                                      <Input
                                        id="customDays"
                                        inputMode="numeric"
                                        dir="ltr"
                                        aria-required="true"
                                        aria-invalid={!!guide.errors.expiryDays}
                                        aria-describedby="expiryHint"
                                        value={days}
                                        disabled={busy || locked}
                                        placeholder={t("apikeys.customDaysPlaceholder")}
                                        onChange={(event) => guide.changeDays(event.target.value)}
                                      />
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
                          );
                        })}
                      </div>
                    )}
                    {step === "basics" && !issued && (
                      <p className="flex items-start gap-2.5 rounded-nx-md border border-nx-accent-fill-border/40 bg-nx-accent-wash px-3 py-2 text-sm leading-snug text-nx-ink sm:py-2.5 sm:leading-relaxed">
                        <LockKeyhole
                          className="mt-0.5 size-4 shrink-0 text-nx-accent"
                          aria-hidden="true"
                        />
                        {label("safeDetails")}
                      </p>
                    )}
                    {step === "security" && "ipWhitelist" in values && (
                      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2.5 border-t border-nx-line pt-4">
                        <Network
                          aria-hidden="true"
                          className="mt-0.5 size-[1.125rem] text-nx-accent"
                        />
                        <div className="min-w-0 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span id="networkLabel" className="text-sm font-semibold text-nx-ink">
                              {label("networkAccess")}
                            </span>
                            <RadioGroup
                              dir={direction}
                              aria-labelledby="networkLabel"
                              aria-describedby="networkHint"
                              value={guide.restrictNetwork ? "listed" : "any"}
                              onValueChange={guide.chooseNetwork}
                              disabled={busy || locked}
                              className="flex flex-wrap gap-2"
                            >
                              {["any", "listed"].map((mode) => (
                                <Label
                                  key={mode}
                                  className="flex min-h-10 flex-auto cursor-pointer items-center justify-center gap-2 rounded-nx-md border border-nx-line bg-nx-surface px-3 py-2 text-sm font-medium hover:border-nx-line-hi has-[[data-state=checked]]:border-nx-accent-fill-border has-[[data-state=checked]]:bg-nx-accent-fill/15 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60"
                                >
                                  <RadioGroupItem
                                    value={mode}
                                    disabled={mode === "any" && !!values.ipWhitelist}
                                  />
                                  {label(mode === "any" ? "noIpLimit" : "onlyListed")}
                                </Label>
                              ))}
                            </RadioGroup>
                          </div>
                          <p id="networkHint" className="text-xs leading-relaxed text-nx-ink-2">
                            {label(guide.restrictNetwork ? "listedHint" : "anyNetworkHint")}
                          </p>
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
                <div className="flex items-start gap-2 border-t border-nx-line bg-nx-accent-fill/10 px-4 py-2 text-sm leading-relaxed text-nx-ink sm:px-5">
                  <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  {label("singleHint")}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2 border-t border-nx-line bg-nx-ground/50 px-4 py-3 sm:px-6 sm:py-4">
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
                      <ArrowLeft
                        className="me-1.5 hidden size-4 sm:inline rtl:rotate-180"
                        aria-hidden="true"
                      />
                      {label("back")}
                    </Button>
                  )}
                  {canExit && !guide.blocked && (
                    <Button
                      type="submit"
                      size="lg"
                      className="gap-2 font-bold max-sm:px-3 sm:min-w-40"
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
                        <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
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
            className={reviewing ? "hidden min-w-0 lg:block" : "min-w-0 space-y-3"}
          >
            <Card className="overflow-hidden px-4">
              <header className="flex items-center gap-2.5 py-3">
                <span className="rounded-nx-lg bg-nx-accent-fill/20 p-2 text-nx-accent">
                  <Box className="size-6" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-nx-ink">{label("summary")}</h2>
                  <p className="text-xs text-nx-ink-2">{label("summaryHint")}</p>
                </div>
              </header>
              <dl className="divide-y divide-nx-line border-t border-nx-line text-sm">
                {"name" in values && (
                  <SummaryRow icon={Tag} title={t("apikeys.name")} value={name || label("unset")} />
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
            </Card>
            {!guide.blocked && (
              <Card className="mt-3 space-y-3 px-4 py-3">
                <h3 className="flex items-center gap-2 text-base font-bold text-nx-ink">
                  <ListChecks className="size-5 text-nx-accent" aria-hidden="true" />
                  {label("requiredChoices")}
                  <span
                    dir="ltr"
                    className="ms-auto text-sm font-semibold tabular-nums text-nx-ink-2"
                  >
                    {numbers.format(chosenCount)} / {numbers.format(choices.length)}
                  </span>
                </h3>
                <ul aria-label={label("requiredChoices")} className="grid grid-cols-3 gap-1.5">
                  {choices.map(({ title, chosen }) => (
                    <li
                      key={title}
                      className="flex flex-col gap-2 text-center text-xs font-medium text-nx-ink-2 [overflow-wrap:anywhere]"
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1 rounded-full ${chosen ? "bg-nx-accent" : "bg-nx-line"}`}
                      />
                      <span className="flex items-center justify-center gap-1">
                        {chosen && (
                          <Check aria-hidden="true" className="size-3.5 shrink-0 text-nx-accent" />
                        )}
                        {title}
                        <span className="sr-only">
                          {label(chosen ? "chosen" : "pendingChoice")}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {!reviewing && (
              <Card className="space-y-3 p-4">
                <h3 className="flex items-center gap-2 text-base font-bold text-nx-ink">
                  <ShieldCheck className="size-5 text-nx-accent" aria-hidden="true" />
                  {label("practices")}
                </h3>
                <ul className="space-y-2.5 border-t border-nx-line pt-3 text-sm leading-relaxed text-nx-ink">
                  {(
                    ["purposeTip", "accessTip", "limitsTip", "expiryTip", "storageTip"] as const
                  ).map((key) => (
                    <li key={key} className="flex items-start gap-2">
                      <Check
                        aria-hidden="true"
                        strokeWidth={3}
                        className="mt-0.5 size-4 shrink-0 rounded-full bg-nx-accent-fill/30 p-0.5 text-nx-accent"
                      />
                      {label(key)}
                    </li>
                  ))}
                </ul>
                <div className="rounded-nx-md border border-nx-accent-fill-border/40 bg-nx-accent-fill/10 p-3 text-sm text-nx-ink">
                  <h3 className="flex items-center gap-2 font-bold">
                    <LockKeyhole className="size-4 shrink-0 text-nx-accent" aria-hidden="true" />
                    {label("afterCreation")}
                  </h3>
                  <p className="mt-1 leading-snug">{label("singleHint")}</p>
                </div>
                <ApiKeySetupGuideLink />
              </Card>
            )}
          </aside>
        )}
      </div>
      {guide.dirtyGuardDialog}
    </section>
  );
}
