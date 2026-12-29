"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  KeyRound,
  ShieldCheck,
  X,
  FileKey,
  ListChecks,
  SlidersHorizontal,
  Box,
  CalendarClock,
  Tag,
  LockKeyhole,
  Gauge,
  Network,
  type LucideIcon,
} from "lucide-react";
import { CustomFieldsExtensionTrigger } from "@core/crud/components/crud-write-form";
import { useI18n } from "@core/providers/i18n-provider";
import { useSettings } from "@core/providers/settings-provider";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Alert, AlertDescription } from "@core/ui/alert";
import { GenericFormField } from "@core/ui/forms/GenericFormField";
import { resolveFormLayout } from "@core/ui/forms/form-layout";
import {
  steps,
  useApiKeyCreationGuide,
  type CreationProps,
} from "../viewmodels/useApiKeyCreationGuide";

const icons = {
  basics: FileKey,
  permissions: ListChecks,
  security: SlidersHorizontal,
  review: ShieldCheck,
};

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
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3">
      <dt className="flex items-center gap-2 text-nx-ink-2">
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
};
const hints = {
  basics: "purposeHint",
  permissions: "permissionHint",
  security: "securityHint",
  review: "reviewHint",
};

export function ApiKeyCreationGuide(props: CreationProps) {
  const { t, direction } = useI18n();
  const { spacingSize } = useSettings();
  const layout = resolveFormLayout({ spacingSize });
  const guide = useApiKeyCreationGuide(props);
  const { step, index, visible, values, selected, reviewing, busy, locked, issued } = guide;
  const label = (key: string) => t("apikeys.guide." + key);
  const StepIcon = icons[step];
  const showCatalog = !issued && (step === "permissions" || reviewing) && guide.catalogNotice;
  const custom = reviewing && guide.customNotice;
  const name = String(values.name ?? "").trim();
  const expiry = visible.find((field) => field.name === "expiryDays");
  const duration = expiry?.options?.find(
    (opt) => opt.value === String(values.expiryDays ?? ""),
  )?.label;
  const canExit = !props.unconfirmed;
  const details = visible.filter((field) =>
    ["description", "rateLimitPerMinute", "monthlyQuota", "ipWhitelist"].includes(field.name),
  );

  return (
    <section
      className="mx-auto w-full min-w-0 max-w-6xl space-y-5 pb-6"
      dir={direction}
      aria-labelledby="key-setup-title"
    >
      <div className="flex items-start gap-3">
        <span className="rounded-nx-lg border border-nx-line bg-nx-accent-wash p-3 text-nx-accent">
          <KeyRound aria-hidden="true" className="size-6" />
        </span>
        <div>
          <h1
            id="key-setup-title"
            className="text-xl font-bold tracking-tight text-nx-ink sm:text-3xl"
          >
            {label("title")}
          </h1>
          <p className="mt-1 text-sm text-nx-ink-2">{label("subtitle")}</p>
        </div>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-5">
          <ol className="grid grid-cols-4 gap-1 py-1 sm:px-4 sm:py-3">
            {steps.map((part, i) => (
              <li
                key={part}
                aria-current={i === index ? "step" : undefined}
                className="relative flex min-w-0 flex-col items-center gap-1.5 text-center text-xs sm:items-start sm:text-start sm:text-sm"
              >
                {i < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute start-[calc(50%+1.25rem)] top-4 w-[calc(100%-2.25rem)] border-t-2 sm:start-10 ${i < index ? "border-nx-accent" : "border-nx-line"}`}
                  />
                )}
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold ${i === index ? "bg-nx-accent-fill text-nx-on-fill" : i < index ? "bg-nx-accent-wash text-nx-accent" : "border border-nx-line bg-nx-surface text-nx-ink-2"}`}
                >
                  {i < index ? <Check aria-hidden="true" className="size-4" /> : i + 1}
                </span>
                <span className="font-semibold text-nx-ink [overflow-wrap:anywhere]">
                  {label(part)}
                </span>
                <span className="hidden text-xs text-nx-ink-2 sm:block">
                  {label(`${part}Detail`)}
                </span>
              </li>
            ))}
          </ol>
          <Card className="min-w-0 gap-0 overflow-hidden py-0">
            <div className="space-y-2 px-4 pt-4 sm:px-6 sm:pt-6">
              <h2
                ref={guide.heading}
                tabIndex={-1}
                className="flex items-center gap-2.5 text-lg font-bold text-nx-ink outline-none sm:text-xl"
              >
                <span className="sr-only">
                  {t("apikeys.guide.step", { step: index + 1, total: steps.length })}{" "}
                </span>
                <span className="rounded-nx-md bg-nx-accent-wash p-1.5 text-nx-accent">
                  <StepIcon aria-hidden="true" className="size-5" />
                </span>
                {label(titles[step])}
              </h2>
              <p className="text-sm leading-relaxed text-nx-ink-2">{label(hints[step])}</p>
            </div>
            <form
              ref={guide.formRef}
              onSubmit={guide.submit}
              noValidate
              autoComplete="off"
              aria-busy={busy}
            >
              <div className="space-y-5 p-4 sm:p-6">
                {guide.blocked ? (
                  <Alert variant="warning">
                    <AlertDescription>{label("denied")}</AlertDescription>
                  </Alert>
                ) : (
                  <>
                    {reviewing && (
                      <dl className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-3 sm:gap-x-6 sm:gap-y-4">
                        {visible
                          .filter((f) => f.name === "name" || f === expiry || details.includes(f))
                          .map((field) => (
                            <div key={field.name} className="min-w-0">
                              <dt className="text-xs text-nx-ink-2">{field.label}</dt>
                              <dd className="mt-1 whitespace-pre-wrap font-medium text-nx-ink [overflow-wrap:anywhere]">
                                <bdi>
                                  {field === expiry
                                    ? duration
                                    : String(values[field.name] ?? "").trim() ||
                                      label(
                                        field.name === "rateLimitPerMinute" ? "defaults" : "unset",
                                      )}
                                </bdi>
                              </dd>
                            </div>
                          ))}
                      </dl>
                    )}
                    {showCatalog && (
                      <Alert variant="warning">
                        <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                          {label(showCatalog)}
                          {showCatalog !== "catalogLoading" && (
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
                      <div className="space-y-2">
                        <h3 className="text-sm font-medium text-nx-ink">{label("selected")}</h3>
                        <ul className="flex flex-wrap gap-2">
                          {selected.map((code) => (
                            <li
                              key={code}
                              className="max-w-full rounded-nx-md border border-nx-line bg-nx-raised px-2 py-1 font-mono text-xs [overflow-wrap:anywhere]"
                              dir="ltr"
                            >
                              {code}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div
                      className={step === "security" ? "grid gap-4 sm:grid-cols-2" : "space-y-4"}
                    >
                      {guide.currentFields.map((field) => (
                        <GenericFormField
                          key={field.name}
                          field={field}
                          formData={values}
                          handleChange={guide.change}
                          error={guide.errors[field.name]}
                          gridded={false}
                          readOnly={busy || props.unconfirmed}
                          fieldSpacing={layout.fieldSpacing}
                          inputHeight={layout.inputHeight}
                        />
                      ))}
                    </div>
                    {step === "permissions" && !!selected.length && (
                      <div className="space-y-2">
                        <h3 className="text-sm font-medium text-nx-ink">{label("selected")}</h3>
                        <div className="flex flex-wrap gap-2">
                          {selected.map((code) => (
                            <Button
                              type="button"
                              variant="outline"
                              key={code}
                              className="h-auto max-w-full whitespace-normal"
                              aria-label={t("apikeys.guide.remove", { code })}
                              onClick={() =>
                                guide.change(
                                  "scopes",
                                  selected.filter((value) => value !== code),
                                )
                              }
                            >
                              <bdi className="min-w-0 font-mono text-xs [overflow-wrap:anywhere]">
                                {code}
                              </bdi>
                              <X className="size-3.5" aria-hidden="true" />
                            </Button>
                          ))}
                        </div>
                      </div>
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
              <div className="flex flex-wrap items-center gap-2 border-t border-nx-line p-4 sm:px-6">
                <Button type="button" variant="outline" disabled={busy} onClick={guide.cancel}>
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
                      <ArrowLeft className="me-1.5 size-4 rtl:rotate-180" aria-hidden="true" />
                      {label("back")}
                    </Button>
                  )}
                  {canExit && !guide.blocked && (
                    <Button
                      type="submit"
                      className="gap-2 font-semibold sm:min-w-36"
                      disabled={guide.disabled}
                    >
                      {reviewing && !issued && <KeyRound aria-hidden="true" className="size-4" />}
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
          </Card>
        </div>
        <aside className="min-w-0 space-y-4">
          <Card className="space-y-3 px-5 pt-5 pb-2">
            <h2 className="flex items-center gap-2.5 text-lg font-bold text-nx-ink">
              <span className="rounded-nx-md bg-nx-accent-wash p-1.5 text-nx-accent">
                <Box className="size-5" aria-hidden="true" />
              </span>
              {label("summary")}
            </h2>
            <dl className="divide-y divide-nx-line text-sm">
              {"name" in values && (
                <SummaryRow icon={Tag} title={t("apikeys.name")} value={name || label("unset")} />
              )}
              {"scopes" in values && (
                <SummaryRow
                  icon={ListChecks}
                  title={label("permissions")}
                  value={selected.length}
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
                  value={String(values.rateLimitPerMinute ?? "").trim() || label("defaults")}
                />
              )}
              {"ipWhitelist" in values && (
                <SummaryRow
                  icon={Network}
                  title={label("addresses")}
                  value={
                    String(values.ipWhitelist ?? "").trim() ? label("specified") : label("unset")
                  }
                />
              )}
            </dl>
          </Card>
          {!reviewing && (
            <Card className="space-y-3 p-5">
              <h3 className="flex items-center gap-2 font-semibold text-nx-ink">
                <ShieldCheck className="size-5 text-nx-accent" aria-hidden="true" />
                {label("practices")}
              </h3>
              <ul className="space-y-3 text-sm leading-relaxed text-nx-ink-2">
                {["purposeTip", "accessTip", "expiryTip"].map((key) => (
                  <li key={key} className="flex items-start gap-2">
                    <Check
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 rounded-full bg-nx-accent-wash p-0.5 text-nx-accent"
                    />
                    {label(key)}
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <div className="flex gap-3 rounded-nx-lg border border-nx-line bg-nx-accent-wash p-4 text-sm text-nx-ink-2">
            <LockKeyhole className="mt-0.5 size-5 shrink-0 text-nx-accent" aria-hidden="true" />
            <div>
              <h3 className="font-semibold text-nx-ink">{label("single")}</h3>
              <p className="mt-1 leading-relaxed">{label("singleHint")}</p>
            </div>
          </div>
        </aside>
      </div>
      {guide.dirtyGuardDialog}
    </section>
  );
}
